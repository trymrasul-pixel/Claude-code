package kz.kestesi.widget;

import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.provider.Settings;

import java.util.ArrayList;
import java.util.Calendar;
import java.util.List;

/** 41–50. Здоровье и спорт. */
final class KHealth {

    static final String[] STRETCH = {
        "10 приседаний и потянуться вверх", "Круги плечами — 10 раз вперёд и назад", "Наклоны головы влево-вправо",
        "Встать и пройтись 2 минуты", "Потянуть спину: руки в замок вперёд", "20 секунд смотреть вдаль — отдых глазам",
        "Наклоны к носкам — 10 раз", "Планка 30 секунд", "Вращения кистями и стопами", "Выпить стакан воды и размяться",
    };

    static Card build(Context c, Kinds.Kind k, Store s, int size, int wid) {
        Card card = new Card(k);
        Calendar now = Kx.now();
        switch (k.id) {
            case 41: {
                if (!Kx.granted(c, Kinds.STEPS)) return Kx.needPerm(c, k, wid, "доступ к физической активности");
                if (s.b("steps.none", false)) { card.value("—", null).sub("В телефоне нет шагомера"); break; }
                long n = Store.today().equals(s.str("steps.day", "")) ? s.l("steps.today", 0) : 0;
                int goal = Math.max(1, Kx.inum(k.get(s, "goal"), 10000));
                card.value(Store.money(n), null).progress(n / (double) goal);
                card.valueRole = n >= goal ? Card.ACCENT : Card.TEXT;
                card.sub("≈ " + Kx.dec(n * 0.72 / 1000, 1) + " км · " + Math.round(n * 0.04) + " ккал");
                card.foot = n >= goal ? "Цель " + Store.money(goal) + " выполнена!" : "до цели " + Store.money(goal - n);
                long t = s.l("steps.time", 0);
                if (t > 0 && size != Cards.S) card.foot += " · " + Kx.hhmm(t);
                card.tapAct = "refresh";
                card.next(Kx.nextMinutes(15));
                break;
            }
            case 42: {
                int n = Kx.dayVal(s, k, "n"), goal = Math.max(1, Kx.inum(k.get(s, "goal"), 8));
                card.value(String.valueOf(n), "/ " + goal).progress(n / (double) goal);
                card.icon = "i_drop";
                card.sub("≈ " + Kx.dec(n * 0.25, 2) + " л из " + Kx.dec(goal * 0.25, 2) + " л");
                StringBuilder d = new StringBuilder();
                for (int i = 0; i < goal && i < 12; i++) d.append(i < n ? "●" : "○").append(' ');
                card.foot = d.toString().trim();
                card.btn(new Card.Btn("+1 стакан", "add", "1").on(n < goal), new Card.Btn("−1", "add", "-1"));
                card.next(Kx.tomorrow());
                break;
            }
            case 43: sleep(c, k, s, card); break;
            case 44: {
                int bpm = s.i("hr.bpm", 0);
                long t = s.l("hr.time", 0);
                if (bpm == 0) {
                    card.value("—", "уд/мин");
                    card.sub(Build.VERSION.SDK_INT >= 34 ? "Часы → Health Connect → сюда. Или введите вручную" : "Введите пульс вручную");
                } else {
                    card.value(String.valueOf(bpm), "уд/мин");
                    card.icon = "i_heart";
                    card.sub(bpm < 50 ? "Низкий" : bpm <= 90 ? "В норме для покоя" : bpm <= 120 ? "Повышенный" : "Высокий — нагрузка или стресс");
                    card.subRole = bpm > 100 || bpm < 50 ? Card.ACCENT : Card.TEXT;
                    Calendar w = Kx.now(); w.setTimeInMillis(t);
                    card.foot = ("hc".equals(s.str("hr.src", "")) ? "с часов · " : "вручную · ")
                            + (Store.daysBetween(w, now) == 0 ? Kx.hhmm(w) : Kx.dateShort(w) + " " + Kx.hhmm(w));
                }
                card.btn(new Card.Btn("Ввести", Kx.input(c, k, "bpm", "Пульс", "Ударов в минуту", "", Kx.NUMBER)));
                if (Build.VERSION.SDK_INT >= 34 && !Kx.granted(c, Kinds.HEART))
                    card.foot = "Нажмите, чтобы подключить Health Connect";
                card.tapAct = "refresh";
                card.next(Kx.nextMinutes(30));
                break;
            }
            case 45: workout(c, k, s, card); break;
            case 46: {
                int n = Kx.dayVal(s, k, "n"), goal = Math.max(1, Kx.inum(k.get(s, "goal"), 50));
                card.value(String.valueOf(n), "/ " + goal).progress(n / (double) goal);
                card.valueRole = n >= goal ? Card.ACCENT : Card.TEXT;
                card.sub(n >= goal ? "Норма выполнена!" : "осталось " + (goal - n));
                card.foot = "рекорд " + s.i(k.p("best"), 0) + " · всего " + Store.money(s.i(k.p("total"), 0));
                card.btn(new Card.Btn("+5", "add", "5"), new Card.Btn("+10", "add", "10"), new Card.Btn("+1", "add", "1"));
                card.next(Kx.tomorrow());
                break;
            }
            case 47: stretch(c, k, s, card); break;
            case 48: screen(c, k, s, card); break;
            case 49: {
                card.value("4-7-8", null);
                card.icon = "i_breath";
                card.sub("Вдох 4 · задержка 7 · выдох 8. Успокаивает за минуту");
                int n = Kx.dayVal(s, k, "n");
                card.foot = n == 0 ? "сегодня ещё не дышали" : "сегодня " + Store.plural(n, "сессия", "сессии", "сессий");
                Intent go = new Intent(c, BreathActivity.class);
                card.tap = go;
                card.btn(new Card.Btn("Начать", go).on(true));
                card.next(Kx.tomorrow());
                break;
            }
            case 50: {
                String key = k.p("marks");
                KTime.fillMonth(card, now, now, s, key, "day");
                card.title = Kx.cap(Kx.MONTHS[now.get(Calendar.MONTH)]);
                int month = 0;
                for (int d = 1; d <= now.get(Calendar.DAY_OF_MONTH); d++) {
                    Calendar x = (Calendar) now.clone(); x.set(Calendar.DAY_OF_MONTH, d);
                    if (Kx.marked(s, key, Store.day(x))) month++;
                }
                card.meta = Store.plural(month, "тренировка", "тренировки", "тренировок");
                boolean today = Kx.marked(s, key, Store.today());
                card.btn(today ? new Card.Btn("Отменить сегодня", "day", Store.today()) : new Card.Btn("Тренировка сегодня ✓", "day", Store.today()).on(true));
                card.next(Kx.tomorrow());
                break;
            }
        }
        return card;
    }

