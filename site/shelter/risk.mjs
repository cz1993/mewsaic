// Independent visitors, fixed hypothetical rates, all cash flows in sen.
// For both portraits and non-portrait losses, the conditional mean is at
// most 1000*50/950. A binomial Chernoff bound above 160 is below 2e-31.
const LIMIT = 160;

// Fill masses for Binomial(n, numerator/denominator) from 0 to min(n, LIMIT).
function binomial(out, n, numerator, denominator) {
  const end = Math.min(n, LIMIT);
  if (numerator === denominator || numerator === 0) {
    out.fill(0, 0, end + 1);
    out[numerator ? n : 0] = 1;
    return;
  }
  const misses = denominator - numerator;
  out[0] = (misses / denominator) ** n;
  for (let i = 1; i <= end; i++) {
    out[i] = out[i - 1] * ((n - i + 1) * numerator) / (i * misses);
  }
}

export function risk(g, s, r, d, prior, labor) {
  if (![g, s, r, d, prior, labor].every(Number.isInteger) ||
      g < 0 || g > 50 || s < 0 || s > g || r < 0 || r > g ||
      d < 0 || d > 50 || ![1500, 3000, 6000].includes(prior) ||
      labor < 0 || labor > 25000) {
    throw new RangeError('Invalid monthly scenario');
  }

  const ordinary = 97 * prior / 100 - 100;
  const cost = 2500 + labor;
  const net = 1355 * g - 1500 * r - ordinary * (s + d) - cost;
  // Includes g=0. Even a fully retained portrait cannot offset a switch.
  if (s === g || r === g) return {net, loss: 1};

  const portraits = new Float64Array(LIMIT + 1);
  const switches = new Float64Array(LIMIT + 1);
  const refunds = new Float64Array(LIMIT + 1);
  const skipped = new Float64Array(LIMIT + 1);
  binomial(portraits, 1000, g, 1000);
  let loss = 0;
  for (let k = 0; k <= LIMIT; k++) {
    const before = 1355 * k - cost;
    if (before < 0) {
      loss += portraits[k];
      continue;
    }
    // These three counts are independent conditional on k portraits.
    binomial(switches, k, s, g);
    binomial(refunds, k, r, g);
    binomial(skipped, 1000 - k, d, 1000 - g);
    // skipped[i] becomes P(at least i abandoned gifts). Use a direct tail
    // sum to retain precision even for near-zero downside probabilities.
    for (let i = LIMIT - 1; i >= 0; i--) skipped[i] += skipped[i + 1];

    let conditional = 0;
    for (let j = 0; j <= k; j++) {
      if (!refunds[j]) continue;
      // A tie covers all costs. One more lost ordinary donation is a loss.
      const firstLoss = Math.floor((before - 1500 * j) / ordinary) + 1;
      if (firstLoss <= 0) {
        conditional += refunds[j];
        continue;
      }
      let chance = 0;
      for (let i = 0; i <= k; i++) {
        chance += switches[i] * (i >= firstLoss ? 1 : skipped[firstLoss - i]);
      }
      conditional += refunds[j] * chance;
    }
    loss += portraits[k] * conditional;
  }
  return {net, loss: Math.min(1, loss)};
}
