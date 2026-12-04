package kz.kestesi.widget;

import android.app.AlarmManager;
import android.content.ContentUris;
import android.content.Context;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.provider.AlarmClock;
import android.provider.CalendarContract;

import java.util.Calendar;
import java.util.TimeZone;

/** 1–10. Время и дата. */
final class KTime {

    static final String[][] TZ = {
        {"Курык", "Asia/Aqtau"}, {"Актау", "Asia/Aqtau"}, {"Алматы", "Asia/Almaty"}, {"Астана", "Asia/Almaty"},
        {"Нью-Йорк", "America/New_York"}, {"Лондон", "Europe/London"}, {"Москва", "Europe/Moscow"},
        {"Стамбул", "Europe/Istanbul"}, {"Дубай", "Asia/Dubai"}, {"Париж", "Europe/Paris"}, {"Берлин", "Europe/Berlin"},
        {"Токио", "Asia/Tokyo"}, {"Сеул", "Asia/Seoul"}, {"Пекин", "Asia/Shanghai"}, {"Лос-Анджелес", "America/Los_Angeles"},
        {"Сидней", "Australia/Sydney"}, {"Ташкент", "Asia/Tashkent"}, {"Бишкек", "Asia/Bishkek"}, {"Баку", "Asia/Baku"},
        {"Тбилиси", "Asia/Tbilisi"}, {"Сингапур", "Asia/Singapore"},
    };

    static String tzOf(String city) {
        for (String[] t : TZ) if (t[0].equalsIgnoreCase(city.trim())) return t[1];
        return "Asia/Aqtau";
    }

