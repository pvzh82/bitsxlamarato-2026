export function useChartColors() {
  const dark =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;
  return dark
    ? { gastrostomy: '#3987e5', niv: '#d95926' }
    : { gastrostomy: '#2a78d6', niv: '#eb6834' };
}
