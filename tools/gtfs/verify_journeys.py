"""Cross-check 20 Boston cases against the frozen ZIP without the importer.

Run from the repository root with Python 3.12 and Node 24. The only JS call
invokes the application under test. All reference paths come from raw CSV.
"""
import csv
import hashlib
import io
import json
import subprocess
import zipfile
from collections import defaultdict
from datetime import date
from pathlib import Path

ARCHIVE = Path('research/snapshots/mbta-winter-2027-d.zip')
SHA = 'a21264e080294e9515cc8ef5a1953a3534eec7c5cae65d8843ea6f27c379efde'
DAY = '20270113'
SATURDAY = '20270116'
DEADLINE = 22 * 3600 + 15 * 60
ROUTES = {'Orange', 'Red', 'CR-Franklin', 'CR-Needham', 'CR-Providence'}
BOUNDARIES = [('Stoughton', 1258, '21:39'), ('Stoughton', 1259, 'miss'),
              ('Needham Heights', 1278, '22:02'), ('Needham Heights', 1279, 'miss')]


def check(ok, reason):
    if not ok:
        raise ValueError(reason)


def seconds(clock):
    h, m, s = map(int, clock.split(':'))
    return h * 3600 + m * 60 + s


def clock(t):
    return f'{t // 3600:02}:{t // 60 % 60:02}:{t % 60:02}'


def source(names, origin='Ruggles', day=DAY):
    with ARCHIVE.open('rb') as f:
        check(hashlib.file_digest(f, 'sha256').hexdigest() == SHA, 'Unexpected feed')
    with zipfile.ZipFile(ARCHIVE) as z:
        def rows(table):
            with z.open(table + '.txt') as f:
                yield from enumerate(csv.DictReader(io.TextIOWrapper(
                    f, encoding='utf-8-sig', newline='')), 2)

        _, info = next(rows('feed_info'))
        check(info['feed_start_date'] <= day <= info['feed_end_date'], info)
        check({r['agency_timezone'] for _, r in rows('agency')} == {'America/New_York'}, 'Zone')
        weekday, expected_counts = {
            DAY: ('wednesday', (20, 16681, 1083)),
            SATURDAY: ('saturday', (15, 12260, 784)),
        }[day]
        check(date.fromisoformat(day).weekday() == {'wednesday': 2, 'saturday': 5}[weekday], day)
        services = {r['service_id']: n for n, r in rows('calendar')
                    if r[weekday] == '1' and r['start_date'] <= day <= r['end_date']}
        # Both pinned days have zero exceptions. Independently verify this
        # premise before using calendar row numbers as service evidence.
        check(not any(r['date'] == day for _, r in rows('calendar_dates')), 'Calendar exception')
        route_ids = {r['route_id'] for _, r in rows('routes')}
        check(ROUTES <= route_ids, 'Missing route')
        active = {r['trip_id']: (n, r) for n, r in rows('trips') if r['service_id'] in services}
        trips = {k: v for k, v in active.items() if v[1]['route_id'] in ROUTES}
        counts = len(services), len(active), len(trips)
        check(counts == expected_counts, counts)
        print(info['feed_version'], info['feed_start_date'], info['feed_end_date'], counts)

        stops = {r['stop_id']: r for _, r in rows('stops')}
        parents = {k: v['stop_name'] for k, v in stops.items() if v['location_type'] == '1'
                   and v['stop_name'] in names | {origin, 'Downtown Crossing'}}
        check(len(parents) == len(names) + 2, 'Ambiguous station')
        platforms = {k: parents[r['parent_station']] for k, r in stops.items()
                     if r['parent_station'] in parents and r['location_type'] == '0'}
        check(set(platforms.values()) == set(parents.values()), 'Missing platform')
        rules = {}
        for n, r in rows('transfers'):
            a, b = r['from_stop_id'], r['to_stop_id']
            if a == '70021' and b in ('70077', '70078', 'place-dwnxg'):
                check(r['transfer_type'] == '2' and not r['from_trip_id'] and
                      not r['to_trip_id'] and b not in rules, r)
                rules[b] = int(r['min_transfer_time'])
                print('Transfer', n, a, b, rules[b])
        check(rules == {'70077': 204, '70078': 145}, rules)

        # Parse every record, including quoted fields. No raw-line prefilter.
        calls = defaultdict(list)
        for n, row in rows('stop_times'):
            if row['trip_id'] in trips and row['stop_id'] in platforms:
                calls[row['trip_id']].append((n, row))

    # Independent exhaustive join on trip ID, numeric stop order and platform.
    paths = defaultdict(list)
    orange, red = [], []
    ledger = {}
    for tid, visits in calls.items():
        trip_row, trip = trips[tid]
        route, service = trip['route_id'], trip['service_id']
        for i, start in visits:
            a = start['stop_id']
            if start['pickup_type'] not in ('', '0'):
                continue
            if route == 'Red' and origin != 'South Station':
                if a not in rules or platforms[a] != 'Downtown Crossing':
                    continue
            elif platforms[a] != origin:
                continue
            dep = seconds(start['departure_time'])
            if not 17 * 3600 <= dep <= 91800:
                continue
            for j, end in visits:
                b = end['stop_id']
                if (int(end['stop_sequence']) <= int(start['stop_sequence']) or
                        end['drop_off_type'] not in ('', '0')):
                    continue
                name = platforms[b]
                arr = seconds(end['arrival_time'])
                check(dep <= arr, tid)
                approx = '0' in (start['timepoint'], end['timepoint'])
                leg = (tid, route, a, b, dep, arr, approx)
                ledger[leg] = [name, service, services[service], trip_row, i, j,
                               start['stop_sequence'], end['stop_sequence'],
                               start['pickup_type'], end['drop_off_type'],
                               start['timepoint'], end['timepoint']]
                if name in names:
                    if route == 'Red' and origin != 'South Station':
                        red.append((name, leg))
                    else:
                        paths[name].append((leg,))
                elif route == 'Orange' and b == '70021' and name == 'Downtown Crossing':
                    orange.append(leg)
    for first in orange:
        for name, last in red:
            if last[4] - first[5] >= rules[last[2]]:
                paths[name].append((first, last))
    absent = set()
    if day == SATURDAY:
        absent.add('Stoughton')
        if origin != 'South Station':
            absent.add('Forge Park/495')
        check(not any(platforms[r['stop_id']] == 'Stoughton'
                      for visits in calls.values() for _, r in visits), 'Unexpected Stoughton call')
    check(set(paths) == names - absent, 'Unexpected raw station coverage')
    for name in names & absent:
        paths[name] = []
    return paths, ledger, rules