    private static void sleep(Context c, Kinds.Kind k, Store s, Card card) {
        long bed = s.l(k.p("bed"), 0);
        double goal = Kx.num(k.get(s, "goal"), 8);
        long last = s.l(k.p("last"), 0);
        if (bed > 0) {
            card.stopwatch(bed, "%s");
            card.sub("Сплю с " + Kx.hhmm(bed) + " · спокойной ночи");
            card.btn(new Card.Btn("Встал", "wake", "").on(true));
        } else {
            card.value(last > 0 ? Kx.dec(last / 3_600_000.0, 1) : "—", "ч");
            if (last > 0) {
                card.progress(last / (goal * 3_600_000));
                card.sub(Kx.hhmm(s.l(k.p("lastBed"), 0)) + " → " + Kx.hhmm(s.l(k.p("lastWake"), 0))
                        + (last < goal * 3_600_000 * 0.85 ? " · маловато" : " · хорошо"));
            } else card.sub("Вечером нажмите «Сплю», утром — «Встал»");
            card.btn(new Card.Btn("Сплю", "bed", ""), new Card.Btn("Ввести", Kx.input(c, k, "manual", "Сколько спали?", "Часов, например 7,5", "", Kx.NUMBER)));
        }
        long sum = 0; int n = 0;
        for (int i = 0; i < 7; i++) { long v = s.l(k.p("ms.d." + Store.dayAgo(i)), 0); if (v > 0) { sum += v; n++; } }
        if (n > 0) card.foot = "в среднем за неделю " + Store.hm(sum / n / 60000);
    }

