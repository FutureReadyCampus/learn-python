"""Exercise each displayed portal name against the actual board interpreter (#8)."""
import unittest

from check_lessons import load, spec_of
from puzzle import run


class PortalControls(unittest.TestCase):
    def test_every_named_endpoint_can_toggle_its_own_state(self):
        layouts = set()
        boards = endpoints = 0
        for lesson in load():
            spec = spec_of(lesson)
            portals = spec['portals']
            if not portals:
                continue
            boards += 1
            layouts.add(len(portals))
            self.assertEqual(len(set(map(tuple, portals.values()))), len(portals))
            for key, (x, y) in portals.items():
                with self.subTest(lesson=lesson['id'], endpoint=key):
                    self.assertEqual(lesson['O'][y][x], key)
                    name = 'portal_' + key
                    source = f'{name}.is_active = False\n{name}.is_active = True'
                    result = run(spec, source)
                    self.assertIsNone(result['static'])
                    self.assertTrue(result['runs'])
                    for trial in result['runs']:
                        self.assertIsNone(trial['error'])
                        self.assertEqual([(a['k'], a['on']) for a in trial['actions']],
                                         [(key, False), (key, True)])
                    endpoints += 1
        self.assertTrue({2, 4, 6}.issubset(layouts))
        print(f'{boards} boards, {endpoints} portal names • off → on')


if __name__ == '__main__':
    unittest.main()