def observe():
    js = """
import { readFileSync } from 'node:fs'
import { search, defaults } from './src/domain/journeys.ts'
const data = JSON.parse(readFileSync('public/data/rides.json','utf8'))
const query = search(data, defaults)
const reports = [1280,1250,1258,1259,1278,1279,1260].map(t=>[t,query(t)])
for (const extra of [4,5]) reports.push(['buffer'+extra,search(data,{...defaults,extra})(1250)])
console.log(JSON.stringify(Object.fromEntries(reports)))
"""
    return json.loads(subprocess.check_output(['node', '--input-type=module', '-e', js]))


def raw_result(paths, ready, rules, extra, deadline=DEADLINE):
    choices = [p for p in paths if len(p) == 1 or
               p[1][4] - p[0][5] >= rules[p[1][2]] + extra * 60]
    eligible = [p for p in choices if p[0][4] >= ready]
    best = min(eligible, key=lambda p: (p[-1][5], len(p), -p[0][4], ids(p)), default=None)
    if best is None:
        return 'No eligible departure', None
    if best[-1][5] > deadline:
        return 'Misses deadline', best
    robust = any(p[0][4] >= ready + 300 and p[-1][5] <= deadline for p in eligible)
    return ('Fits' if robust else 'Tight'), best


def ids(path):
    return '+'.join(leg[0] for leg in path)


def actual_path(journey):
    legs = [journey['first']]
    if 'minSec' in journey:
        legs.append(journey['last'])
    return tuple(tuple(r[k] for k in ('trip', 'route', 'origin', 'target', 'dep', 'arr',
                                      'approximate')) for r in legs)