    private static void workout(Context c, Kinds.Kind k, Store s, Card card) {
        int work = Kx.inum(k.get(s, "work"), 40), rest = Kx.inum(k.get(s, "rest"), 20), rounds = Kx.inum(k.get(s, "rounds"), 8);
        int phase = s.i(k.p("phase"), 0), round = s.i(k.p("round"), 1);
        long end = s.l(k.p("end"), 0);
        if (phase != 0 && end < System.currentTimeMillis() - 10_000) { phase = 0; s.put(k.p("phase"), 0); }
        if (phase == 0) {
            card.value(work + "/" + rest, "× " + rounds);
            card.sub("работа / отдых, секунд");
            int done = Kx.dayVal(s, k, "n");
            card.foot = done > 0 ? "сегодня тренировок: " + done : "≈ " + Store.hm(Math.round((work + rest) * rounds / 60.0)) + " на тренировку";
            card.btn(new Card.Btn("Старт", "start", "").on(true));
        } else {
            card.countdown(end, "%s");
            card.valueRole = phase == 1 ? Card.ACCENT : Card.NEXT;
            card.sub((phase == 1 ? "РАБОТА" : "ОТДЫХ") + " · раунд " + round + " из " + rounds);
            card.subRole = phase == 1 ? Card.ACCENT : Card.NEXT;
            card.progress((round - 1 + (phase == 2 ? 0.66 : 0)) / rounds);
            card.btn(new Card.Btn("Стоп", "stop", ""));
            card.next(end + 500); card.exact = true;
        }
    }

    private static long nextStretch(Context c, Kinds.Kind k, Store s) {
        int every = Math.max(15, Kx.inum(k.get(s, "every"), 60)), from = Kx.inum(k.get(s, "from"), 9), to = Kx.inum(k.get(s, "to"), 21);
        Calendar t = Kx.now();
        long now = t.getTimeInMillis();
        Calendar d = Store.midnight(t);
        for (int day = 0; day < 2; day++) {
            for (int m = from * 60; m <= to * 60; m += every) {
                long at = d.getTimeInMillis() + m * 60_000L;
                if (at > now + 30_000) return at;
            }
            d.add(Calendar.DAY_OF_YEAR, 1);
        }
        return now + every * 60_000L;
    }

    private static void stretch(Context c, Kinds.Kind k, Store s, Card card) {
        boolean on = s.b(k.p("on"), false);
        int n = Kx.dayVal(s, k, "n");
        card.foot = "разминок сегодня: " + n;
        if (!on) {
            card.value("Выкл", null).sub("Включите — и я буду напоминать вставать");
            card.btn(new Card.Btn("Включить", "on", "").on(true));
            return;
        }
        long at = s.l(k.p("at"), 0);
        if (at < System.currentTimeMillis()) { at = nextStretch(c, k, s); s.put(k.p("at"), at); Alarms.at(c, k, "remind", at); }
        Calendar a = Kx.now(); a.setTimeInMillis(at);
        card.value(Kx.hhmm(a), Store.daysBetween(Kx.now(), a) == 0 ? "следующая" : "завтра");
        card.countdown(at, "через %s");
        card.sub(Content.pick(STRETCH, (int) (at / 3_600_000L)));
        card.subRole = Card.TEXT;
        card.btn(new Card.Btn("Размялся ✓", "done", "").on(true), new Card.Btn("Выкл", "off", ""));
        card.next(at + 1000);
    }

