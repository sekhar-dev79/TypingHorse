/**
 * Calculate consistency score from WPM samples.
 * Uses weighted standard deviation (recent samples weighted heavier)
 * and normalizes to a 0-100 score.
 */
export function calculateConsistency(wpmSamples: readonly number[]): number {
  if (wpmSamples.length < 2) return 100;

  const n = wpmSamples.length;

  // Weight recent samples higher (linear weighting)
  let weightedSum = 0;
  let totalWeight = 0;
  for (let i = 0; i < n; i++) {
    const weight = 1 + i; // later samples get more weight
    const sample = wpmSamples[i];
    if (sample !== undefined) {
      weightedSum += sample * weight;
      totalWeight += weight;
    }
  }

  const weightedMean = weightedSum / totalWeight;

  // Weighted variance
  let varianceSum = 0;
  let varianceWeightTotal = 0;
  for (let i = 0; i < n; i++) {
    const weight = 1 + i;
    const sample = wpmSamples[i];
    if (sample !== undefined) {
      const diff = sample - weightedMean;
      varianceSum += weight * diff * diff;
      varianceWeightTotal += weight;
    }
  }

  const weightedStdDev = Math.sqrt(varianceSum / varianceWeightTotal);

  // Coefficient of variation: normalize std dev by mean
  if (weightedMean === 0) return 100;
  const cv = weightedStdDev / weightedMean;

  // Convert to 0-100 score: lower cv = higher consistency
  // cv of 0 = 100% consistent, cv of 0.5+ = ~0% consistent
  const score = Math.max(0, Math.min(100, Math.round((1 - cv * 2) * 100)));
  return score;
}
