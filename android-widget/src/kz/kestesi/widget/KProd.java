package kz.kestesi.widget;

import android.content.Context;
import android.content.Intent;

import java.io.File;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Calendar;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;

/** 21–30. Продуктивность. */
final class KProd {

    static Card build(Context c, Kinds.Kind k, Store s, int size, int wid) {
        Card card = new Card(k);
        switch (k.id) {
            case 21: todo(c, k, s, card); break;
            case 22: top3(c, k, s, card); break;
            case 23: pomodoro(c, k, s, card); break;
            case 24: {
                String note = s.str(k.p("text"), "");
                card.body = note.isEmpty() ? "Нажмите, чтобы написать заметку" : note;
                card.bodyRole = note.isEmpty() ? Card.DIM : Card.TEXT;
                card.bodySp = 18;
                long t = s.l(k.p("time"), 0);
                if (t > 0) card.meta = "изменено " + (Store.daysBetween(Kx.now(), cal(t)) == 0 ? Kx.hhmm(t) : Kx.dateShort(cal(t)));
                card.tap = Kx.input(c, k, "text", "Заметка", "Что запомнить?", note, Kx.MULTI);
                break;
            }
            case 25: voice(c, k, s, card); break;
            case 26: deadlines(c, k, s, card); break;
            case 27: worktime(c, k, s, card, false); break;
            case 28: {
                double goal = Kx.num(k.get(s, "goal"), 4);
                int min = focusToday(s);
                card.value(Kx.dec(min / 60.0, 1), "ч").progress(min / (goal * 60));
                card.sub(min >= goal * 60 ? "Цель дня выполнена" : "до цели " + Store.hm(Math.round(goal * 60 - min)));
                card.subRole = min >= goal * 60 ? Card.ACCENT : Card.DIM;
                int week = 0;
                for (int i = 0; i < 7; i++) week += s.i("focus.min.d." + Store.dayAgo(i), 0);
                card.foot = "за 7 дней " + Store.hm(week) + " · «Pomodoro» добавляет сам";
                card.btn(new Card.Btn("+25 м", "add", "25"), new Card.Btn("+1 ч", "add", "60"), new Card.Btn("−25", "add", "-25"));
                card.next(Kx.tomorrow());
                break;
            }
            case 29: case 30: checklist(c, k, s, card); break;
        }
        return card;
    }

    static Calendar cal(long ms) { Calendar c = Kx.now(); c.setTimeInMillis(ms); return c; }

    // ── 21. Дела ────────────────────────────────────────────────
    private static void todo(Context c, Kinds.Kind k, Store s, Card card) {
        String key = k.p("items");
        if (!Store.today().equals(s.str(k.p("day"), ""))) { // новый день: выполненные убираем
            List<Kx.Item> keep = new ArrayList<>();
            for (Kx.Item i : Kx.items(s, key)) if (!i.done) keep.add(i);
            Kx.saveItems(s, key, keep);
            s.put(k.p("day"), Store.today());
        }
        List<Kx.Item> items = Kx.items(s, key);
        int done = 0;
        List<Card.Row> rows = new ArrayList<>();
        for (int i = 0; i < items.size(); i++) {
            Kx.Item it = items.get(i);
            if (it.done) done++;
            Card.Row r = new Card.Row(it.done ? "●" : "○", it.done ? Kx.strike(it.text) : it.text, null)
                    .roles(it.done ? Card.ACCENT : Card.DIM, it.done ? Card.DIM : Card.TEXT, Card.DIM).tap("toggle", String.valueOf(i));
            rows.add(r);
        }
        if (items.isEmpty()) rows.add(new Card.Row("+", "Добавьте первое дело", null).roles(Card.ACCENT, Card.DIM, Card.DIM)
                .open(Kx.input(c, k, "add", "Новое дело", "Например: купить тетради", "", Kx.TEXT)));
        card.rows(rows.toArray(new Card.Row[0]));
        card.meta = items.isEmpty() ? "" : done + " / " + items.size();
        List<Card.Btn> b = new ArrayList<>();
        b.add(new Card.Btn("+ Дело", Kx.input(c, k, "add", "Новое дело", "Например: купить тетради", "", Kx.TEXT)));
        if (done > 0) b.add(new Card.Btn("Убрать готовые", "clear", ""));
        card.btn(b.toArray(new Card.Btn[0]));
        card.next(Kx.tomorrow());
    }

