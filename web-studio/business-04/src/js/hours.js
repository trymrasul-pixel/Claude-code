/*
 * Opening hours in Chicago time — single source for the live status, the
 * hours "film strip" and the header timecode.
 * Source: carwashfinder-us.com directory (Dec 2026). OWNER MUST CONFIRM.
 * null = closed all day.
 */
export const HOURS = {
  0: null,                 // Sunday — closed
  1: [8 * 60, 19 * 60],    // Monday    8:00 AM – 7:00 PM
  2: [8 * 60, 19 * 60],
  3: [8 * 60, 19 * 60],
  4: [8 * 60, 19 * 60],
  5: [8 * 60, 19 * 60],
  6: [8 * 60, 19 * 60],    // Saturday
};
const DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const WD = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

export function fmt(min) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  const h12 = ((h + 11) % 12) + 1;
  return m ? `${h12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}` : `${h12} ${h < 12 ? 'AM' : 'PM'}`;
}

export function chicagoNow(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Chicago', weekday: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  }).formatToParts(date);
  const get = (t) => parts.find((p) => p.type === t)?.value;
  const hh = get('hour'), mm = get('minute'), ss = get('second');
  return { day: WD[get('weekday')], minutes: Number(hh) * 60 + Number(mm), clock: `${hh}:${mm}:${ss}` };
}

function nextOpening(day) {
  for (let i = 1; i <= 7; i++) {
    const d = (day + i) % 7;
    if (HOURS[d]) return { d, i, at: HOURS[d][0] };
  }
  return null;
}

export function statusFor({ day, minutes }) {
  const today = HOURS[day];
  if (today && minutes >= today[0] && minutes < today[1]) {
    return { open: true, short: `Open · until ${fmt(today[1])}`, long: `Open now — until ${fmt(today[1])}` };
  }
  if (today && minutes < today[0]) {
    return { open: false, short: `Closed · opens ${fmt(today[0])}`, long: `Opens today at ${fmt(today[0])}` };
  }
  const n = nextOpening(day);
  const when = n.i === 1 ? 'tomorrow' : DAY[n.d];
  return { open: false, short: `Closed · opens ${when} ${fmt(n.at)}`, long: `Closed — opens ${when} at ${fmt(n.at)}` };
}

export function initHours() {
  let now;
  try { now = chicagoNow(); } catch (e) { return; }
  if (now.day === undefined || Number.isNaN(now.minutes)) return;
  const st = statusFor(now);
  document.querySelectorAll('[data-status]').forEach((el) => {
    el.classList.add(st.open ? 'is-open' : 'is-closed');
    const t = el.querySelector('[data-status-text]');
    if (t) t.textContent = st.short;
  });
  document.querySelectorAll('[data-today-status]').forEach((el) => {
    el.textContent = st.long;
    (el.parentElement || el).classList.add(st.open ? 'is-open' : 'is-closed');
  });
  document.querySelectorAll(`[data-hours] [data-day="${now.day}"]`).forEach((el) => {
    el.classList.add('is-today');
    el.setAttribute('aria-current', 'date');
  });
  // live Chicago clock, styled as a timecode
  const clocks = document.querySelectorAll('[data-clock]');
  if (clocks.length) {
    const tick = () => { const c = chicagoNow().clock; clocks.forEach((el) => { el.textContent = c; }); };
    tick();
    setInterval(tick, 1000);
  }
}
