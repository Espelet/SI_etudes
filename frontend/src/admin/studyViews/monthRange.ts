/** Build the displayed monthly window without changing the plan’s underlying horizon. */
import { localISO } from './temporal';
export interface MonthRange {
  from: string;
  to: string;
}
export function defaultMonthRange(): MonthRange {
  const now = new Date();
  return {
    from: localISO(now).slice(0, 7),
    to: localISO(new Date(now.getFullYear(), now.getMonth() + 17, 1, 12)).slice(
      0,
      7,
    ),
  };
}
export function inMonthRange(month: string, range: MonthRange) {
  const key = month.slice(0, 7);
  return key >= range.from && key <= range.to;
}
