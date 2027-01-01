"""Prepare the frozen Boston rail pilot. No network or reference answers used."""
import argparse
import csv
import gzip
import hashlib
import io
import json
import zipfile
from collections import defaultdict
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / 'research/snapshots/mbta-winter-2027-d.zip'
DIGEST = 'a21264e080294e9515cc8ef5a1953a3534eec7c5cae65d8843ea6f27c379efde'
OUT = ROOT / 'public/data'
DAY = date(2027, 1, 13)
SATURDAY = date(2027, 1, 16)
# Frozen feed invariants, after calendar exceptions. Never infer a new day
# from the weekday of a previously checked one.
COUNTS = {
    DAY: (20, 16681, 1083, 1868),
    SATURDAY: (15, 12260, 784, 1393),
}
ROUTES = {'Orange', 'Red', 'CR-Needham', 'CR-Providence', 'CR-Franklin'}
HUB, CHANGE = 'place-rugg', 'place-dwnxg'
BACK_BAY, SOUTH = 'place-bbsta', 'place-sstat'
DESTINATIONS = ['place-' + suffix for suffix in (
    'SB-0189 NB-0137 brntn forhl ogmnl harsq bbsta north mlmnl NEC-2139 '
    'NEC-1851 NEC-1969 qnctr cntsq FB-0303 NB-0080').split()]
# A station can be a boarding point and a destination in different queries.
# South Station has no modeled Orange connection to the three northern stops.
ORIGINS = {
    HUB: DESTINATIONS,
    BACK_BAY: [HUB] + [s for s in DESTINATIONS if s != BACK_BAY],
    SOUTH: [HUB] + [s for s in DESTINATIONS if s not in
                    ('place-ogmnl', 'place-north', 'place-mlmnl')],
}
# In scope, but no path in the selected service window. Keep these stations
# in the denominator. A missing station, platform or unexpected gap is an error.
NO_SERVICE = {
    DAY: {},
    SATURDAY: {
        HUB: {'place-SB-0189', 'place-FB-0303'},
        BACK_BAY: {'place-SB-0189', 'place-FB-0303'},
        SOUTH: {'place-SB-0189'},
    },
}


def require(ok, message):
    if not ok:
        raise ValueError(message)


def read(z, name):
    with z.open(name + '.txt') as file:
        yield from csv.DictReader(io.TextIOWrapper(file, encoding='utf-8-sig', newline=''))


def services(calendar, changes, day):
    key = day.strftime('%Y%m%d')
    weekday = 'monday tuesday wednesday thursday friday saturday sunday'.split()[day.weekday()]
    active = {r['service_id'] for r in calendar if r['start_date'] <= key <= r['end_date']
              and r[weekday] == '1'}
    for r in changes:
        if r['date'] == key:
            require(r['exception_type'] in ('1', '2'), 'Invalid exception')
            (active.add if r['exception_type'] == '1' else active.discard)(r['service_id'])
    return active


def seconds(text):
    h, m, s = map(int, text.split(':'))
    require(h >= 0 and 0 <= m < 60 and 0 <= s < 60, 'Invalid GTFS time')
    return h * 3600 + m * 60 + s


def coordinate(row, prefix):
    lon, lat = (float(row[prefix + x]) for x in ('lon', 'lat'))
    require(-180 <= lon <= 180 and -90 <= lat <= 90, 'Invalid coordinate')
    return [round(lon, 6), round(lat, 6)]


def transfer_rules(rows):
    rules = []
    for r in rows:
        if r['from_stop_id'] != '70021' or r['to_stop_id'] not in ('70077', '70078'):
            continue
        kind = r['transfer_type']
        require(kind in ('2', '3'), 'Unsupported transfer rule')
        rules.append(dict(origin='70021', target=r['to_stop_id'],
                          fromTrip=r['from_trip_id'], toTrip=r['to_trip_id'],
                          minSec=None if kind == '3' else int(r['min_transfer_time'])))
    require({r['target'] for r in rules if not r['fromTrip'] and not r['toTrip']}
            == {'70077', '70078'}, 'Missing interchange minimum')
    return rules


