"""Experimental partial credit from PanPhon features and CTC probabilities."""
import csv
from functools import lru_cache
from importlib.metadata import distribution
from unicodedata import normalize

import numpy as np


def load_features():
    # Only the published feature table is needed, not PanPhon's analysis stack.
    table = distribution('panphon').locate_file('panphon/data/ipa_all.csv')
    with table.open(encoding='utf8', newline='') as source:
        rows = csv.reader(source)
        header = next(rows)
        syllabic = header.index('syl') - 1
        features = {normalize('NFD', key): values for key, *values in rows}
    return features, syllabic


FEATURES, SYLLABIC = load_features()


def similarity(target, candidate):
    target = normalize('NFD', target)
    candidate = normalize('NFD', candidate)
    if target == candidate:
        return 1.0
    left, right = FEATURES.get(target), FEATURES.get(candidate)
    if not left or not right or left[SYLLABIC] != right[SYLLABIC]:
        return 0.0
    differences = sum(a != b for a, b in zip(left, right))
    # Heuristic decay. Distinct IPA symbols never receive full credit.
    return 0.75 ** max(1, differences)


class PhoneScorer:
    def __init__(self, vocabulary):
        self.phones = tuple(vocabulary[i] for i in range(4, max(vocabulary)+1))

    @lru_cache(maxsize=512)
    def weights(self, target):
        return np.array([similarity(target, phone) for phone in self.phones])

    def credits(self, expected, probabilities):
        weights = np.stack([self.weights(phone) for phone in expected])
        return np.clip(weights @ probabilities.T, 0, 1)
