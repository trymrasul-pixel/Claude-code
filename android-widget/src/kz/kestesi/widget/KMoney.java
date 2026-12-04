package kz.kestesi.widget;

import android.content.Context;

import org.json.JSONObject;

import java.util.ArrayList;
import java.util.Calendar;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;

/** 51–60. Финансы. */
final class KMoney {

    static final String SPEND = "money.spend", INCOME = "money.income";

    // ── курсы ───────────────────────────────────────────────────
    /** Сколько тенге стоит 1 единица валюты (по данным open.er-api, база USD). NaN — нет данных. */
    static double kzt(Store s, String key, String cur) {
        JSONObject j = Net.json(s, key);
        JSONObject r = j == null ? null : j.optJSONObject("rates");
        if (r == null) return Double.NaN;
        double kzt = r.optDouble("KZT", Double.NaN), x = cur.equals("USD") ? 1 : r.optDouble(cur, Double.NaN);
        return cur.equals("KZT") ? 1 : kzt / x;
    }

    static double rate(Store s, String from, String to) { return kzt(s, "net.rates", from) / kzt(s, "net.rates", to); }

    static String sym(String cur) {
        switch (cur) { case "KZT": return "₸"; case "USD": return "$"; case "EUR": return "€"; case "RUB": return "₽"; case "CNY": return "¥"; case "GBP": return "£"; case "TRY": return "₺"; default: return cur; }
    }

    static String amount(double v, String cur) {
        String n = Math.abs(v) >= 1000 ? Store.money(v) : Kx.dec(v, Math.abs(v) < 10 ? 2 : 1);
        return cur.equals("$") || cur.equals("€") || cur.equals("£") ? cur + n : n + " " + cur;
    }

    // ── журнал сумм: «yyyy-MM-dd|сумма|заметка» ─────────────────
    static final class Entry { String day; double sum; String note; int line; }

    static List<Entry> log(Store s, String key) {
        List<Entry> out = new ArrayList<>();
        List<String> lines = s.lines(key, "");
        for (int i = 0; i < lines.size(); i++) {
            String[] p = lines.get(i).split("\\|", 3);
            if (p.length < 2) continue;
            Entry e = new Entry(); e.day = p[0]; e.sum = Kx.num(p[1], 0); e.note = p.length > 2 ? p[2] : ""; e.line = i;
            out.add(e);
        }
        return out;
    }

    static double sum(Store s, String key, String prefix) {
        double t = 0;
        for (Entry e : log(s, key)) if (e.day.startsWith(prefix)) t += e.sum;
        return t;
    }

    static void addLog(Store s, String key, String text) {
        String t = text.trim();
        if (t.isEmpty()) return;
        String[] p = t.split("\\s+", 2);
        double v = Kx.num(p[0], Double.NaN);
        if (Double.isNaN(v)) { // «обед 1500»
            String[] q = t.split("\\s+");
            v = Kx.num(q[q.length - 1], Double.NaN);
            if (Double.isNaN(v)) return;
            p = new String[]{q[q.length - 1], t.substring(0, t.lastIndexOf(q[q.length - 1])).trim()};
        }
        String note = p.length > 1 ? p[1].replace("|", " ").replace("\n", " ") : "";
        String all = s.str(key, "");
        s.put(key, all + Store.today() + "|" + v + "|" + note + "\n");
    }

    static void undoToday(Store s, String key) {
        List<String> lines = s.lines(key, "");
        for (int i = lines.size() - 1; i >= 0; i--) if (lines.get(i).startsWith(Store.today())) { lines.remove(i); break; }
        s.put(key, KProd.join(lines));
    }

    static String prevMonth() {
        Calendar c = Kx.now(); c.add(Calendar.MONTH, -1);
        return new java.text.SimpleDateFormat("yyyy-MM", java.util.Locale.US).format(c.getTime());
    }

