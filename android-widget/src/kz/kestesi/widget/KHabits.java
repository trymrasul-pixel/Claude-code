package kz.kestesi.widget;

import android.content.Context;

import java.util.ArrayList;
import java.util.Calendar;
import java.util.List;

/** 61–70. Привычки и мотивация. */
final class KHabits {

    static Card build(Context c, Kinds.Kind k, Store s, int size, int wid) {
        Card card = new Card(k);
        Calendar now = Kx.now();
        int day = Store.epochDay() + s.i(k.p("shift"), 0);
        switch (k.id) {
            case 61: {
                List<String> hs = s.lines(k.p("f.list"), k.fields.get(0).def);
                List<Card.Row> rows = new ArrayList<>();
                int done = 0;
                for (int i = 0; i < hs.size(); i++) {
                    String key = k.p("h" + i);
                    boolean t = Kx.marked(s, key, Store.today());
                    if (t) done++;
                    StringBuilder dots = new StringBuilder();
                    for (int d = 6; d >= 1; d--) dots.append(Kx.marked(s, key, Store.dayAgo(d)) ? "●" : "·");
                    int st = Kx.streak(s, key);
                    rows.add(new Card.Row(t ? "●" : "○", hs.get(i), (st > 1 ? st + " дн.  " : "") + dots)
                            .roles(t ? Card.ACCENT : Card.DIM, t ? Card.TEXT : Card.TEXT, Card.DIM).tap("toggle", String.valueOf(i)));
                }
                card.rows(rows.toArray(new Card.Row[0]));
                card.meta = done + " / " + hs.size() + " сегодня";
                card.foot = "нажмите на привычку, чтобы отметить · точки — прошлые 6 дней";
                card.next(Kx.tomorrow());
                break;
            }
            case 62: {
                String[] q = Content.pick(Content.QUOTES, day).split("\\|");
                card.body = "«" + q[0] + "»";
                card.sub = "— " + q[1];
                card.btn(new Card.Btn("Ещё", "more", ""));
                card.next(Kx.tomorrow());
                break;
            }
            case 63: {
                int pct = s.i(k.p("pct"), 0);
                double year = KTime.yearFraction(now) * 100;
                card.value(String.valueOf(pct), "%").progress(pct / 100.0);
                card.sub(k.get(s, "goal"));
                card.subRole = Card.TEXT;
                double d = pct - year;
                card.foot = "год прошёл на " + Math.round(year) + " % · " + (Math.abs(d) < 3 ? "идёте в графике" : d > 0 ? "опережаете на " + Math.round(d) + " %" : "отстаёте на " + Math.round(-d) + " %");
                card.footRole = d < -10 ? Card.ACCENT : Card.DIM;
                card.btn(new Card.Btn("+5 %", "pct", "5"), new Card.Btn("−5 %", "pct", "-5"));
                card.next(Kx.tomorrow());
                break;
            }
            case 64: {
                String since = s.str(k.p("since"), "");
                if (since.isEmpty()) {
                    Calendar f = Store.parseDate(k.get(s, "since"));
                    since = f != null ? Store.day(f) : Store.today();
                    s.put(k.p("since"), since);
                }
                Calendar from = Store.parseDate(since.substring(8, 10) + "." + since.substring(5, 7) + "." + since.substring(0, 4));
                int days = Math.max(0, Store.daysBetween(from, now));
                int best = Math.max(s.i(k.p("best"), 0), days);
                s.put(k.p("best"), best);
                card.value(String.valueOf(days), Store.plural(days, "день", "дня", "дней").replaceFirst("^\\d+ ", ""));
                card.valueRole = days >= 7 ? Card.ACCENT : Card.TEXT;
                card.sub(k.get(s, "what") + " · с " + Kx.date(from));
                card.subRole = Card.TEXT;
                int[] miles = {1, 3, 7, 14, 30, 60, 90, 180, 365, 1000};
                int nextM = 0;
                for (int m : miles) if (m > days) { nextM = m; break; }
                card.foot = "рекорд " + Store.days(best) + (nextM > 0 ? " · до отметки " + nextM + ": " + Store.days(nextM - days) : "");
                boolean confirm = System.currentTimeMillis() - s.l(k.p("confirm"), 0) < 15_000;
                card.btn(new Card.Btn(confirm ? "Точно сорвался?" : "Сорвался", "fail", "").on(confirm));
                card.next(Kx.tomorrow());
                break;
            }
            case 65: {
                card.body = Content.pick(Content.AFFIRM, day); card.bodySp = 22;
                card.meta = Kx.dateShort(now);
                card.btn(new Card.Btn("Ещё", "more", ""));
                card.next(Kx.tomorrow());
                break;
            }
            case 66: {
                List<String> files = new ArrayList<>();
                for (int i = 0; i < 4; i++) if (Img.exists(c, "wish_" + i + ".jpg")) files.add("wish_" + i + ".jpg");
                card.value = k.get(s, "caption");
                if (files.isEmpty()) {
                    card.sub("Нажмите и выберите до 4 фото мечты");
                    card.tap = wid > 0 ? Cards.configIntent(c, wid) : null;
                } else {
                    StringBuilder key = new StringBuilder();
                    for (String f : files) key.append(f).append(Img.file(c, f).lastModified());
                    card.image = Draw.collage(c, files.toArray(new String[0]), key.toString());
                    card.sub(now.get(Calendar.YEAR) + " · " + Store.plural(files.size(), "мечта", "мечты", "мечт"));
                }
                break;
            }
            case 67: {
                List<String> today = s.lines(k.p("d." + Store.today()), "");
                List<Card.Row> rows = new ArrayList<>();
                for (String t : today) rows.add(new Card.Row("★", t, null).roles(Card.ACCENT, Card.TEXT, Card.DIM));
                if (rows.isEmpty()) rows.add(new Card.Row("☆", "Что сегодня получилось? Даже мелочь", null).roles(Card.DIM, Card.DIM, Card.DIM)
                        .open(Kx.input(c, k, "add", "Чем я горжусь сегодня", "Например: решил трудную задачу", "", Kx.TEXT)));
                card.rows(rows.toArray(new Card.Row[0]));
                card.meta = Kx.dateShort(now);
                card.foot = "за месяц: " + Store.plural(s.i(k.p("m." + Store.month()), 0), "победа", "победы", "побед");
                card.btn(new Card.Btn("+ Записать", Kx.input(c, k, "add", "Чем я горжусь сегодня", "Например: решил трудную задачу", "", Kx.TEXT)).on(true));
                card.next(Kx.tomorrow());
                break;
            }
            case 68: {
                int n = Kx.dayVal(s, k, "n"), goal = Math.max(1, Kx.inum(k.get(s, "goal"), 20));
                int year = s.i(k.p("y." + now.get(Calendar.YEAR)), 0);
                card.value(String.valueOf(n), "стр.").progress(n / (double) goal);
                card.valueRole = n >= goal ? Card.ACCENT : Card.TEXT;
                card.sub(n >= goal ? "Норма дня прочитана" : "сегодня · цель " + goal);
                card.foot = "за год " + Store.money(year) + " стр. · ≈ " + Store.plural(year / 300, "книга", "книги", "книг");
                card.btn(new Card.Btn("+5", "add", "5"), new Card.Btn("+10", "add", "10"), new Card.Btn("+25", "add", "25"));
                card.next(Kx.tomorrow());
                break;
            }
            case 69: {
                String key = k.p("items");
                if (!s.has(key)) {
                    List<Kx.Item> init = new ArrayList<>();
                    for (String b : s.lines(k.p("f.list"), k.fields.get(1).def)) init.add(new Kx.Item(false, b));
                    Kx.saveItems(s, key, init);
                }
                List<Kx.Item> items = Kx.items(s, key);
                int done = 0;
                List<Card.Row> rows = new ArrayList<>();
                for (int i = 0; i < items.size(); i++) {
                    Kx.Item it = items.get(i);
                    if (it.done) done++;
                    rows.add(new Card.Row(it.done ? "✓" : String.valueOf(i + 1), it.text, it.done ? "прочитана" : null)
                            .roles(it.done ? Card.ACCENT : Card.DIM, it.done ? Card.DIM : Card.TEXT, Card.ACCENT).tap("toggle", String.valueOf(i)));
                }
                card.rows(rows.toArray(new Card.Row[0]));
                int goal = Math.max(1, Kx.inum(k.get(s, "goal"), 12));
                card.meta = done + " из " + goal;
                card.btn(new Card.Btn("+ Книга", Kx.input(c, k, "add", "Новая книга", "Автор — Название", "", Kx.TEXT)));
                break;
            }
            case 70: challenge(c, k, s, card, now); break;
        }
        return card;
    }

