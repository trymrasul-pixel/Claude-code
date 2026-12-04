package kz.kestesi.widget;

import android.content.Context;
import android.content.Intent;

import java.util.Calendar;

/**
 * 101–109. Расписание 9«А» в карточной системе: те же девять видов, что и раньше,
 * но с выбором размера (2×2 · 4×1 · 4×2 · 4×4) и перестройкой при растягивании.
 */
final class KSchedule {

    static final int FIRST = 101;
    /** Вид карточки для старого виджета расписания с ключом key (day, now, …). */
    static Kinds.Kind kindFor(String key) {
        for (Kinds.Kind k : Kinds.inCategory(Kinds.SCHEDULE)) if (k.key.equals(key)) return k;
        return Kinds.byId(FIRST);
    }

    static Card build(Context c, Kinds.Kind k, Store s, int size, int wid) {
        Card card = new Card(k);
        Calendar now = Kx.now();
        Schedule.State st = Schedule.compute(now);
        card.tap = new Intent(c, MainActivity.class);
        card.next(st.nextUpdate);
        boolean today = st.offset == 0;
        switch (k.key) {
            case "day": {
                card.title = st.header;
                card.meta = Schedule.CLASS_NAME;
                status(card, st);
                card.rows(rows(st, size, size == L ? 0 : focus(st), size == S));
                if (size == L) card.foot(lessons(st) + " · " + st.dayStart + "–" + st.dayEnd);
                card.maxRows = size == S ? 3 : 4;
                card.value = st.big;
                card.valueRole = st.accent ? Card.ACCENT : Card.TEXT;
                break;
            }
            case "now": {
                if (today && st.cur >= 0) { card.title = (st.cur + 1) + "-сабақ"; card.meta = st.rows[st.cur].time; }
                else if (today && st.nxt > 0) { card.title = "Үзіліс"; card.meta = "келесі " + st.rows[st.nxt].time.substring(0, 5); }
                else card.title = st.header;
                if (today && st.nxt > 0 && st.cur < 0) {
                    card.value(st.rows[st.nxt].subject, null);
                    card.valueRole = Card.NEXT;
                } else {
                    card.value(st.big, null);
                    card.valueRole = st.accent ? Card.ACCENT : Card.TEXT;
                }
                status(card, st);
                if (st.progress >= 0) card.progress(st.progress / 1000.0);
                if (size != S || st.countdownFormat == null) card.foot(nextLine(st));
                break;
            }
            case "line": {
                card.title = st.header;
                card.meta = Schedule.CLASS_NAME;
                card.value(st.big, null);
                card.valueRole = st.accent ? Card.ACCENT : Card.TEXT;
                status(card, st);
                String n = nextLine(st);
                if (card.sub == null) card.sub(n); else card.foot(n);
                if (st.progress >= 0 && size != W) card.progress(st.progress / 1000.0);
                break;
            }
            case "week": {
                card.title = "Апта";
                card.meta = Schedule.CLASS_NAME;
                int n = 0;
                for (int d = Calendar.MONDAY; d <= Calendar.SATURDAY; d++) if (Schedule.isSchoolDay(d)) n++;
                Card.Row[] rows = new Card.Row[n];
                int i = 0;
                for (int d = Calendar.MONDAY; d <= Calendar.SATURDAY; d++) {
                    if (!Schedule.isSchoolDay(d)) continue;
                    StringBuilder b = new StringBuilder();
                    for (String l : Schedule.LESSONS[d]) { if (b.length() > 0) b.append(" · "); b.append(Schedule.shortName(l)); }
                    boolean on = d == st.dow;
                    rows[i++] = new Card.Row(Schedule.DAY_SHORT[d], b, null)
                            .roles(on ? Card.ACCENT : Card.DIM, on ? Card.TEXT : Card.DIM, Card.DIM);
                }
                card.rows(rows);
                card.maxRows = size == S ? 5 : 4;
                // 4×1: какой день показываем и его уроки
                card.value = Schedule.DAY_NAMES[st.dow];
                if (size == W) card.sub = Schedule.LESSONS[st.dow].length + " сабақ · " + st.dayStart + "–" + st.dayEnd;
                if (size == L) card.foot(today ? "Бүгін · " + Schedule.DAY_NAMES[st.dow] : st.header);
                break;
            }
            case "bells": {
                card.title = "Қоңыраулар";
                card.meta = Schedule.DAY_SHORT[st.dow];
                Card.Row[] rows = rows(st, size, size == L ? 0 : focus(st), false);
                // звонки: время — главное, предмет — справа и коротко
                for (int i = 0; i < rows.length; i++) {
                    Schedule.Row r = st.rows[(size == L ? 0 : focus(st)) + i];
                    rows[i].text = r.time.replace("–", " – ");
                    rows[i].right = size == S ? null : Schedule.shortName(r.subject);
                }
                card.rows(rows);
                // 4×1 и подпись: ближайший звонок
                if (today && st.cur >= 0) { card.value = st.rows[st.cur].time.substring(6); card.sub = "соңы · " + st.big; }
                else if (today && st.nxt >= 0) { card.value = st.rows[st.nxt].time.substring(0, 5); card.sub = "басы · " + st.rows[st.nxt].subject; }
                else { card.value = st.dayStart; card.sub = st.header + " · бірінші сабақ"; }
                card.valueRole = Card.ACCENT;
                card.maxRows = size == S ? 3 : 4;
                if (size == L) card.foot(lessons(st) + " · " + st.dayStart + "–" + st.dayEnd);
                break;
            }
            case "clock": {
                card.title = st.header;
                card.sub(clockLine(st));
                card.subRole = st.accent ? Card.ACCENT : Card.DIM;
                break;
            }
            case "progress": {
                card.title = "Күн барысы";
                card.meta = Schedule.DAY_SHORT[st.dow];
                int total = st.rows.length;
                if (today) {
                    card.value(st.done + "/" + total, "сабақ");
                    card.progress(st.dayProgress / 1000.0);
                    card.sub(st.dayStart + " – " + st.dayEnd + " · " + Math.round(st.dayProgress / 10.0) + "%");
                    card.foot(st.cur >= 0 ? "Қазір: " + st.big : nextLine(st));
                } else {
                    card.value(String.valueOf(total), "сабақ");
                    card.progress(0);
                    card.sub(st.header + " · " + st.dayStart + "–" + st.dayEnd);
                    card.foot(Schedule.isSchoolDay(now.get(Calendar.DAY_OF_WEEK)) ? "Бүгінгі сабақтар аяқталды" : "Бүгін демалыс");
                }
                card.valueRole = Card.TEXT;
                break;
            }
            case "tomorrow": {
                Schedule.State tm = Schedule.nextDay(now);
                card.title = tm.header;
                card.meta = Schedule.CLASS_NAME;
                Card.Row[] rows = rows(tm, size, 0, size == S);
                for (Card.Row r : rows) r.roles(Card.DIM, Card.TEXT, Card.DIM);
                card.rows(rows);
                card.value = tm.rows[0].subject;
                card.sub = tm.dayStart + " · " + lessons(tm);
                card.maxRows = size == S ? 3 : 4;
                if (size == L) card.foot(lessons(tm) + " · " + tm.dayStart + "–" + tm.dayEnd);
                break;
            }
            default: { // mini
                card.title = today ? Schedule.DAY_SHORT[st.dow] + " · " + Schedule.CLASS_NAME : st.header;
                card.value(st.big, null);
                card.valueRole = st.accent ? Card.ACCENT : Card.TEXT;
                status(card, st);
                if (size == L) card.foot(nextLine(st));
                break;
            }
        }
        return card;
    }