    // ── 22. Три главные ─────────────────────────────────────────
    private static void top3(Context c, Kinds.Kind k, Store s, Card card) {
        if (!Store.today().equals(s.str(k.p("day"), ""))) {
            s.put(k.p("list"), "").put(k.p("day"), Store.today());
        }
        List<String> t = s.lines(k.p("list"), "");
        boolean[] m = Kx.dailyMarks(s, k.p("m"), 3);
        Intent edit = Kx.input(c, k, "set", "Три главные задачи", "По одной в строке — не больше трёх", s.str(k.p("list"), ""), Kx.MULTI);
        Card.Row[] rows = new Card.Row[3];
        int done = 0;
        for (int i = 0; i < 3; i++) {
            if (i < t.size()) {
                if (m[i]) done++;
                rows[i] = new Card.Row(String.valueOf(i + 1), m[i] ? Kx.strike(t.get(i)) : t.get(i), m[i] ? "готово" : null)
                        .roles(Card.ACCENT, m[i] ? Card.DIM : Card.TEXT, Card.ACCENT).tap("toggle", String.valueOf(i));
            } else {
                rows[i] = new Card.Row(String.valueOf(i + 1), i == 0 && t.isEmpty() ? "Нажмите и напишите три задачи" : "—", null)
                        .roles(Card.DIM, Card.DIM, Card.DIM).open(edit);
            }
        }
        card.rows(rows);
        card.meta = done + " / 3";
        if (done == 3) card.foot = "Все три сделаны — отличный день!";
        card.btn(new Card.Btn("Изменить", edit));
        card.next(Kx.tomorrow());
    }

    // ── 23. Pomodoro ────────────────────────────────────────────
    private static void pomodoro(Context c, Kinds.Kind k, Store s, Card card) {
        int state = s.i(k.p("state"), 0);
        int work = Kx.inum(k.get(s, "work"), 25), rest = Kx.inum(k.get(s, "rest"), 5);
        int today = Kx.dayVal(s, k, "n");
        long end = s.l(k.p("end"), 0);
        if ((state == 1 || state == 2) && end < System.currentTimeMillis() - 5000) { state = 0; s.put(k.p("state"), 0); }
        String dots = "";
        for (int i = 0; i < 4; i++) dots += (i < today % 4 || (today > 0 && today % 4 == 0) ? "●" : "○") + (i < 3 ? " " : "");
        card.foot = "сегодня " + Store.plural(today, "помидор", "помидора", "помидоров") + "  " + dots;
        switch (state) {
            case 1: case 2:
                card.countdown(end, "%s");
                card.sub(state == 1 ? "Работаем · без отвлечений" : "Отдых · встаньте, пройдитесь");
                card.subRole = state == 1 ? Card.ACCENT : Card.NEXT;
                card.meta = state == 1 ? "работа" : "отдых";
                card.btn(new Card.Btn("Пауза", "pause", ""), new Card.Btn("Сброс", "reset", ""));
                card.next(end + 1000); card.exact = true;
                break;
            case 3: {
                long left = s.l(k.p("left"), 0);
                card.value(String.format("%d:%02d", left / 60000, left / 1000 % 60), null);
                card.sub("Пауза");
                card.btn(new Card.Btn("Дальше", "resume", "").on(true), new Card.Btn("Сброс", "reset", ""));
                break;
            }
            default:
                card.value(work + ":00", null);
                card.sub(work + " мин работы · " + rest + " мин отдыха");
                card.btn(new Card.Btn("Старт", "start", "").on(true));
        }
    }

    // ── 25. Голосовые ───────────────────────────────────────────
    static File voiceDir(Context c) { File d = new File(c.getFilesDir(), "voice"); d.mkdirs(); return d; }

