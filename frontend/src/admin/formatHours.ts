/** Format workload amounts consistently without changing their underlying values. */
export const formatHours = (value: string | number) =>
  Number(value).toLocaleString('fr-FR', { maximumFractionDigits: 1 });