    static Card build(Context c, Kinds.Kind k, Store s, int size, int wid) {
        Card card = new Card(k);
        Calendar now = Kx.now();
        long ms = now.getTimeInMillis();
        switch (k.id) {
            case 1: {
                card.title = "";
                AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
                AlarmManager.AlarmClockInfo next = am == null ? null : am.getNextAlarmClock();
                if (next != null) {
                    Calendar a = Kx.now(); a.setTimeInMillis(next.getTriggerTime());
                    boolean today = Store.daysBetween(now, a) == 0;
                    card.sub("Будильник " + (today ? "" : Store.daysBetween(now, a) == 1 ? "завтра " : Kx.dateShort(a) + " ") + Kx.hhmm(a));
                }
                card.tap = new Intent(AlarmClock.ACTION_SHOW_ALARMS);
                card.next(Kx.nextMinutes(30));
                break;
            }
            case 2: {
                String[] cities = {k.get(s, "c1"), k.get(s, "c2"), k.get(s, "c3")};
                TimeZone here = TimeZone.getDefault();
                for (int i = 0; i < 3; i++) {
                    String tz = tzOf(cities[i]);
                    card.tz[i] = tz;
                    card.tzName[i] = cities[i];
                    int diffMin = (TimeZone.getTimeZone(tz).getOffset(ms) - here.getOffset(ms)) / 60000;
                    String d;
                    if (diffMin == 0) d = "как здесь";
                    else d = (diffMin > 0 ? "+" : "−") + Kx.dec(Math.abs(diffMin) / 60.0, 1) + " ч";
                    Calendar there = Calendar.getInstance(TimeZone.getTimeZone(tz));
                    int dd = there.get(Calendar.DAY_OF_YEAR) - now.get(Calendar.DAY_OF_YEAR);
                    if (dd != 0) d += dd > 0 || dd < -300 ? " · завтра" : " · вчера";
                    card.tzNote[i] = d;
                }
                card.tap = new Intent(AlarmClock.ACTION_SHOW_ALARMS);
                card.next(Kx.nextMinutes(60));
                break;
            }
            case 3: {
                Calendar ny = Kx.now(); ny.clear(); ny.set(now.get(Calendar.YEAR) + 1, Calendar.JANUARY, 1);
                long left = ny.getTimeInMillis() - ms;
                int days = (int) (left / 86_400_000L), hours = (int) (left % 86_400_000L / 3_600_000L);
                if (days == 0) {
                    card.value("Сегодня", null).countdown(ny.getTimeInMillis(), "%s до полуночи");
                    card.sub("31 декабря — последний день года");
                    card.next(ny.getTimeInMillis() + 1000);
                } else {
                    card.value(String.valueOf(days), Store.plural(days, "день", "дня", "дней").replaceFirst("^\\d+ ", ""));
                    card.sub("и " + Store.plural(hours, "час", "часа", "часов") + " до " + (now.get(Calendar.YEAR) + 1) + " года");
                    card.next(Kx.nextMinutes(60));
                }
                card.progress(yearFraction(now));
                card.foot = "1 января, " + Kx.DOW_FULL[ny.get(Calendar.DAY_OF_WEEK)];
                break;
            }
            case 4: {
                String name = k.get(s, "name"), date = k.get(s, "date");
                Calendar next = Store.nextYearly(date);
                if (next == null) { card.value("—", null).sub("Укажите дату в настройках"); break; }
                int days = Store.daysBetween(now, next);
                Calendar born = Store.parseDate(date);
                boolean hasYear = date.trim().split("[.\\-/ ]").length > 2;
                int age = hasYear ? next.get(Calendar.YEAR) - born.get(Calendar.YEAR) : 0;
                boolean mine = name.trim().isEmpty() || name.equalsIgnoreCase("мой") || name.equalsIgnoreCase("я");
                card.meta = mine ? "" : name;
                if (days == 0) {
                    card.value("Сегодня!", null).valueRole = Card.ACCENT;
                    card.sub(mine ? "С днём рождения!" + (age > 0 ? " Вам " + Store.plural(age, "год", "года", "лет") : "")
                            : "Поздравьте: " + name + (age > 0 ? ", " + Store.plural(age, "год", "года", "лет") : ""));
                } else {
                    card.value(String.valueOf(days), Store.plural(days, "день", "дня", "дней").replaceFirst("^\\d+ ", ""));
                    card.sub(Kx.date(next) + (age > 0 ? " · исполнится " + Store.plural(age, "год", "года", "лет") : ""));
                    Calendar prev = (Calendar) next.clone(); prev.add(Calendar.YEAR, -1);
                    card.progress(1 - days / (double) Store.daysBetween(prev, next));
                }
                card.next(Kx.tomorrow());
                break;
            }
            case 5: {
                double f = yearFraction(now);
                int total = now.getActualMaximum(Calendar.DAY_OF_YEAR), day = now.get(Calendar.DAY_OF_YEAR);
                card.value(Kx.dec(f * 100, 1), "%").progress(f);
                card.sub("день " + day + " из " + total);
                card.foot = "до конца " + now.get(Calendar.YEAR) + " — " + Store.days(total - day);
                card.next(Kx.nextMinutes(60));
                break;
            }
            case 6: {
                long start = Store.midnight(now).getTimeInMillis();
                double f = (ms - start) / 86_400_000.0;
                card.value(Kx.dec(f * 24, 1), "ч").progress(f);
                card.sub("прошло " + Math.round(f * 100) + " % дня");
                card.foot = "до полуночи " + Store.hm((start + 86_400_000L - ms) / 60000);
                card.next(Kx.nextMinutes(10));
                break;
            }
            case 7: {
                Calendar iso = Calendar.getInstance();
                iso.setFirstDayOfWeek(Calendar.MONDAY);
                iso.setMinimalDaysInFirstWeek(4);
                iso.setTimeInMillis(ms);
                int w = iso.get(Calendar.WEEK_OF_YEAR);
                Calendar mon = (Calendar) iso.clone();
                mon.set(Calendar.DAY_OF_WEEK, Calendar.MONDAY);
                Calendar sun = (Calendar) mon.clone(); sun.add(Calendar.DAY_OF_YEAR, 6);
                card.value(String.valueOf(w), "неделя");
                card.sub(Kx.dateShort(mon) + " — " + Kx.dateShort(sun));
                int weeks = iso.getActualMaximum(Calendar.WEEK_OF_YEAR);
                card.foot = (w % 2 == 0 ? "чётная" : "нечётная") + " · всего " + weeks;
                card.next(Kx.tomorrow());
                break;
            }
            case 8: month(c, k, s, card, now); break;
            case 9: event(c, k, s, card, now, wid); break;
            case 10: {
                card.sub = Kx.DOW[now.get(Calendar.DAY_OF_WEEK)] + " · " + Kx.dateShort(now);
                card.tap = new Intent(AlarmClock.ACTION_SHOW_ALARMS);
                card.next(Kx.tomorrow());
                break;
            }
        }
        return card;
    }

