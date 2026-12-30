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

    def test_bad_input(self):
        with self.assertRaises(ValueError):
            gt.coordinate({'lon': '0', 'lat': 'nan'}, '')
        with self.assertRaises(ValueError):
            gt.transfer_rules([])
        with self.assertRaisesRegex(ValueError, 'checksum'):
            gt.build(Path(__file__), gt.OUT)

    def test_published_subset(self):
        manifest = json.loads((gt.OUT / 'manifest.json').read_bytes())
        raw = (gt.OUT / 'rides.json').read_bytes()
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

    @unittest.skipUnless(gt.SOURCE.exists(), 'Frozen ZIP unavailable')
    def test_frozen_rebuild(self):
        with tempfile.TemporaryDirectory(dir=gt.ROOT) as tmp:
            gt.build(gt.SOURCE, Path(tmp))
            self.assertEqual((Path(tmp) / 'rides.json').read_bytes(), (gt.OUT / 'rides.json').read_bytes())