    private static void voice(Context c, Kinds.Kind k, Store s, Card card) {
        File[] files = voiceDir(c).listFiles();
        if (files == null) files = new File[0];
        Arrays.sort(files, new Comparator<File>() {
            @Override public int compare(File a, File b) { return Long.compare(b.lastModified(), a.lastModified()); }
        });
        List<Card.Row> rows = new ArrayList<>();
        for (File f : files) {
            if (!f.getName().endsWith(".m4a")) continue;
            Calendar t = cal(f.lastModified());
            long sec = s.l("voice.len." + f.getName(), 0);
            String when = Store.daysBetween(t, Kx.now()) == 0 ? "сегодня " + Kx.hhmm(t) : Kx.dateShort(t) + " " + Kx.hhmm(t);
            rows.add(new Card.Row("▶", when, sec > 0 ? String.format("%d:%02d", sec / 60, sec % 60) : "")
                    .roles(Card.ACCENT, Card.TEXT, Card.DIM)
                    .open(new Intent(c, VoiceNoteActivity.class).putExtra("play", f.getName())));
        }
        int n = rows.size();
        if (rows.isEmpty()) rows.add(new Card.Row("●", "Нажмите «Запись» и говорите", null).roles(Card.ACCENT, Card.DIM, Card.DIM));
        card.rows(rows.toArray(new Card.Row[0]));
        card.meta = n == 0 ? null : String.valueOf(n);
        card.btn(new Card.Btn("● Запись", new Intent(c, VoiceNoteActivity.class).putExtra("record", true)).on(true));
    }

    // ── 26. Дедлайны ────────────────────────────────────────────
    static final class Dl { Calendar d; String name; int line; }

    static List<Dl> deadlinesOf(Store s, Kinds.Kind k) {
        List<Dl> out = new ArrayList<>();
        List<String> lines = s.lines(k.p("f.list"), k.fields.get(0).def);
        Calendar today = Store.midnight(Kx.now());
        for (int i = 0; i < lines.size(); i++) {
            String[] p = lines.get(i).split("\\s+", 2);
            Calendar d = Store.parseDate(p[0]);
            if (d == null) continue;
            if (p[0].split("[.\\-/]").length == 2 && Store.daysBetween(d, today) > 60) d.add(Calendar.YEAR, 1);
            Dl x = new Dl(); x.d = d; x.name = p.length > 1 ? p[1] : "Проект"; x.line = i;
            out.add(x);
        }
        Collections.sort(out, new Comparator<Dl>() {
            @Override public int compare(Dl a, Dl b) { return a.d.compareTo(b.d); }
        });
        return out;
    }

    private static void deadlines(Context c, Kinds.Kind k, Store s, Card card) {
        List<Dl> ds = deadlinesOf(s, k);
        Calendar today = Kx.now();
        List<Card.Row> rows = new ArrayList<>();
        for (Dl d : ds) {
            int n = Store.daysBetween(today, d.d);
            String right = n < 0 ? "просрочен " + (-n) + " дн." : n == 0 ? "сегодня" : n == 1 ? "завтра" : n + " дн.";
            int role = n <= 0 ? Card.ACCENT : n <= 3 ? Card.NEXT : Card.DIM;
            rows.add(new Card.Row(Kx.dateShort(d.d).replace(" ", " "), d.name, right).roles(Card.DIM, Card.TEXT, role).tap("done", String.valueOf(d.line)));
        }
        for (Card.Row r : rows) r.mark = null;
        if (rows.isEmpty()) rows.add(new Card.Row(null, "Дедлайнов нет — добавьте проект", null).roles(Card.DIM, Card.DIM, Card.DIM));
        card.rows(rows.toArray(new Card.Row[0]));
        if (!ds.isEmpty()) {
            int n = Store.daysBetween(today, ds.get(0).d);
            card.meta = n < 0 ? "есть просрочка" : "ближайший через " + Store.days(n);
        }
        card.btn(new Card.Btn("+ Проект", Kx.input(c, k, "add", "Новый дедлайн", "ДД.ММ Название, например 30.12 Логотип", "", Kx.TEXT)));
        card.foot = rows.size() > 1 ? "нажмите на проект, когда сдадите" : null;
        card.next(Kx.tomorrow());
    }