    static double yearFraction(Calendar now) {
        Calendar a = Kx.now(); a.clear(); a.set(now.get(Calendar.YEAR), 0, 1);
        Calendar b = Kx.now(); b.clear(); b.set(now.get(Calendar.YEAR) + 1, 0, 1);
        return (now.getTimeInMillis() - a.getTimeInMillis()) / (double) (b.getTimeInMillis() - a.getTimeInMillis());
    }

    /** Заполнить сетку месяца. marks — какие дни отметить (yyyy-MM-dd → true). */
    static Calendar fillMonth(Card card, Calendar shown, Calendar today, Store s, String markKey, String cellAct) {
        card.gridHead = new String[]{"пн", "вт", "ср", "чт", "пт", "сб", "вс"};
        Calendar d = (Calendar) shown.clone();
        d.set(Calendar.DAY_OF_MONTH, 1);
        int lead = (d.get(Calendar.DAY_OF_WEEK) + 5) % 7;
        int days = d.getActualMaximum(Calendar.DAY_OF_MONTH);
        int rows = (lead + days + 6) / 7;
        card.gridRows = rows;
        for (int i = 0; i < 42; i++) {
            int day = i - lead + 1;
            if (day < 1 || day > days) { card.cells[i] = ""; continue; }
            d.set(Calendar.DAY_OF_MONTH, day);
            card.cells[i] = String.valueOf(day);
            int col = i % 7;
            boolean isToday = Store.daysBetween(today, d) == 0;
            boolean past = d.before(Store.midnight(today));
            card.cellRole[i] = col >= 5 ? Card.NEXT : past && markKey != null ? Card.DIM : Card.TEXT;
            if (markKey != null && Kx.marked(s, markKey, Store.day(d))) card.cellBg[i] = 3;
            else if (isToday) { card.cellBg[i] = 2; card.cellRole[i] = Card.TEXT; }
            if (cellAct != null && !d.after(today)) { card.cellAct[i] = cellAct; card.cellArg[i] = Store.day(d); }
        }
        return d;
    }

    private static void month(Context c, Kinds.Kind k, Store s, Card card, Calendar now) {
        int off = s.i(k.p("off"), 0);
        Calendar shown = Kx.now(); shown.add(Calendar.MONTH, off);
        fillMonth(card, shown, now, s, null, null);
        card.title = Kx.cap(Kx.MONTHS[shown.get(Calendar.MONTH)]) + " " + shown.get(Calendar.YEAR);
        Calendar iso = Kx.now(); iso.setFirstDayOfWeek(Calendar.MONDAY); iso.setMinimalDaysInFirstWeek(4);
        card.meta = off == 0 ? "неделя " + iso.get(Calendar.WEEK_OF_YEAR) : "";
        card.btn(new Card.Btn("‹", "nav", "-1"), new Card.Btn(off == 0 ? "Сегодня " + Kx.dateShort(now) : "К сегодня", "nav", "0"),
                new Card.Btn("›", "nav", "1"));
        card.next(Kx.tomorrow());
    }