    static Card build(Context c, Kinds.Kind k, Store s, int size, int wid) {
        Card card = new Card(k);
        Calendar now = Kx.now();
        String cur = k.get(s, "cur");
        switch (k.id) {
            case 51: {
                double usd = kzt(s, "net.rates", "USD");
                if (Double.isNaN(usd)) { card.arch = "value"; return KWeather.noData(card, "rates"); }
                String[][] list = {{"USD", "$", "Доллар"}, {"EUR", "€", "Евро"}, {"RUB", "₽", "Рубль"}, {"CNY", "¥", "Юань"}, {"TRY", "₺", "Лира"}};
                List<Card.Row> rows = new ArrayList<>();
                for (String[] x : list) {
                    double v = kzt(s, "net.rates", x[0]), p = kzt(s, "net.rates.prev", x[0]);
                    String ch = "";
                    int role = Card.DIM;
                    if (!Double.isNaN(p) && p > 0) {
                        double d = (v - p) / p * 100;
                        if (Math.abs(d) >= 0.05) { ch = (d > 0 ? "▲" : "▼") + Kx.dec(Math.abs(d), 1) + "%  "; role = d > 0 ? Card.ACCENT : Card.NEXT; }
                    }
                    rows.add(new Card.Row(x[1], x[2], ch + Kx.dec(v, v < 10 ? 2 : 1) + " ₸").roles(Card.ACCENT, Card.TEXT, Card.TEXT));
                    if (!ch.isEmpty()) rows.get(rows.size() - 1).rightRole = role;
                }
                card.rows(rows.toArray(new Card.Row[0]));
                card.meta = KWeather.updated(s, "rates");
                card.tap = Kx.app(c, ConverterActivity.class, k);
                break;
            }
            case 52: {
                String today = Store.today();
                double sum = sum(s, SPEND, today);
                card.value(amount(sum, cur), null);
                List<String> notes = new ArrayList<>();
                for (Entry e : log(s, SPEND)) if (e.day.equals(today)) notes.add(0, (e.note.isEmpty() ? "" : e.note + " ") + Store.money(e.sum));
                card.sub(notes.isEmpty() ? "Сегодня трат нет" : join(notes, " · "));
                double month = sum(s, SPEND, Store.month());
                card.foot = "за месяц " + amount(month, cur);
                card.btn(new Card.Btn("+ Расход", Kx.input(c, k, "add", "Расход", "Сумма и на что: 1500 обед", "", Kx.TEXT)).on(true),
                        notes.isEmpty() ? null : new Card.Btn("↶", "undo", ""));
                if (notes.isEmpty()) card.buttons = new Card.Btn[]{card.buttons[0]};
                card.next(Kx.tomorrow());
                break;
            }
            case 53: {
                double budget = Kx.num(k.get(s, "budget"), 100000), spent = sum(s, SPEND, Store.month());
                double left = budget - spent;
                int daysLeft = now.getActualMaximum(Calendar.DAY_OF_MONTH) - now.get(Calendar.DAY_OF_MONTH) + 1;
                card.value(amount(left, cur), null).progress(spent / budget);
                card.valueRole = left < 0 ? Card.ACCENT : Card.TEXT;
                card.sub(left < 0 ? "Перерасход! Потрачено " + amount(spent, cur) : "осталось · потрачено " + amount(spent, cur) + " из " + amount(budget, cur));
                card.foot = left > 0 ? "≈ " + amount(left / daysLeft, cur) + " в день до конца месяца" : "траты из виджета «Расходы за день»";
                card.btn(new Card.Btn("+ Расход", Kx.input(c, Kinds.byId(52), "add", "Расход", "Сумма и на что: 1500 обед", "", Kx.TEXT)));
                card.next(Kx.tomorrow());
                break;
            }
            case 54: {
                double target = Kx.num(k.get(s, "target"), 350000), saved = s.f(k.p("saved"), 0);
                card.value(amount(saved, cur), null).progress(saved / target);
                card.sub(Math.round(saved / target * 100) + " % · " + k.get(s, "goal"));
                card.subRole = Card.TEXT;
                card.foot = saved >= target ? "Цель достигнута!" : "осталось " + amount(target - saved, cur);
                card.btn(new Card.Btn("+ Отложить", Kx.input(c, k, "add", "Отложить", "Сумма (минус — снять)", "", Kx.TEXT)).on(true));
                break;
            }
            case 55: {
                JSONObject j = Net.json(s, "net.btc");
                JSONObject b = j == null ? null : j.optJSONObject("bitcoin");
                if (b == null) return KWeather.noData(card, "btc");
                double usd = b.optDouble("usd"), ch = b.optDouble("usd_24h_change"), kz = b.optDouble("kzt");
                card.value("$" + Store.money(usd), null);
                card.sub((ch >= 0 ? "▲ " : "▼ ") + Kx.dec(Math.abs(ch), 1) + " % за сутки");
                card.subRole = ch >= 0 ? Card.ACCENT : Card.NEXT;
                JSONObject e = j.optJSONObject("ethereum");
                card.foot = (Double.isNaN(kz) ? "" : "≈ " + Kx.dec(kz / 1e6, 1) + " млн ₸") + (e != null ? " · ETH $" + Store.money(e.optDouble("usd")) : "");
                card.icon = "i_bolt";
                card.tapAct = "refresh";
                break;
            }
            case 56: {
                double m = sum(s, INCOME, Store.month()), prev = sum(s, INCOME, prevMonth());
                card.value(amount(m, cur), null);
                card.sub("в " + monthIn(now));
                List<Entry> e = log(s, INCOME);
                if (!e.isEmpty()) {
                    Entry last = e.get(e.size() - 1);
                    card.sub = "в " + monthIn(now) + " · последний: " + (last.note.isEmpty() ? "" : last.note + " ") + Store.money(last.sum);
                }
                card.foot = "прошлый месяц " + amount(prev, cur) + (prev > 0 ? " (" + Kx.signed((m - prev) / prev * 100, 0) + " %)" : "");
                card.btn(new Card.Btn("+ Доход", Kx.input(c, k, "add", "Доход", "Сумма и от кого: 50000 логотип", "", Kx.TEXT)).on(true));
                card.next(Kx.tomorrow());
                break;
            }
            case 57: bills(c, k, s, card, now); break;
            case 58: {
                String from = k.get(s, "from"), to = k.get(s, "to");
                double amt = Kx.num(k.get(s, "amount"), 100), r = rate(s, from, to);
                if (Double.isNaN(r)) return KWeather.noData(card, "rates");
                double res = amt * r;
                card.value(Store.money(res) + (res < 100 ? "," + String.valueOf(Math.round(res * 100) % 100 + 100).substring(1) : ""), sym(to));
                card.sub(Kx.dec(amt, 2) + " " + from + " = " + Kx.dec(res, 2) + " " + to);
                card.subRole = Card.TEXT;
                card.foot = "1 " + from + " = " + Kx.dec(r, r < 1 ? 4 : 2) + " " + to;
                card.tap = Kx.app(c, ConverterActivity.class, k);
                card.btn(new Card.Btn("⇄", "swap", ""), new Card.Btn("Сумма", Kx.input(c, k, "amount", "Сумма", "Сколько " + from, "", Kx.NUMBER)),
                        new Card.Btn("Конвертер", Kx.app(c, ConverterActivity.class, k)));
                break;
            }
            case 59: {
                String csv = s.str("net.stocks", "");
                List<Card.Row> rows = new ArrayList<>();
                for (String line : csv.split("\n")) {
                    String[] p = line.trim().split(",");
                    if (p.length < 7 || p[0].equalsIgnoreCase("Symbol") || p[6].equals("N/D")) continue;
                    double open = Kx.num(p[3], 0), close = Kx.num(p[6], 0);
                    double d = open > 0 ? (close - open) / open * 100 : 0;
                    String sym = p[0].replace(".US", "").replace(".us", "");
                    rows.add(new Card.Row(null, sym, (d >= 0 ? "▲" : "▼") + Kx.dec(Math.abs(d), 1) + "%   $" + Kx.dec(close, 2))
                            .roles(Card.DIM, Card.TEXT, d >= 0 ? Card.ACCENT : Card.NEXT));
                }
                if (rows.isEmpty()) { card.arch = "value"; return KWeather.noData(card, "stocks"); }
                card.rows(rows.toArray(new Card.Row[0]));
                card.meta = KWeather.updated(s, "stocks");
                card.foot = "к открытию дня · данные Stooq с задержкой";
                card.tapAct = "refresh";
                break;
            }
            case 60: {
                String key = k.p("marks");
                int st = Kx.streak(s, key), best = Math.max(s.i(k.p("best"), 0), st);
                s.put(k.p("best"), best);
                boolean today = Kx.marked(s, key, Store.today());
                card.value(String.valueOf(st), Store.plural(st, "день", "дня", "дней").replaceFirst("^\\d+ ", ""));
                card.valueRole = today ? Card.ACCENT : Card.TEXT;
                card.sub(today ? "Сегодня без лишних трат" : "Вечером отметьте, был ли день без лишнего");
                card.foot = Kx.dots(s, key, 7) + " · всего " + Kx.count(s, key) + " · рекорд " + best;
                card.btn(today ? new Card.Btn("Отменить", "mark", "") : new Card.Btn("Без трат ✓", "mark", "").on(true));
                card.next(Kx.tomorrow());
                break;
            }
        }
        return card;
    }

