"""Simultaneous one-sided binomial bounds for a fixed two-arm comparison."""

import numpy as np
from scipy.special import betaincinv, betainccinv


def lower(n, c, t, p):
    """95% lower bound in RM per 1,000 visitors, after a fixed RM25 cost.

    Each arm has n visitors. c and t count ordinary gifts under control
    and offer, respectively. p counts portrait gifts under the offer.
    Each visitor contributes at most once. Use a single fixed analysis.
    """
    # Compute each Clopper-Pearson limit once per distinct observed count.
    counts = np.stack((c, t, p))
    k, index = np.unique(counts, return_inverse=True)
    control, ordinary, portrait = index.reshape(counts.shape)

    # Bonferroni covers all three limits even when offer counts are dependent.
    tail = 0.05 / 3
    lo = np.zeros(k.shape, dtype=np.float64)
    hi = np.ones(k.shape, dtype=np.float64)
    positive = k[k > 0]
    partial = k[k < n]
    lo[k > 0] = betaincinv(positive, n - positive + 1, tail)
    hi[k < n] = betainccinv(partial + 1, n - partial, tail)

    # Ordinary gifts under control enter with a negative coefficient.
    lift = 28.10 * (lo[ordinary] - hi[control]) + 13.55 * lo[portrait]
    return np.asarray(1000 * lift - 25, dtype=np.float64)
