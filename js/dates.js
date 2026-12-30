// Date helpers. Days are handled as local "YYYY-MM-DD" strings everywhere.
export const pad = (n) => String(n).padStart(2, '0');
export const toStr = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const today = () => toStr(new Date());
export const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return toStr(d); };
export const daysInMonth = (y, m) => new Date(y, m + 1, 0).getDate();
export const addMonths = (s, n) => {
  const d = parse(s); const day = d.getDate();
  d.setDate(1); d.setMonth(d.getMonth() + n);
  d.setDate(Math.min(day, daysInMonth(d.getFullYear(), d.getMonth())));
  return toStr(d);
};
export const dow = (s) => parse(s).getDay();
export const startOfWeek = (s) => addDays(s, -dow(s));
export const startOfMonth = (s) => s.slice(0, 8) + '01';
export const endOfMonth = (s) => { const d = parse(s); return s.slice(0, 8) + pad(daysInMonth(d.getFullYear(), d.getMonth())); };
export const startOfYear = (s) => s.slice(0, 4) + '-01-01';
export const endOfYear = (s) => s.slice(0, 4) + '-12-31';
export const localDayOf = (iso) => toStr(new Date(iso));
export const dayStartISO = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d).toISOString(); };
export const range = (from, to) => { const out = []; for (let s = from; s <= to; s = addDays(s, 1)) out.push(s); return out; };

export const fmt = (s, opts) => parse(s).toLocaleDateString(undefined, opts);
export const fmtTime = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  return new Date(2000, 0, 1, h, m).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
};
export const fmtClock = (iso) => new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });

// Does a task (one-off or repeating) fall on the given day?
export function occursOn(t, s) {
  if (!t.due_date) return false; // undated tasks don't belong to any day
  if (s < t.due_date) return false;
  if (t.repeat_until && s > t.repeat_until) return false;
  switch (t.recurrence) {
    case 'daily': return true;
    case 'weekdays': { const w = dow(s); return w > 0 && w < 6; }
    case 'weekly': {
      const days = t.repeat_days && t.repeat_days.length ? t.repeat_days : [dow(t.due_date)];
      return days.includes(dow(s));
    }
    case 'monthly': {
      const start = parse(t.due_date).getDate();
      const d = parse(s);
      return d.getDate() === Math.min(start, daysInMonth(d.getFullYear(), d.getMonth()));
    }
    default: return s === t.due_date;
  }
}

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export function describeRepeat(t) {
  switch (t.recurrence) {
    case 'daily': return 'daily';
    case 'weekdays': return 'weekdays';
    case 'weekly': {
      const days = t.repeat_days && t.repeat_days.length ? t.repeat_days : [dow(t.due_date)];
      return 'weekly · ' + [...days].sort().map((d) => DAY_NAMES[d]).join(', ');
    }
    case 'monthly': return 'monthly';
    default: return '';
  }
}
