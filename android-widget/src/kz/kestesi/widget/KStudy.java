package kz.kestesi.widget;

import android.content.Context;

import java.util.ArrayList;
import java.util.Calendar;
import java.util.List;
import java.util.Random;

/** 31–40. Учёба и английский. */
final class KStudy {

    static int day(Store s, Kinds.Kind k) { return Store.epochDay() + s.i(k.p("shift"), 0); }

    static Card build(Context c, Kinds.Kind k, Store s, int size, int wid) {
        Card card = new Card(k);
        Calendar now = Kx.now();
        switch (k.id) {
            case 31: {
                String[] w = Content.pick(Content.WORDS, day(s, k)).split("\\|");
                card.body = w[0]; card.bodySp = 34;
                card.sub = "/" + w[1] + "/ · " + w[2] + "\n" + w[3];
                card.subRole = Card.TEXT;
                card.foot = "«" + w[4] + "»";
                card.meta = Kx.dateShort(now);
                card.btn(new Card.Btn("Ещё слово", "more", ""));
                card.next(Kx.tomorrow());
                break;
            }
            case 32: {
                String[] w = Content.pick(Content.IDIOMS, day(s, k)).split("\\|");
                card.body = w[0]; card.bodySp = 28;
                card.sub = w[1]; card.subRole = Card.TEXT;
                card.foot = "«" + w[2] + "»";
                card.meta = Kx.dateShort(now);
                card.btn(new Card.Btn("Ещё", "more", ""));
                card.next(Kx.tomorrow());
                break;
            }
            case 33: flash(c, k, s, card); break;
            case 34: {
                String name = k.get(s, "name");
                Calendar d = Store.parseDate(k.get(s, "date"));
                if (d == null) { card.value("—", null).sub("Укажите дату экзамена"); break; }
                if (!s.has(k.p("created"))) s.put(k.p("created"), System.currentTimeMillis());
                int days = Store.daysBetween(now, d);
                card.meta = name;
                if (days < 0) { card.value("Позади", null).sub("Экзамен прошёл " + Kx.date(d) + ". Вы молодец!"); }
                else if (days == 0) { card.value("Сегодня", null).sub("Удачи! Вы готовы."); card.valueRole = Card.ACCENT; }
                else {
                    card.value(String.valueOf(days), Store.plural(days, "день", "дня", "дней").replaceFirst("^\\d+ ", ""));
                    card.sub(Kx.cap(Kx.DOW_FULL[d.get(Calendar.DAY_OF_WEEK)]) + ", " + Kx.date(d) + (d.get(Calendar.YEAR) != now.get(Calendar.YEAR) ? " " + d.get(Calendar.YEAR) : ""));
                    Calendar from = Kx.now(); from.setTimeInMillis(s.l(k.p("created"), System.currentTimeMillis()));
                    int total = Math.max(1, Store.daysBetween(from, d));
                    card.progress(1 - days / (double) total);
                    card.foot = days <= 7 ? "Последняя неделя — повторяйте главное" : "≈ " + Store.plural(days / 7, "неделя", "недели", "недель") + " на подготовку";
                }
                card.next(Kx.tomorrow());
                break;
            }
            case 35: {
                String[] v = Content.pick(Content.VERBS, day(s, k)).split("\\|");
                card.body = v[0] + " — " + v[1] + " — " + v[2]; card.bodySp = 26;
                card.sub = v[3]; card.subRole = Card.TEXT;
                card.foot = "Infinitive · Past Simple · Past Participle";
                card.meta = Kx.dateShort(now);
                card.btn(new Card.Btn("Ещё", "more", ""));
                card.next(Kx.tomorrow());
                break;
            }
            case 36: {
                String key = k.p("marks");
                int st = Kx.streak(s, key);
                boolean today = Kx.marked(s, key, Store.today());
                int best = Math.max(s.i(k.p("best"), 0), st);
                s.put(k.p("best"), best);
                card.value(String.valueOf(st), Store.plural(st, "день", "дня", "дней").replaceFirst("^\\d+ ", "") + " подряд");
                card.valueRole = today ? Card.ACCENT : Card.TEXT;
                card.sub(today ? "Сегодня отмечено" : st > 0 ? "Отметьте сегодня, чтобы не прервать серию" : "Начните серию сегодня");
                card.foot = Kx.dots(s, key, 7) + "  ·  рекорд " + best;
                card.btn(today ? new Card.Btn("Отменить", "mark", "") : new Card.Btn("Занимался ✓", "mark", "").on(true));
                card.next(Kx.tomorrow());
                break;
            }
            case 37: lessons(c, k, s, card, now); break;
            case 38: {
                String[] q = Content.pick(Content.EN_QUOTES, day(s, k)).split("\\|");
                card.body = "“" + q[0] + "”";
                card.sub = "— " + q[1] + "\n" + q[2];
                card.btn(new Card.Btn("Ещё", "more", ""));
                card.next(Kx.tomorrow());
                break;
            }
            case 39: {
                card.body = Content.pick(Content.FACTS, day(s, k)); card.bodySp = 19;
                card.meta = Kx.dateShort(now);
                card.btn(new Card.Btn("Ещё факт", "more", ""));
                card.next(Kx.tomorrow());
                break;
            }
            case 40: {
                String wk = weekKey(now);
                int n = s.i(k.p("w." + wk), 0), target = Math.max(1, Kx.inum(k.get(s, "target"), 50));
                card.value(String.valueOf(n), "/ " + target).progress(n / (double) target);
                card.sub(k.get(s, "goal"));
                card.subRole = Card.TEXT;
                int left = 8 - ((now.get(Calendar.DAY_OF_WEEK) + 5) % 7 + 1);
                card.foot = n >= target ? "Цель недели выполнена!" : "осталось " + (target - n) + " · " + Store.days(left + 1) + " до понедельника";
                card.btn(new Card.Btn("+1", "add", "1"), new Card.Btn("+5", "add", "5"), new Card.Btn("−1", "add", "-1"));
                card.next(Kx.tomorrow());
                break;
            }
        }
        return card;
    }