    static void act(Context c, Kinds.Kind k, Store s, String act, String arg) {}

    private static final int S = Cards.S, W = Cards.W, L = Cards.L;

    /** Отсчёт (живой) или обычная подпись. */
    private static void status(Card card, Schedule.State st) {
        if (st.countdownFormat != null) card.countdown(st.countdownTarget, st.countdownFormat);
        else card.sub(st.small);
    }

    /** С какого урока начинать список, когда места мало: с текущего или следующего. */
    private static int focus(Schedule.State st) {
        if (st.offset != 0) return 0;
        if (st.cur >= 0) return st.cur;
        return Math.max(0, st.nxt);
    }

    private static Card.Row[] rows(Schedule.State st, int size, int from, boolean startOnly) {
        Card.Row[] out = new Card.Row[st.rows.length - from];
        for (int i = from; i < st.rows.length; i++) {
            Schedule.Row r = st.rows[i];
            Card.Row row = new Card.Row(String.valueOf(r.n), r.subject, startOnly ? r.time.substring(0, 5) : r.time);
            switch (r.state) {
                case Schedule.PAST: row.roles(Card.DIM, Card.DIM, Card.DIM); break;
                case Schedule.NOW: row.roles(Card.ACCENT, Card.ACCENT, Card.ACCENT); break;
                case Schedule.NEXT: row.roles(Card.NEXT, Card.TEXT, Card.NEXT); break;
                default: row.roles(Card.DIM, Card.TEXT, Card.DIM); break;
            }
            out[i - from] = row;
        }
        return out;
    }

    private static String lessons(Schedule.State st) { return st.rows.length + " сабақ"; }

    /** «Келесі: Алгебра · 14:30». */
    private static String nextLine(Schedule.State st) {
        int n = st.offset != 0 ? 1 : st.cur >= 0 ? st.cur + 1 : st.nxt >= 0 ? st.nxt + 1 : -1;
        if (n < 0 || n >= st.rows.length) return st.offset == 0 && st.cur >= 0 ? "Бұл — соңғы сабақ" : null;
        return "Келесі: " + st.rows[n].subject + " · " + st.rows[n].time.substring(0, 5);
    }

    /** Строка под большими часами. */
    private static String clockLine(Schedule.State st) {
        if (st.offset == 0 && st.cur >= 0) return st.big + " · " + st.rows[st.cur].time;
        if (st.offset == 0 && st.nxt >= 0) return "Келесі: " + st.rows[st.nxt].subject + " · " + st.rows[st.nxt].time.substring(0, 5);
        return "Бірінші: " + st.rows[0].subject + " · " + st.dayStart; // день уже в заголовке
    }

    private KSchedule() {}
}