    private static void challenge(Context c, Kinds.Kind k, Store s, Card card, Calendar now) {
        if (!s.has(k.p("start"))) s.put(k.p("start"), Store.today());
        String st = s.str(k.p("start"), Store.today());
        Calendar start = Store.parseDate(st.substring(8, 10) + "." + st.substring(5, 7) + "." + st.substring(0, 4));
        int dayN = Store.daysBetween(start, now) + 1;
        String key = k.p("marks");
        int done = 0;
        card.gridHead = null;
        card.gridRows = 5;
        for (int i = 0; i < 42; i++) {
            if (i >= 30) { card.cells[i] = ""; continue; }
            Calendar d = (Calendar) start.clone(); d.add(Calendar.DAY_OF_YEAR, i);
            String ds = Store.day(d);
            boolean m = Kx.marked(s, key, ds);
            if (m) done++;
            card.cells[i] = String.valueOf(i + 1);
            card.cellRole[i] = i + 1 < dayN ? Card.DIM : Card.TEXT;
            card.cellBg[i] = m ? 3 : i + 1 == dayN ? 2 : 0;
            if (i + 1 <= dayN) { card.cellAct[i] = "day"; card.cellArg[i] = ds; }
        }
        card.title = k.get(s, "name");
        boolean finished = dayN > 30;
        card.meta = finished ? done + " / 30" : "день " + Math.max(1, dayN) + " · " + done + " ✓";
        boolean today = Kx.marked(s, key, Store.today());
        if (finished) {
            card.foot = done >= 27 ? "Челлендж пройден!" : "Итог: " + done + " из 30";
            card.btn(new Card.Btn("Начать заново", "restart", ""));
        } else {
            card.btn(today ? new Card.Btn("Отменить сегодня", "day", Store.today()) : new Card.Btn("Сегодня ✓", "day", Store.today()).on(true));
        }
        card.next(Kx.tomorrow());
    }