def ride_pairs(calls, parents, route):
    calls = sorted(calls, key=lambda x: int(x['stop_sequence']))
    for i, a in enumerate(calls):
        platform = a['stop_id']
        parent = parents[platform]
        starts = parent in ORIGINS or (parent == CHANGE and route == 'Red'
                                       and platform in ('70077', '70078'))
        if not starts or a['pickup_type'] not in ('', '0'):
            continue
        dep = seconds(a['departure_time'])
        if dep < 17 * 3600 or dep > 25 * 3600 + 1800:
            continue
        for b in calls[i+1:]:
            end = b['stop_id']
            if b['drop_off_type'] not in ('', '0'):
                continue
            direct = parents[end] in ORIGINS.get(parent, DESTINATIONS)
            transfer = parent in (HUB, BACK_BAY) and route == 'Orange' and end == '70021'
            if not direct and not transfer:
                continue
            arr = seconds(b['arrival_time'])
            require(arr >= dep, 'Time reversal on ' + a['trip_id'])
            yield dict(trip=a['trip_id'], route=route, origin=platform, target=end,
                       dest=parents[end], dep=dep, arr=arr,
                       approximate='0' in (a['timepoint'], b['timepoint']))


def geometry(z, segments, stops):
    """Clip shapes to served corridors and retain sparse points for the overview."""
    points = defaultdict(list)
    for row in read(z, 'shapes'):
        shape = row['shape_id']
        if shape in segments:
            points[shape].append((int(row['shape_pt_sequence']), coordinate(row, 'shape_pt_')))
    paths = []
    seen = set()
    for shape, start in sorted((shape, start) for shape in segments for start in segments[shape]):
        route, ends = segments[shape][start]
        line = [xy for _, xy in sorted(points[shape])]
        def index(stop):
            x, y = coordinate(stops[stop], 'stop_')
            return min(range(len(line)), key=lambda i: (line[i][0]-x)**2 + (line[i][1]-y)**2)
        lo, hi = index(start), max(map(index, ends))
        require(lo < hi, 'Broken shape ' + shape)
        key = (route, start, tuple(line[hi]))
        if key in seen:
            continue
        seen.add(key)
        path = [line[lo]]
        for x, y in line[lo+1:hi]:
            if (path[-1][0]-x)**2 + (path[-1][1]-y)**2 > 0.0005**2:
                path.append([x, y])
        paths.append(dict(route=route, parent=stops[start]['parent_station'], points=path + [line[hi]]))
    return paths


