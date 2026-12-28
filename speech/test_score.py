import unittest
from score import compare


class Alignment(unittest.TestCase):
    def test_repeated_phone(self):
        events = [dict(phone='a', time=0.1), dict(phone='a', time=0.3)]
        result = compare(['a','a'], events)
        self.assertEqual(result['score'], 100)
        self.assertEqual(result['alignment'][1]['time'], 0.3)

    def test_missing_has_no_invented_time(self):
        result = compare(['a','b','c'], [dict(phone='a'), dict(phone='c')])
        self.assertEqual(result['alignment'][1], dict(target='b', status='missing'))
        self.assertEqual(result['score'], 67)

    def test_extra_and_substitution(self):
        result = compare(['a','b'], [dict(phone=x) for x in 'cad'])
        self.assertEqual([x['status'] for x in result['alignment']], ['extra','match','different'])
