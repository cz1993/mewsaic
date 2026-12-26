"""Fixed-sample normal interval for the change in net receipts per 1,000 visitors."""

import numpy as np


def lower(n, c, t, p):
    """One-sided nominal 95% lower bound in RM, with n >= 2 visitors per arm.

    c and t count ordinary donations in the control and offer arms. p counts
    portrait donations in the offer arm. Visitors contribute at most once.
    Arrays must have equal shape and valid counts, including t + p <= n.
    """
    c, t, p = (np.asarray(a, dtype=np.float64) for a in (c, t, p))
    ordinary, portrait = 2810.0, 1355.0  # sen received after processing
    zero = n - t - p
    # Sum squared differences over unordered visitor pairs in each arm.
    # The ordinary/portrait term accounts for mutually exclusive donations.
    control_ss = ordinary**2 * c * (n - c)
    offer_ss = (ordinary**2 * t * zero + portrait**2 * p * zero
                + (ordinary - portrait)**2 * t * p)
    # Pair sum divided by n*(n-1) is the Bessel-corrected sample variance.
    se = np.sqrt((control_ss + offer_ss) / (n - 1)) / n
    lift = (ordinary * (t - c) + portrait * p) / n
    # Scale sen/visitor to RM/1,000 visitors and deduct one monthly reserve.
    return np.asarray(10 * (lift - 1.6448536269514722 * se) - 25, dtype=np.float64)