    static void act(Context c, Kinds.Kind k, Store s, String act, String arg) {
        switch (k.id) {
            case 61: if ("toggle".equals(act)) Kx.toggleMark(s, k.p("h" + arg), Store.today()); break;
            case 62: case 65: if ("more".equals(act)) s.add(k.p("shift"), 1); break;
            case 63: if ("pct".equals(act)) s.put(k.p("pct"), Math.max(0, Math.min(100, s.i(k.p("pct"), 0) + Integer.parseInt(arg)))); break;
            case 64:
                if ("fail".equals(act)) {
                    if (System.currentTimeMillis() - s.l(k.p("confirm"), 0) < 15_000) {
                        s.put(k.p("since"), Store.today()).put(k.p("confirm"), 0L);
                    } else s.put(k.p("confirm"), System.currentTimeMillis());
                }
                break;
            case 67:
                if ("in:add".equals(act) && !arg.trim().isEmpty()) {
                    String key = k.p("d." + Store.today());
                    s.put(key, s.str(key, "") + arg.trim().replace("\n", " ") + "\n");
                    s.add(k.p("m." + Store.month()), 1);
                }
                break;
            case 68:
                if ("add".equals(act)) {
                    int a = Integer.parseInt(arg);
                    Kx.addDay(s, k, "n", a);
                    s.add(k.p("y." + Kx.now().get(Calendar.YEAR)), a);
                }
                break;
            case 69: {
                String key = k.p("items");
                List<Kx.Item> items = Kx.items(s, key);
                if ("toggle".equals(act)) { int i = Integer.parseInt(arg); if (i < items.size()) items.get(i).done = !items.get(i).done; }
                else if ("in:add".equals(act) && !arg.trim().isEmpty()) items.add(new Kx.Item(false, arg.trim()));
                Kx.saveItems(s, key, items);
                break;
            }
            case 70:
                if ("day".equals(act)) Kx.toggleMark(s, k.p("marks"), arg);
                else if ("restart".equals(act)) s.put(k.p("start"), Store.today()).put(k.p("marks"), "");
                break;
        }
    }

    private KHabits() {}
}