def process(z, day=DAY):
    info = next(read(z, 'feed_info'))
    key = day.strftime('%Y%m%d')
    require(info['feed_start_date'] <= key <= info['feed_end_date'], 'Day outside feed')
    require(day in COUNTS, 'Unverified service date')
    require({a['agency_timezone'] for a in read(z, 'agency')} == {'America/New_York'}, 'Timezone')
    require(ROUTES <= {r['route_id'] for r in read(z, 'routes')}, 'Missing routes')
    active = services(read(z, 'calendar'), read(z, 'calendar_dates'), day)
    day_trips = [r for r in read(z, 'trips') if r['service_id'] in active]
    trips = {r['trip_id']: r for r in day_trips if r['route_id'] in ROUTES}
    counts = dict(services=len(active), trips=len(day_trips), pilotTrips=len(trips))
    require((len(active), len(day_trips), len(trips)) == COUNTS[day][:3], str(counts))
    require({r['route_id'] for r in trips.values()} == ROUTES, 'Missing active route')
    stops = {s['stop_id']: s for s in read(z, 'stops')}
    parents = {k: v['parent_station'] for k, v in stops.items()}
    stations = [dict(id=k, name=stops[k]['stop_name'], xy=coordinate(stops[k], 'stop_'),
                     children=sorted(p for p in stops if parents[p] == k and
                                     stops[p]['location_type'] in ('', '0')))
                for k in [HUB, CHANGE, *DESTINATIONS, SOUTH]]
    require(all(s['children'] for s in stations), 'Missing station platforms')
    calls = defaultdict(list)
    # The pinned file has unquoted trip IDs in column one. Filter before decoding
    # the remaining three million rows, then parse selected lines as CSV.
    wanted = {t.encode() for t in trips}
    with z.open('stop_times.txt') as file:
        fields = next(csv.reader([next(file).decode('utf-8-sig')]))
        require(fields[0] == 'trip_id', 'Unexpected stop_times layout')
        lines = (line.decode() for line in file if line.partition(b',')[0] in wanted)
        for row in csv.DictReader(lines, fieldnames=fields):
            calls[row['trip_id']].append(row)
    require(trips.keys() == calls.keys(), 'Trip missing stop times')
    rides, segments = [], {}
    for trip, rows in calls.items():
        meta = trips[trip]
        for ride in ride_pairs(rows, parents, meta['route_id']):
            ride.update(headsign=meta['trip_headsign'], number=meta['trip_short_name'])
            rides.append(ride)
            starts = segments.setdefault(meta['shape_id'], {})
            starts.setdefault(ride['origin'], (ride['route'], set()))[1].add(ride['target'])
    for origin, expected in ORIGINS.items():
        reachable = {r['dest'] for r in rides if parents[r['origin']] == origin}
        if CHANGE in reachable:
            reachable.update(r['dest'] for r in rides if parents[r['origin']] == CHANGE)
        served = set(expected) - NO_SERVICE[day].get(origin, set())
        require(reachable - {CHANGE} == served, 'Coverage mismatch at ' + origin)
    counts['rides'] = len(rides)
    require(len(rides) == COUNTS[day][3], 'Unexpected ride count')
    return (dict(date=day.isoformat(), stations=stations,
                 origins=[dict(id=k, destinations=v) for k, v in ORIGINS.items()],
                 rides=sorted(rides, key=lambda r: (r['dep'], r['trip'], r['arr'])),
                 transfers=transfer_rules(read(z, 'transfers')), paths=geometry(z, segments, stops)),
            dict(schemaVersion=2, sourceHash=DIGEST, sourceUrl='https://cdn.mbta.com/MBTA_GTFS.zip',
                 downloaded='2026-12-30', version=info['feed_version'], date=day.isoformat(),
                 timezone='America/New_York', routes=sorted(ROUTES), counts=counts,
                 origins={k:len(v) for k,v in ORIGINS.items()},
                 coverage='Ruggles and Back Bay direct or Orange to Red at Downtown Crossing. South Station direct only.',
                 credit='Schedule data provided by MassDOT · MBTA Winter 2027 D'))


def build(source, out=None, day=DAY):
    require(day in COUNTS, 'Unverified service date')
    if out is None:
        out = OUT if day == DAY else OUT / day.isoformat()
    other = OUT if day != DAY else OUT / SATURDAY.isoformat()
    require(out.resolve() != other.resolve(), 'Refusing to overwrite another service date')
    with source.open('rb') as file:
        require(hashlib.file_digest(file, 'sha256').hexdigest() == DIGEST, 'Unexpected ZIP checksum')
    with zipfile.ZipFile(source) as z:
        data, manifest = process(z, day)
    if NO_SERVICE[day]:
        manifest['noScheduledPath'] = {k: sorted(v) for k, v in NO_SERVICE[day].items()}
    raw = json.dumps(data, separators=(',', ':'), sort_keys=True).encode()
    manifest['dataHash'] = hashlib.sha256(raw).hexdigest()
    manifest['gzipBytes'] = len(gzip.compress(raw, mtime=0))
    out.mkdir(parents=True, exist_ok=True)
    (out / 'rides.json').write_bytes(raw)
    (out / 'manifest.json').write_bytes((json.dumps(manifest, indent=2) + chr(10)).encode())
    print(json.dumps(manifest, indent=2))


if __name__ == '__main__':
    cli = argparse.ArgumentParser()
    cli.add_argument('--source', type=Path, default=SOURCE)
    cli.add_argument('--date', type=date.fromisoformat, choices=tuple(COUNTS), default=DAY)
    cli.add_argument('--out', type=Path)
    args = cli.parse_args()
    build(args.source, args.out, args.date)