    // ── 27/97. Таймер работы ────────────────────────────────────
    static void worktime(Context c, Kinds.Kind k, Store s, Card card, boolean billable) {
        long start = s.l(k.p("start"), 0);
        long todayMs = s.l(k.p("ms.d." + Store.today()), 0);
        long week = 0;
        for (int i = 0; i < 7; i++) week += s.l(k.p("ms.d." + Store.dayAgo(i)), 0);
        if (start > 0) {
            card.stopwatch(start - todayMs, "%s");
            card.sub("идёт с " + Kx.hhmm(start));
            card.subRole = Card.ACCENT;
            card.btn(new Card.Btn("Стоп", "stop", "").on(true));
            card.meta = "● запись";
        } else {
            card.value(Store.hm(todayMs / 60000).replace(" мин", "м").replace(" ч", "ч"), null);
            card.sub("сегодня");
            card.btn(new Card.Btn("Старт", "start", ""));
        }
        card.foot = "за 7 дней " + Store.hm((week + (start > 0 ? System.currentTimeMillis() - start : 0)) / 60000);
        card.next(Kx.tomorrow());
    }

    static void workAct(Context c, Kinds.Kind k, Store s, String act) {
        long now = System.currentTimeMillis();
        if ("start".equals(act) && s.l(k.p("start"), 0) == 0) s.put(k.p("start"), now);
        else if ("stop".equals(act)) {
            long st = s.l(k.p("start"), 0);
            if (st > 0) {
                long d = now - st;
                s.addL(k.p("ms.d." + Store.today()), d);
                s.addL(k.p("ms.m." + Store.month()), d);
                s.put(k.p("start"), 0L);
            }
        }
    }

    // ── 28. Фокус ───────────────────────────────────────────────
    static int focusToday(Store s) { return s.i("focus.min.d." + Store.today(), 0); }

    static void addFocus(Store s, int min) {
        String key = "focus.min.d." + Store.today();
        s.put(key, Math.max(0, s.i(key, 0) + min));
    }

    // ── 29/30. Чек-листы ────────────────────────────────────────
    private static void checklist(Context c, Kinds.Kind k, Store s, Card card) {
        List<String> items = s.lines(k.p("f.list"), k.fields.get(0).def);
        boolean[] m = Kx.dailyMarks(s, k.p("m"), items.size());
        Card.Row[] rows = new Card.Row[items.size()];
        int done = 0;
        for (int i = 0; i < items.size(); i++) {
            if (m[i]) done++;
            rows[i] = new Card.Row(m[i] ? "●" : "○", m[i] ? Kx.strike(items.get(i)) : items.get(i), null)
                    .roles(m[i] ? Card.ACCENT : Card.DIM, m[i] ? Card.DIM : Card.TEXT, Card.DIM).tap("toggle", String.valueOf(i));
        }
        // невыполненные — наверх, чтобы в маленьком виджете было видно, что осталось
        List<Card.Row> sorted = new ArrayList<>();
        for (int i = 0; i < rows.length; i++) if (!m[i]) sorted.add(rows[i]);
        for (int i = 0; i < rows.length; i++) if (m[i]) sorted.add(rows[i]);
        card.rows(sorted.toArray(new Card.Row[0]));
        card.meta = done + " / " + items.size();
        if (done == items.size() && done > 0) {
            card.sub = k.id == 29 ? "Утро готово — хорошего дня!" : "Всё готово — спокойной ночи";
            card.subRole = Card.ACCENT;
        }
        card.next(Kx.tomorrow());
    }

