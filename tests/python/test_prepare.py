import hashlib
import json
import tempfile
import unittest
from datetime import date
from pathlib import Path

from tools.gtfs import prepare as gt


class PrepareTest(unittest.TestCase):
    def test_calendar_exceptions(self):
        rows = [dict(start_date='20261201', end_date='20270131', friday='1', service_id='weekday')]
        changes = [dict(date='20270101', service_id=key, exception_type=kind)
                   for key, kind in [('weekday', '2'), ('holiday', '1')]]
        self.assertEqual(gt.services(rows, changes, date(2027, 1, 1)), {'holiday'})
        self.assertEqual(gt.services(rows, changes, date(2027, 1, 8)), {'weekday'})
        with self.assertRaisesRegex(ValueError, 'Invalid exception'):
            gt.services(rows, [dict(changes[0], exception_type='3')], date(2027, 1, 1))

    def test_clocks(self):
        self.assertEqual(gt.seconds('24:03:05'), 86585)
        with self.assertRaises(ValueError):
            gt.seconds('23:60:00')

    def test_eligibility(self):
        parents = dict(a=gt.HUB, b='place-ogmnl')
        start = dict(stop_id='a', stop_sequence='2', departure_time='19:00:00',
                     pickup_type='0', trip_id='1', timepoint='1')
        end = dict(stop_id='b', stop_sequence='10', arrival_time='19:50:00',
                   drop_off_type='0', timepoint='0')
        def pairs(a, b):
            return list(gt.ride_pairs([b, a], parents, 'Orange'))
        self.assertTrue(pairs(start, end)[0]['approximate'])
        self.assertFalse(pairs(dict(start, pickup_type='1'), end))
        self.assertFalse(pairs(start, dict(end, drop_off_type='2')))
        overnight = pairs(dict(start, departure_time='24:00:00'), dict(end, arrival_time='24:25:00'))
        self.assertEqual((overnight[0]['dep'], overnight[0]['arr']), (86400, 87900))
        self.assertFalse(pairs(dict(start, departure_time='00:00:00'), dict(end, arrival_time='00:25:00')))

    def test_bad_input(self):
        with self.assertRaises(ValueError):
            gt.coordinate({'lon': '0', 'lat': 'nan'}, '')
        with self.assertRaises(ValueError):
            gt.transfer_rules([])
        with self.assertRaisesRegex(ValueError, 'checksum'):
            gt.build(Path(__file__), gt.OUT)
        with self.assertRaisesRegex(ValueError, 'Unverified service date'):
            gt.build(gt.SOURCE, day=date(2027, 1, 17))
        with self.assertRaisesRegex(ValueError, 'overwrite'):
            gt.build(gt.SOURCE, gt.OUT, gt.SATURDAY)

    def test_published_subset(self):
        manifest = json.loads((gt.OUT / 'manifest.json').read_bytes())
        raw = (gt.OUT / 'rides.json').read_bytes()
        pins = json.loads((gt.ROOT / 'src/domain/snapshot.json').read_bytes())['2027-01-13']
        self.assertEqual(hashlib.sha256((gt.OUT / 'manifest.json').read_bytes()).hexdigest(), pins['manifest'])
        self.assertEqual(hashlib.sha256(raw).hexdigest(), pins['rides'])
        self.assertEqual(hashlib.sha256(raw).hexdigest(), manifest['dataHash'])
        data = json.loads(raw)
        self.assertEqual(manifest['counts'], dict(services=20, trips=16681, pilotTrips=1083, rides=1868))
        self.assertEqual(len(data['rides']), 1868)
        self.assertEqual(manifest['schemaVersion'], 2)
        self.assertEqual(data['date'], '2027-01-13')
        self.assertEqual(manifest['origins'], {gt.HUB: 16, gt.BACK_BAY: 16, gt.SOUTH: 14})
        parents = {child: station['id'] for station in data['stations'] for child in station['children']}
        for start, count in [(gt.HUB, 613), (gt.BACK_BAY, 620), (gt.SOUTH, 367), (gt.CHANGE, 268)]:
            rides = [r for r in data['rides'] if parents[r['origin']] == start]
            self.assertEqual(len(rides), count)
            self.assertTrue(all(parents[r['target']] == r['dest'] != start for r in rides))
            self.assertTrue(any(path['parent'] == start for path in data['paths']))
        self.assertLess(manifest['gzipBytes'], 1_000_000)
        self.assertEqual({t['target']: t['minSec'] for t in data['transfers']},
                         {'70077': 204, '70078': 145})
        self.assertEqual({p['route'] for p in data['paths']}, gt.ROUTES)
        for station in data['stations']:
            if station['id'] == gt.HUB:
                self.assertIn('NEC-2265-01', station['children'])
                self.assertIn('70011', station['children'])

    def test_saturday_subset(self):
        folder = gt.OUT / '2027-01-16'
        meta = (folder / 'manifest.json').read_bytes()
        self.assertEqual(hashlib.sha256(meta).hexdigest(),
                         '449a871020f0505283848a3b68dae2794389185cb055e7cca8f43516dfa8146d')
        manifest = json.loads(meta)
        raw = (folder / 'rides.json').read_bytes()
        pins = json.loads((gt.ROOT / 'src/domain/snapshot.json').read_bytes())['2027-01-16']
        self.assertEqual(pins['manifest'], hashlib.sha256(meta).hexdigest())
        self.assertEqual(pins['rides'], manifest['dataHash'])
        self.assertEqual(hashlib.sha256(raw).hexdigest(), manifest['dataHash'])
        data = json.loads(raw)
        self.assertEqual(data['date'], '2027-01-16')
        self.assertEqual(manifest['date'], data['date'])
        self.assertEqual(manifest['sourceHash'], gt.DIGEST)
        self.assertEqual(manifest['counts'], dict(services=15, trips=12260, pilotTrips=784, rides=1393))
        self.assertEqual(len(data['rides']), 1393)
        self.assertEqual(sum(r['dep'] >= 86400 for r in data['rides']), 172)
        self.assertEqual({p['route'] for p in data['paths']}, gt.ROUTES)
        stations = {s['id']: s['children'] for s in data['stations']}
        self.assertEqual({o['id']: o['destinations'] for o in data['origins']}, gt.ORIGINS)
        for origin, targets in gt.ORIGINS.items():
            self.assertTrue(all(stations[k] for k in targets))
            direct = {r['dest'] for r in data['rides'] if r['origin'] in stations[origin]}
            missing = ['place-SB-0189']
            if origin != gt.SOUTH:
                missing.insert(0, 'place-FB-0303')
            self.assertEqual(manifest['noScheduledPath'][origin], missing)
            self.assertTrue(direct.isdisjoint(missing))
            self.assertEqual('place-FB-0303' in direct, origin == gt.SOUTH)
        train, = [r for r in data['rides'] if r['number'] == '6815' and
                  r['origin'] == 'NEC-2265-01' and r['target'] == 'NB-0137-S']
        self.assertEqual((train['dep'], train['arr']), (80580, 82620))
        self.assertFalse(any(r['number'] == '6429' for r in data['rides']))

    @unittest.skipUnless(gt.SOURCE.exists(), 'Frozen ZIP unavailable')
    def test_frozen_rebuild(self):
        with tempfile.TemporaryDirectory(dir=gt.ROOT) as tmp:
            for day, folder in [(gt.DAY, gt.OUT), (gt.SATURDAY, gt.OUT / '2027-01-16')]:
                with self.subTest(day=day):
                    gt.build(gt.SOURCE, Path(tmp), day)
                    for filename in ['rides.json', 'manifest.json']:
                        self.assertEqual((Path(tmp) / filename).read_bytes(), (folder / filename).read_bytes())
