/* Axes with round numbers: niceRange(3.2, 11.8, 4) gives { low: 2, high: 12, ticks: [2, 4, ...] }. */
const STEPS = [1, 2, 5, 10, 20, 50];

export function niceRange(min, max, most = 5) {
  const step = STEPS.find((size) => Math.ceil(max / size) - Math.floor(min / size) <= most) ?? 100;
  const low = Math.floor(min / step) * step;
  const high = Math.max(Math.ceil(max / step) * step, low + step);
  const ticks = [];
  for (let value = low; value <= high; value += step) ticks.push(value);
  return { low, high, ticks };
}

export const scale = (low, high, from, to) => (value) => from + ((value - low) / (high - low)) * (to - from);
