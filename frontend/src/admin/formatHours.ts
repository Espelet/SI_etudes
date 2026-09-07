export const formatHours = (value: string | number) =>
  Number(value).toLocaleString('fr-FR', { maximumFractionDigits: 1 });