    // ── действия ────────────────────────────────────────────────
    static void act(Context c, Kinds.Kind k, Store s, String act, String arg) {
        switch (k.id) {
            case 21: {
                String key = k.p("items");
                List<Kx.Item> items = Kx.items(s, key);
                if ("toggle".equals(act)) { int i = Integer.parseInt(arg); if (i < items.size()) items.get(i).done = !items.get(i).done; }
                else if ("clear".equals(act)) { List<Kx.Item> keep = new ArrayList<>(); for (Kx.Item i : items) if (!i.done) keep.add(i); items = keep; }
                else if ("in:add".equals(act)) { for (String line : arg.split("\n")) if (!line.trim().isEmpty()) items.add(new Kx.Item(false, line.trim())); }
                Kx.saveItems(s, key, items);
                break;
            }
            case 22:
                if ("toggle".equals(act)) Kx.toggleDaily(s, k.p("m"), Integer.parseInt(arg), 3);
                else if ("in:set".equals(act)) {
                    List<String> l = new ArrayList<>();
                    for (String x : arg.split("\n")) if (!x.trim().isEmpty() && l.size() < 3) l.add(x.trim());
                    StringBuilder b = new StringBuilder(); for (String x : l) b.append(x).append('\n');
                    s.put(k.p("list"), b.toString()).put(k.p("day"), Store.today());
                }
                break;
            case 23: pomodoroAct(c, k, s, act); break;
            case 24:
                if ("in:text".equals(act)) s.put(k.p("text"), arg.trim()).put(k.p("time"), System.currentTimeMillis());
                break;
            case 26:
                if ("done".equals(act)) {
                    List<String> lines = s.lines(k.p("f.list"), k.fields.get(0).def);
                    int i = Integer.parseInt(arg);
                    if (i < lines.size()) { lines.remove(i); k.set(s, "list", join(lines)); }
                } else if ("in:add".equals(act) && !arg.trim().isEmpty()) {
                    List<String> lines = s.lines(k.p("f.list"), k.fields.get(0).def);
                    lines.add(arg.trim());
                    k.set(s, "list", join(lines));
                }
                break;
            case 27: workAct(c, k, s, act); break;
            case 28: if ("add".equals(act)) addFocus(s, Integer.parseInt(arg)); break;
            case 29: case 30:
                if ("toggle".equals(act)) Kx.toggleDaily(s, k.p("m"), Integer.parseInt(arg), s.lines(k.p("f.list"), k.fields.get(0).def).size());
                break;
        }
    }

    static String join(List<String> l) { StringBuilder b = new StringBuilder(); for (String x : l) b.append(x).append('\n'); return b.toString(); }

    private static void pomodoroAct(Context c, Kinds.Kind k, Store s, String act) {
        long now = System.currentTimeMillis();
        int work = Kx.inum(k.get(s, "work"), 25), rest = Kx.inum(k.get(s, "rest"), 5);
        int state = s.i(k.p("state"), 0);
        switch (act) {
            case "start": {
                long end = now + work * 60_000L;
                s.put(k.p("state"), 1).put(k.p("end"), end);
                Alarms.at(c, k, "end", end);
                break;
            }
            case "pause":
                if (state == 1 || state == 2) {
                    s.put(k.p("left"), Math.max(0, s.l(k.p("end"), now) - now)).put(k.p("paused"), state).put(k.p("state"), 3);
                    Alarms.cancel(c, k, "end");
                }
                break;
            case "resume":
                if (state == 3) {
                    long end = now + s.l(k.p("left"), 0);
                    s.put(k.p("state"), s.i(k.p("paused"), 1)).put(k.p("end"), end);
                    Alarms.at(c, k, "end", end);
                }
                break;
            case "reset":
                s.put(k.p("state"), 0);
                Alarms.cancel(c, k, "end");
                break;
            case "end":
                if (state == 1) {
                    Kx.addDay(s, k, "n", 1);
                    addFocus(s, work);
                    long end = now + rest * 60_000L;
                    s.put(k.p("state"), 2).put(k.p("end"), end);
                    Alarms.at(c, k, "end", end);
                    Alarms.notify(c, 23, "Помидор готов 🍅", "Отдохните " + rest + " минут");
                } else if (state == 2) {
                    s.put(k.p("state"), 0);
                    Alarms.notify(c, 23, "Отдых закончился", "Готовы к следующему помидору?");
                }
                break;
        }
    }

    private KProd() {}
}
