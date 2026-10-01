/** Official DSFR 1.15.3 light palette; the application fixes the light scheme. */
export const chartPalette = {
  text: '#161616',
  background: '#ffffff',
  grid: '#dddddd',
  selected: '#ececfe',
  before: '#666666',
  load: '#000091',
  capacity: '#755348',
  excess: '#c9191e',
  empty: '#eeeeee',
} as const;
export const heatSteps = [
  { token: 'green-emeraude-950-100', color: '#c3fad5' },
  { token: 'green-emeraude-925-125', color: '#9ef9be' },
  { token: 'yellow-tournesol-950-100', color: '#feecc2' },
  { token: 'orange-terre-battue-925-125', color: '#fddfd8' },
  { token: 'red-marianne-850-200', color: '#fcbfbf' },
] as const;
export function heatColor(load: number, capacity: number): string {
  if (!Number.isFinite(load) || !Number.isFinite(capacity) || capacity <= 0)
    return chartPalette.empty;
  const index = Math.min(4, Math.floor(Math.max(0, load / capacity) * 5));
  return heatSteps[index].color;
}
export const heatLegend = `linear-gradient(to right, ${heatSteps.map((step, index) => `${step.color} ${index * 20}% ${(index + 1) * 20}%`).join(', ')})`;
