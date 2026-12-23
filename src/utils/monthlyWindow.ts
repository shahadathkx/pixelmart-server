export interface MonthlyWindow {
  start: Date;
  end: Date;
  months: string[];
}

export function getLastTwelveMonthWindow(now = new Date()): MonthlyWindow {
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11, 1));
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
  const months = Array.from({ length: 12 }, (_value, index) => {
    const date = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + index, 1));
    return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
  });
  return { start, end, months };
}
