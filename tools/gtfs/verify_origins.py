"""Independent CSV cross-check for the additional origins or Saturday asset."""
import argparse
import csv
import json
import subprocess
from datetime import date
from pathlib import Path

from verify_journeys import DAY, SATURDAY, actual_path, check, clock, ids, raw_result, source


def run(day=DAY):
    iso = date.fromisoformat(day).isoformat()
    asset = Path('public/data')
    out = Path('evidence/origin-checks.csv')
    with open('research/pilot-comparison.csv', encoding='utf-8-sig') as f:
        study = {r['station'] for r in csv.DictReader(f)} | {'Ruggles'}
    origins = {
        'Back Bay': ('place-bbsta', study - {'Back Bay'}),
        'South Station': ('place-sstat', study - {'Oak Grove', 'North Station', 'Malden Center'}),
    }
    # Times are integer minutes after local midnight. Include an exact deadline
    # and a one-minute miss at each new origin as well as different access times.
    scenarios = [(1250, 10, 1335, 0), (1280, 10, 1335, 0), (1251, 10, 1335, 0),
                 (1250, 10, 1299, 0), (1250, 10, 1298, 0), (1250, 12, 1335, 2)]
    selected = {'Stoughton', 'Braintree'}
    if day == SATURDAY:
        origins['Ruggles'] = ('place-rugg', study - {'Ruggles'})
        asset /= iso
        out = Path('evidence/saturday-checks.csv')
        selected |= {'Needham Heights', 'Forge Park/495'}
        # Last Needham departure from Ruggles at 22:23, then one minute late.
        scenarios = [(1250, 10, 1335, 0), (1280, 10, 1335, 0),
                     (1333, 10, 1377, 0), (1334, 10, 1377, 0)]
    js = """
import {readFileSync} from 'node:fs'
import {search} from './src/domain/journeys.ts'
const data = JSON.parse(readFileSync(process.argv[3],'utf8'))
const scenarios = JSON.parse(process.argv[1])
const outputs = scenarios.map(([release,access,cutoff,extra])=>{
  const query = search(data,{access,cutoff,extra,weights:{}},
    {originId:process.argv[2],serviceDate:process.argv[4]})
  return query(release)
})
console.log(JSON.stringify(outputs))
"""
    output = []
    for origin, (station_id, names) in origins.items():
        paths, ledger, rules = source(names, origin, day)
        if day == SATURDAY and origin == 'Ruggles':
            late = ('79921966', 'Orange', '70011', '70036', 86400, 87900)
            raw, = [leg for leg in ledger if leg[:6] == late]
            check(ledger[raw][1:6] == ['WinterSaturday', 107, 114230, 30105, 30119], 'Midnight rows')
            package = json.loads((asset / 'rides.json').read_bytes())
            check(any(actual_path({'first': r}) == (raw,) for r in package['rides']), 'Midnight leg')
            print('Verified 24:00 Oak Grove train', raw, ledger[raw])
        actual = json.loads(subprocess.check_output(
            ['node', '--input-type=module', '-e', js, json.dumps(scenarios), station_id,
             str(asset / 'rides.json'), iso]))
        for (release, access, cutoff, extra), report in zip(scenarios, actual, strict=True):
            ready = (release + access) * 60
            check(report['origin']['name'] == origin and report['ready'] == ready, 'Origin or time')
            check({r['station']['name'] for r in report['results']} == names, 'Destination scope')
            count = 0
            for result in report['results']:
                name = result['station']['name']
                state, path = raw_result(paths[name], ready, rules, extra, cutoff*60)
                observed = actual_path(result['trip']) if 'trip' in result else None
                check(observed == path and result['state'] == state, (origin, name, result, path))
                count += state in ('Fits', 'Tight')
                if path:
                    check(result['margin'] == path[0][4] - ready, 'Boarding margin')
                if path and len(path) == 2:
                    required = rules[path[1][2]] + extra*60
                    slack = path[1][4] - path[0][5] - required
                    check((result['trip']['minSec'], result['trip']['slack']) ==
                          (required, slack), 'Transfer margin')
                if name in selected:
                    rows = ' / '.join(f'{ledger[k][4]}-{ledger[k][5]}' for k in path or [])
                    output.append([origin, clock(release*60), access, clock(cutoff*60), extra,
                                   name, state, result['state'], ids(path or []), rows,
                                   clock(path[-1][5]) if path else ''])
            check((report['fits'], report['known'], report['unknown']) == (count, len(names), 0),
                  'Coverage mismatch')
            print(origin, clock(release*60), access, clock(cutoff*60), extra, count, '/', len(names))
    with out.open('w', encoding='utf-8', newline='') as f:
        writer = csv.writer(f, lineterminator='\n')
        headings = ['origin', 'release', 'access_min', 'deadline', 'extra_min', 'destination',
                    'raw_expected', 'engine_observed', 'trip_ids', 'stop_times_rows', 'arrival']
        if day == SATURDAY:
            headings.insert(0, 'service_date')
            output = [[iso, *row] for row in output]
        writer.writerow(headings)
        writer.writerows(output)
    print(sum(len(names) for _, names in origins.values()) * len(scenarios), 'station checks passed')


if __name__ == '__main__':
    cli = argparse.ArgumentParser()
    cli.add_argument('--date', type=date.fromisoformat, default=date.fromisoformat(DAY),
                     choices=[date.fromisoformat(d) for d in (DAY, SATURDAY)])
    run(cli.parse_args().date.strftime('%Y%m%d'))
