/*
 * Opening hours in Chicago time. Single source for the live "open now" status.
 * Static HTML tables carry the same hours so the site reads fine without JS.
 * OWNER: confirm these before launch (see docs/RESEARCH.md).
 */
export const HOURS = {
  0: [8 * 60, 18 * 60],        // Sunday    8:00 AM – 6:00 PM
  1: [8 * 60, 19 * 60],        // Monday    8:00 AM – 7:00 PM
  2: [8 * 60, 19 * 60],
  3: [8 * 60, 19 * 60],
  4: [8 * 60, 19 * 60],
  5: [8 * 60, 19 * 60 + 45],   // Friday    8:00 AM – 7:45 PM
  6: [8 * 60, 19 * 60 + 45],   // Saturday
};
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const WD = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

export function fmt(min) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  const h12 = ((h + 11) % 12) + 1;
  return `${h12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}

export function chicagoNow(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Chicago', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(date);
  const get = (t) => parts.find((p) => p.type === t)?.value;
  return { day: WD[get('weekday')], minutes: Number(get('hour')) * 60 + Number(get('minute')) };
}

export function statusFor({ day, minutes }) {
  const [open, close] = HOURS[day];
  if (minutes >= open && minutes < close) {
    const left = close - minutes;
    return { open: true, short: `Open · until ${fmt(close)}`, long: left <= 45 ? `Open — closes at ${fmt(close)}` : `Open until ${fmt(close)}` };
  }
  if (minutes < open) return { open: false, short: `Closed · opens ${fmt(open)}`, long: `Opens today at ${fmt(open)}` };
  const next = (day + 1) % 7;
  return { open: false, short: `Closed · opens ${fmt(HOURS[next][0])}`, long: `Closed — opens ${next === 0 ? 'Sunday' : 'tomorrow'} at ${fmt(HOURS[next][0])}` };
}

export function initHours() {
  let now;
  try { now = chicagoNow(); } catch (e) { return; }
  if (now.day === undefined || Number.isNaN(now.minutes)) return;
  const st = statusFor(now);
  const [o, c] = HOURS[now.day];

  document.querySelectorAll('[data-status]').forEach((el) => {
    el.classList.add(st.open ? 'is-open' : 'is-closed');
    const t = el.querySelector('[data-status-text]');
    if (t) t.textContent = st.short;
  });
  document.querySelectorAll('[data-today-hours]').forEach((el) => {
    el.textContent = `${DAY_NAMES[now.day]}, ${fmt(o)} – ${fmt(c)}`;
  });
  document.querySelectorAll('[data-today-status]').forEach((el) => {
    el.textContent = st.long;
    el.classList.add(st.open ? 'is-open' : 'is-closed');
  });
  document.querySelectorAll(`[data-hours] tr[data-day="${now.day}"]`).forEach((tr) => tr.classList.add('is-today'));
}