    static String weekKey(Calendar now) {
        Calendar iso = (Calendar) now.clone();
        iso.setFirstDayOfWeek(Calendar.MONDAY); iso.setMinimalDaysInFirstWeek(4);
        return iso.getWeekYear() + "-" + iso.get(Calendar.WEEK_OF_YEAR);
    }

    // ── карточки ────────────────────────────────────────────────
    static List<String[]> deck(Store s, Kinds.Kind k) {
        List<String[]> d = new ArrayList<>();
        for (String line : s.lines(k.p("f.own"), "")) {
            String[] p = line.split("\\s+[—–-]\\s+", 2);
            if (p.length == 2) d.add(new String[]{p[0].trim(), p[1].trim(), ""});
        }
        for (String w : Content.WORDS) { String[] p = w.split("\\|"); d.add(new String[]{p[0], p[3], p[1]}); }
        return d;
    }

    private static void flash(Context c, Kinds.Kind k, Store s, Card card) {
        List<String[]> d = deck(s, k);
        int i = s.i(k.p("i"), 0) % d.size();
        boolean show = s.b(k.p("show"), false);
        String[] w = d.get(i);
        card.body = w[0]; card.bodySp = 32;
        int known = Kx.count(s, k.p("known"));
        card.meta = "выучено " + known + " / " + d.size();
        if (show) {
            card.sub = (w[2].isEmpty() ? "" : "/" + w[2] + "/\n") + w[1];
            card.subRole = Card.ACCENT;
            card.btn(new Card.Btn("Знаю", "know", "").on(true), new Card.Btn("Ещё раз", "again", ""));
        } else {
            card.sub = "Вспомните перевод";
            card.btn(new Card.Btn("Показать", "show", ""));
            card.tapAct = "show";
        }
    }

    // ── расписание ──────────────────────────────────────────────
    private static void lessons(Context c, Kinds.Kind k, Store s, Card card, Calendar now) {
        Schedule.State st = Schedule.compute(now);
        card.title = st.header;
        card.meta = Schedule.CLASS_NAME;
        Card.Row[] rows = new Card.Row[st.rows.length];
        for (int i = 0; i < rows.length; i++) {
            Schedule.Row r = st.rows[i];
            int role = r.state == Schedule.PAST ? Card.DIM : r.state == Schedule.NOW ? Card.ACCENT : r.state == Schedule.NEXT ? Card.NEXT : Card.TEXT;
            rows[i] = new Card.Row(String.valueOf(r.n), r.subject, r.time.substring(0, 5)).roles(role, role, role);
        }
        card.rows(rows);
        if (st.countdownFormat != null) {
            card.sub = st.big;
            card.subRole = Card.TEXT;
            card.countdown(st.countdownTarget, st.countdownFormat);
        } else {
            card.sub = st.big + (st.small != null ? " · " + st.small : "");
            card.subRole = st.accent ? Card.ACCENT : Card.NEXT;
        }
        card.tap = new android.content.Intent(c, MainActivity.class);
        card.next(st.nextUpdate);
        card.exact = true;
    }

    static void act(Context c, Kinds.Kind k, Store s, String act, String arg) {
        switch (act) {
            case "more": s.add(k.p("shift"), 1); break;
            case "show": s.put(k.p("show"), true); break;
            case "know": case "again": {
                List<String[]> d = deck(s, k);
                int i = s.i(k.p("i"), 0) % d.size();
                if ("know".equals(act) && !Kx.marked(s, k.p("known"), String.valueOf(i))) Kx.toggleMark(s, k.p("known"), String.valueOf(i));
                // следующая — случайная невыученная
                Random r = new Random();
                int next = i;
                for (int t = 0; t < 50; t++) { next = r.nextInt(d.size()); if (next != i && !Kx.marked(s, k.p("known"), String.valueOf(next))) break; }
                s.put(k.p("i"), next).put(k.p("show"), false);
                break;
            }
            case "mark": Kx.toggleMark(s, k.p("marks"), Store.today()); break;
            case "add": {
                String key = k.p("w." + weekKey(Kx.now()));
                s.put(key, Math.max(0, s.i(key, 0) + Integer.parseInt(arg)));
                break;
            }
        }
    }

    private KStudy() {}
}