    private static void event(Context c, Kinds.Kind k, Store s, Card card, Calendar now, int wid) {
        long ms = now.getTimeInMillis();
        String title = null, where = null; long when = Long.MAX_VALUE; boolean allDay = false; long evId = -1;
        if (Kx.granted(c, Kinds.CAL)) {
            Uri.Builder b = CalendarContract.Instances.CONTENT_URI.buildUpon();
            ContentUris.appendId(b, ms - 6 * 3_600_000L);
            ContentUris.appendId(b, ms + 60L * 86_400_000L);
            try (Cursor cur = c.getContentResolver().query(b.build(),
                    new String[]{CalendarContract.Instances.TITLE, CalendarContract.Instances.BEGIN, CalendarContract.Instances.END,
                            CalendarContract.Instances.ALL_DAY, CalendarContract.Instances.EVENT_LOCATION, CalendarContract.Instances.EVENT_ID},
                    null, null, CalendarContract.Instances.BEGIN + " ASC")) {
                while (cur != null && cur.moveToNext()) {
                    long begin = cur.getLong(1), end = cur.getLong(2);
                    boolean ad = cur.getInt(3) == 1;
                    if (ad) { // события на весь день хранятся в UTC
                        begin -= TimeZone.getDefault().getOffset(begin);
                        end -= TimeZone.getDefault().getOffset(end);
                    }
                    if (end <= ms) continue;
                    if (begin < when) { title = cur.getString(0); when = begin; allDay = ad; where = cur.getString(4); evId = cur.getLong(5); }
                    break;
                }
            } catch (Exception ignored) {
            }
        }
        for (String line : s.lines(k.p("f.own"), "")) {
            String[] p = line.split("\\s+", 3);
            if (p.length < 2) continue;
            Calendar d = Store.parseDate(p[0]);
            if (d == null) continue;
            String rest = line.substring(p[0].length()).trim();
            boolean timed = p[1].matches("\\d{1,2}:\\d{2}");
            if (timed) {
                String[] hm = p[1].split(":");
                d.set(Calendar.HOUR_OF_DAY, Integer.parseInt(hm[0])); d.set(Calendar.MINUTE, Integer.parseInt(hm[1]));
                rest = p.length > 2 ? p[2] : "";
            }
            if (p[0].split("[.\\-/]").length == 2 && d.getTimeInMillis() + 86_400_000L < ms) d.add(Calendar.YEAR, 1);
            long t = d.getTimeInMillis();
            if (t + (timed ? 0 : 86_400_000L) <= ms) continue;
            if (t < when) { when = t; title = rest.isEmpty() ? "Событие" : rest; allDay = !timed; where = null; evId = -1; }
        }
        if (title == null) {
            if (!Kx.granted(c, Kinds.CAL) && s.lines(k.p("f.own"), "").isEmpty()) {
                Card p = Kx.needPerm(c, k, wid, "доступ к календарю");
                card.arch = p.arch; card.value = p.value; card.sub = p.sub; card.subRole = p.subRole; card.tap = p.tap;
                return;
            }
            card.value("Свободно", null).sub("Событий на 60 дней нет");
            card.next(Kx.nextMinutes(60));
            return;
        }
        Calendar w = Kx.now(); w.setTimeInMillis(when);
        long left = when - ms;
        int days = Store.daysBetween(now, w);
        card.sub(title);
        card.subRole = Card.TEXT;
        if (left <= 0) {
            card.value("Идёт", null).valueRole = Card.ACCENT;
        } else if (!allDay && left < 3_600_000L) {
            card.value("Скоро", null).countdown(when, "через %s");
            card.valueRole = Card.ACCENT;
        } else if (days == 0) {
            card.value(allDay ? "Сегодня" : Kx.hhmm(w), allDay ? null : "сегодня");
        } else if (days == 1) {
            card.value(allDay ? "Завтра" : Kx.hhmm(w), allDay ? null : "завтра");
        } else {
            card.value(String.valueOf(days), Store.plural(days, "день", "дня", "дней").replaceFirst("^\\d+ ", ""));
        }
        card.foot = Kx.cap(Kx.DOW_FULL[w.get(Calendar.DAY_OF_WEEK)]) + ", " + Kx.date(w) + (allDay ? "" : " · " + Kx.hhmm(w))
                + (where != null && !where.isEmpty() ? " · " + where : "");
        card.tap = evId >= 0 ? new Intent(Intent.ACTION_VIEW, ContentUris.withAppendedId(CalendarContract.Events.CONTENT_URI, evId))
                : new Intent(Intent.ACTION_VIEW, CalendarContract.CONTENT_URI.buildUpon().appendPath("time").build());
        card.next(left > 3_600_000L ? Math.min(when - 3_600_000L + 1000, Kx.nextMinutes(30)) : when + 60_000);
    }

    static void act(Context c, Kinds.Kind k, Store s, String act, String arg) {
        if (k.id == 8 && "nav".equals(act)) {
            int d = Integer.parseInt(arg);
            s.put(k.p("off"), d == 0 ? 0 : s.i(k.p("off"), 0) + d);
        }
    }

    private KTime() {}
}
