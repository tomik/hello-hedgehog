"""Align decoded phone events to the target, retaining their recording times."""

def compare(expected, events, credits=None):
    def substitution(i, j):
        if credits is None:
            return float(expected[i] != events[j]['phone'])
        return 1 - float(credits[i][j])

    # Insertions and deletions still cost one. Prefer substitutions on ties.
    costs = [list(range(len(events) + 1))]
    for i in range(1, len(expected)+1):
        row = [i]
        for j in range(1, len(events)+1):
            row.append(min(costs[i-1][j] + 1, row[-1] + 1,
                           costs[i-1][j-1] + substitution(i-1, j-1)))
        costs.append(row)

    i, j = len(expected), len(events)
    similarity = round(100 * (1 - costs[i][j] / max(i, j, 1)))
    alignment = []
    while i or j:
        if i and j and costs[i][j] == costs[i-1][j-1] + substitution(i-1, j-1):
            i -= 1
            j -= 1
            status = 'match' if expected[i] == events[j]['phone'] else 'different'
            alignment.append(dict(events[j], target=expected[i], status=status, credit=1-substitution(i, j)))
        elif i and costs[i][j] == costs[i-1][j] + 1:
            i -= 1
            alignment.append(dict(target=expected[i], status='missing'))
        else:
            j -= 1
            alignment.append(dict(events[j], status='extra'))
    return dict(score=similarity, alignment=alignment[::-1])