    private static void screen(Context c, Kinds.Kind k, Store s, Card card) {
        if (!Sensors.usageGranted(c)) {
            card.arch = "value";
            card.value("Доступ", null).sub("Нажмите и включите «Доступ к истории использования» для «Сабақ»");
            card.subRole = Card.ACCENT;
            card.tap = new Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS);
            return;
        }
        long total = s.l("screen.total", 0);
        long t = s.l("screen.time", 0);
        boolean fresh = Store.day(KProd.cal(t)).equals(Store.today());
        if (!fresh) total = 0;
        card.sub = "Сегодня " + Store.hm(total / 60000);
        card.subRole = Card.TEXT;
        List<Card.Row> rows = new ArrayList<>();
        if (fresh) for (String line : s.lines("screen.top", "")) {
            String[] p = line.split("\\|");
            if (p.length < 2) continue;
            long ms = Long.parseLong(p[1]);
            rows.add(new Card.Row(null, p[0], Store.hm(ms / 60000)).roles(Card.DIM, Card.TEXT, ms > 3_600_000L ? Card.ACCENT : Card.DIM));
        }
        if (rows.isEmpty()) rows.add(new Card.Row(null, "Считаем… обновится через минуту", null).roles(Card.DIM, Card.DIM, Card.DIM));
        card.rows(rows.toArray(new Card.Row[0]));
        card.meta = t > 0 ? Kx.hhmm(t) : "";
        card.tapAct = "refresh";
        card.next(Kx.nextMinutes(15));
    }

    static void act(final Context c, final Kinds.Kind k, Store s, String act, String arg) {
        long now = System.currentTimeMillis();
        switch (k.id) {
            case 41: if ("refresh".equals(act)) Sensors.background(c, new Runnable() { @Override public void run() { Sensors.steps(c); } }); break;
            case 42: if ("add".equals(act)) Kx.addDay(s, k, "n", Integer.parseInt(arg)); break;
            case 43:
                if ("bed".equals(act)) s.put(k.p("bed"), now);
                else if ("wake".equals(act)) {
                    long bed = s.l(k.p("bed"), 0);
                    if (bed > 0 && now - bed > 10 * 60_000L) {
                        long d = now - bed;
                        s.put(k.p("last"), d).put(k.p("lastBed"), bed).put(k.p("lastWake"), now).put(k.p("ms.d." + Store.today()), d);
                    }
                    s.put(k.p("bed"), 0L);
                } else if ("in:manual".equals(act)) {
                    double h = Kx.num(arg, 0);
                    if (h > 0 && h < 24) {
                        long d = (long) (h * 3_600_000);
                        s.put(k.p("last"), d).put(k.p("lastWake"), now).put(k.p("lastBed"), now - d).put(k.p("ms.d." + Store.today()), d);
                    }
                }
                break;
            case 44:
                if ("in:bpm".equals(act)) {
                    int v = Kx.inum(arg, 0);
                    if (v > 20 && v < 250) s.put("hr.bpm", v).put("hr.time", now).put("hr.src", "manual");
                } else if ("refresh".equals(act)) Sensors.background(c, new Runnable() { @Override public void run() { Sensors.heart(c); } });
                break;
            case 45: workoutAct(c, k, s, act); break;
            case 46:
                if ("add".equals(act)) {
                    int add = Integer.parseInt(arg);
                    int v = Kx.addDay(s, k, "n", add);
                    s.add(k.p("total"), add);
                    if (v > s.i(k.p("best"), 0)) s.put(k.p("best"), v);
                }
                break;
            case 47:
                if ("on".equals(act)) { s.put(k.p("on"), true).put(k.p("at"), 0L); }
                else if ("off".equals(act)) { s.put(k.p("on"), false); Alarms.cancel(c, k, "remind"); }
                else if ("done".equals(act)) Kx.addDay(s, k, "n", 1);
                else if ("remind".equals(act) && s.b(k.p("on"), false)) {
                    Alarms.notify(c, 47, "Пора размяться", Content.pick(STRETCH, (int) (now / 3_600_000L)));
                    long at = nextStretch(c, k, s);
                    s.put(k.p("at"), at);
                    Alarms.at(c, k, "remind", at);
                }
                break;
            case 48: if ("refresh".equals(act)) Sensors.background(c, new Runnable() { @Override public void run() { Sensors.usage(c); } }); break;
            case 50: if ("day".equals(act)) Kx.toggleMark(s, k.p("marks"), arg); break;
        }
    }

    private static void workoutAct(Context c, Kinds.Kind k, Store s, String act) {
        long now = System.currentTimeMillis();
        int work = Kx.inum(k.get(s, "work"), 40), rest = Kx.inum(k.get(s, "rest"), 20), rounds = Kx.inum(k.get(s, "rounds"), 8);
        int phase = s.i(k.p("phase"), 0), round = s.i(k.p("round"), 1);
        if ("start".equals(act)) {
            s.put(k.p("phase"), 1).put(k.p("round"), 1).put(k.p("end"), now + work * 1000L);
            Alarms.at(c, k, "tick", now + work * 1000L);
            Alarms.buzz(c, 200);
        } else if ("stop".equals(act)) {
            s.put(k.p("phase"), 0);
            Alarms.cancel(c, k, "tick");
        } else if ("tick".equals(act) && phase != 0) {
            if (phase == 1) {
                if (round >= rounds) {
                    s.put(k.p("phase"), 0);
                    Kx.addDay(s, k, "n", 1);
                    Alarms.notify(c, 45, "Тренировка завершена", rounds + " раундов — отлично!");
                    return;
                }
                s.put(k.p("phase"), 2).put(k.p("end"), now + rest * 1000L);
                Alarms.at(c, k, "tick", now + rest * 1000L);
                Alarms.buzz(c, 500);
            } else {
                s.put(k.p("phase"), 1).put(k.p("round"), round + 1).put(k.p("end"), now + work * 1000L);
                Alarms.at(c, k, "tick", now + work * 1000L);
                Alarms.buzz(c, 200);
            }
        }
    }

    private KHealth() {}
}
