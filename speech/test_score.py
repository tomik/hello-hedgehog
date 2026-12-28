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

class PartialCredit(unittest.TestCase):
    def test_partial_credit_preserves_omission_cost(self):
        result = compare(['a','b'], [dict(phone='c')], [[.8],[.2]])
        self.assertEqual(result['score'], 40)
        self.assertAlmostEqual(result['alignment'][0]['credit'], .8)
        self.assertEqual(result['alignment'][1]['status'], 'missing')

    def test_probability_weighted_similarity(self):
        import numpy as np
        from similarity import PhoneScorer, similarity
        self.assertGreater(similarity('ɛ','e'), similarity('ɛ','k'))
        self.assertEqual(similarity('ɛ','k'), 0)
        scorer = PhoneScorer({4:'ɛ',5:'e',6:'k',7:'s',8:'t',9:'p',10:'b',11:'z'})
        distribution = np.array([[.46,.48,.06,0,0,0,0,0]])
        value = scorer.credits(['ɛ'], distribution)[0,0]
        self.assertAlmostEqual(value, .46 + .48 * similarity('ɛ','e'))
