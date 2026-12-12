export function valueAt(times: number[], values: number[], t: number): number {
  const tt = Math.min(t, times[times.length - 1]);
  for (let i = 1; i < times.length; i++) {
    if (tt <= times[i]) {
      const f = (tt - times[i - 1]) / (times[i] - times[i - 1]);
      return values[i - 1] + f * (values[i] - values[i - 1]);
    }
  }
  return values[values.length - 1];
}