    static String monthIn(Calendar now) {
        String[] m = {"январе", "феврале", "марте", "апреле", "мае", "июне", "июле", "августе", "сентябре", "октябре", "ноябре", "декабре"};
        return m[now.get(Calendar.MONTH)];
    }

    static String join(List<String> l, String sep) {
        StringBuilder b = new StringBuilder();
        for (String x : l) { if (b.length() > 0) b.append(sep); b.append(x); }
        return b.toString();
    }

    private static void bills(Context c, Kinds.Kind k, Store s, Card card, Calendar now) {
        final int today = now.get(Calendar.DAY_OF_MONTH), last = now.getActualMaximum(Calendar.DAY_OF_MONTH);
        List<String> lines = s.lines(k.p("f.list"), k.fields.get(0).def);
        String paidKey = k.p("paid." + Store.month());
        List<Object[]> items = new ArrayList<>();
        for (int i = 0; i < lines.size(); i++) {
            String[] p = lines.get(i).trim().split("\\s+");
            if (p.length < 2) continue;
            int day = Math.min(last, Math.max(1, Kx.inum(p[0], 1)));
            double sum = Kx.num(p[p.length - 1], Double.NaN);
            String name = lines.get(i).trim().substring(p[0].length()).trim();
            if (!Double.isNaN(sum)) name = name.substring(0, name.lastIndexOf(p[p.length - 1])).trim();
            boolean paid = Kx.marked(s, paidKey, String.valueOf(i));
            items.add(new Object[]{day, name, sum, paid, i});
        }
        Collections.sort(items, new Comparator<Object[]>() {
            @Override public int compare(Object[] a, Object[] b) {
                boolean pa = (Boolean) a[3], pb = (Boolean) b[3];
                if (pa != pb) return pa ? 1 : -1;
                return Integer.compare((Integer) a[0], (Integer) b[0]);
            }
        });
        double unpaid = 0;
        List<Card.Row> rows = new ArrayList<>();
        for (Object[] it : items) {
            int day = (Integer) it[0]; boolean paid = (Boolean) it[3]; double sum = (Double) it[2];
            int d = day - today;
            String when = paid ? "оплачено" : d < 0 ? "просрочено" : d == 0 ? "сегодня" : d == 1 ? "завтра" : "через " + d + " дн.";
            if (!paid && !Double.isNaN(sum)) unpaid += sum;
            String right = (Double.isNaN(sum) ? "" : Store.money(sum) + " · ") + when;
            rows.add(new Card.Row(String.valueOf(day), paid ? Kx.strike((String) it[1]) : (String) it[1], right)
                    .roles(paid ? Card.DIM : Card.ACCENT, paid ? Card.DIM : Card.TEXT, paid ? Card.DIM : d <= 1 ? Card.ACCENT : Card.DIM)
                    .tap("paid", String.valueOf(it[4])));
        }
        card.rows(rows.toArray(new Card.Row[0]));
        card.meta = unpaid > 0 ? "к оплате " + Store.money(unpaid) : "всё оплачено";
        card.next(Kx.tomorrow());
    }

    static void act(final Context c, Kinds.Kind k, Store s, String act, String arg) {
        switch (k.id) {
            case 52: case 53:
                if ("in:add".equals(act)) addLog(s, SPEND, arg);
                else if ("undo".equals(act)) undoToday(s, SPEND);
                break;
            case 54:
                if ("in:add".equals(act)) { double v = Kx.num(arg, 0); s.put(k.p("saved"), (float) Math.max(0, s.f(k.p("saved"), 0) + v)); }
                break;
            case 56: case 100: if ("in:add".equals(act)) addLog(s, INCOME, arg); break;
            case 57: if ("paid".equals(act)) Kx.toggleMark(s, k.p("paid." + Store.month()), arg); break;
            case 58:
                if ("swap".equals(act)) { String f = k.get(s, "from"), t = k.get(s, "to"); k.set(s, "from", t); k.set(s, "to", f); }
                else if ("in:amount".equals(act)) { double v = Kx.num(arg, -1); if (v >= 0) k.set(s, "amount", String.valueOf(v)); }
                break;
            case 60: if ("mark".equals(act)) Kx.toggleMark(s, k.p("marks"), Store.today()); break;
        }
        if ("refresh".equals(act)) NetJob.runNow(c);
    }

    private KMoney() {}
}