def verify():
    with open('research/pilot-comparison.csv', encoding='utf-8-sig') as f:
        study = list(csv.reader(f))[1:]
    names = {r[0] for r in study}
    check(len(study) == len(names) == 16, 'Station count')
    paths, ledger, rules = source(names)
    reports = observe()
    used, sheet = set(), []
    differences = []

    def compare(name, release, expected=None, reference='', extra=0):
        report = reports['buffer'+str(extra) if extra else str(release)]
        result, = [r for r in report['results'] if r['station']['name'] == name]
        ready = (release + 10) * 60
        state, path = raw_result(paths[name], ready, rules, extra)
        actual = actual_path(result['trip']) if 'trip' in result else None
        check(report['ready'] == ready and result['state'] == state and actual == path,
              (name, ready, state, path, result))
        success = state in ('Fits', 'Tight')
        arrival = clock(path[-1][5])[:5] if success else 'miss'
        if expected is not None:
            check(arrival == expected, (name, release, expected, arrival))
        checked = set()
        if reference and ids(path) != reference:
            old, = [p for p in paths[name] if ids(p) == reference]
            check(old[0][4] >= ready and old[-1][5] == path[-1][5] and
                  len(old) == len(path) and old[0][4] < path[0][4], (name, old, path))
            differences.append((name, release, reference, ids(path)))
            checked.update(old)
        label = result['state']
        if actual:
            checked.update(actual)
            margin = actual[0][4] - ready
            check(margin == result['margin'], 'Margin')
            label += ' ' + clock(actual[-1][5])[:5] + ' · ' + ids(actual)
            if any(leg[-1] for leg in actual):
                label += ' ≈'
            if len(actual) == 2:
                minimum = rules[actual[1][2]] + extra * 60
                slack = actual[1][4] - actual[0][5] - minimum
                check((minimum, slack) == (result['trip']['minSec'], result['trip']['slack']),
                      (name, 'Transfer'))
                label += f' · {slack}s spare'
        if not success:
            earlier = [p for p in paths[name] if p[0][4] < ready and p[-1][5] <= DEADLINE]
            if earlier:
                missed = actual_path(result['missed'])
                check(missed in earlier and missed[0][4] == max(p[0][4] for p in earlier),
                      (name, 'Missed departure'))
                checked.update(missed)
                label += ' · missed ' + clock(missed[0][4])[:5] + ' ' + ids(missed)
        used.update(checked)
        rows = ' / '.join(f'{ledger[k][4]}-{ledger[k][5]}' for k in sorted(checked))
        return label, rows

    for i, (name, before, after, first, second) in enumerate(study, 1):
        sheet.append([i, name, '21:20', before, *compare(name, 1280, before, first),
                      '20:50', after, *compare(name, 1250, after, second)])
    for i, (name, release, expected) in enumerate(BOUNDARIES, 17):
        sheet.append([i, name, clock(release * 60)[:5], expected, *compare(name, release, expected),
                      '', '', '', ''])
    for row in sheet:
        row.extend(['2027-01-13', 'MBTA Winter 2027 D', 'Codex-assisted source check', 'Pass'])
    for name in sorted(names):
        compare(name, 1260)
    for extra in (4, 5):
        print('Braintree extra', extra, compare('Braintree', 1250, extra=extra))
    for t, total in [(1280, 9), (1250, 13), (1260, 12)]:
        r = reports[str(t)]
        check((r['fits'], r['known'], r['unknown']) == (total, 16, 0), 'Coverage')
        print(clock(t * 60), total, 'of 16')
    print('Valid itinerary ties', differences)
    check(differences == [('Quincy Center', 1280, '79951512+80151919', '79951513+80151919')],
          'Review any changed research IDs')
    return sheet, [list(k[:4]) + [clock(k[4]), clock(k[5])] + ledger[k] for k in sorted(used)]


if __name__ == '__main__':
    cases, legs = verify()
    out = Path('evidence')
    out.mkdir(exist_ok=True)
    for filename, headers, records in [
        ('journey-cases.csv', 'case,station,release_A,expected_A,observed_A,stop_times_A,'
         'release_B,expected_B,observed_B,stop_times_B,date,version,reviewer,result', cases),
        ('source-legs.csv', 'trip,route,board,alight,departure,arrival,destination,service,'
         'calendar_row,trips_row,board_row,alight_row,board_sequence,alight_sequence,'
         'pickup,drop_off,board_timepoint,alight_timepoint', legs),
    ]:
        with (out / filename).open('w', encoding='utf-8', newline='') as f:
            writer = csv.writer(f, lineterminator='\n')
            writer.writerow(headers.split(','))
            writer.writerows(records)
    print(len(cases), 'cases passed,', len(legs), 'distinct legs')
