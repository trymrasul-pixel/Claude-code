package kz.kestesi.widget;

import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.text.InputType;
import android.text.SpannableString;
import android.text.Spanned;
import android.text.style.StrikethroughSpan;

import java.util.ArrayList;
import java.util.Calendar;
import java.util.List;
import java.util.Locale;

/** Общие помощники для видов. */
final class Kx {
    static final String[] MONTHS = {"январь", "февраль", "март", "апрель", "май", "июнь", "июль", "август", "сентябрь", "октябрь", "ноябрь", "декабрь"};
    static final String[] MONTHS_GEN = {"января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"};
    static final String[] MONTHS_SHORT = {"янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"};
    /** Индекс — Calendar.DAY_OF_WEEK. */
    static final String[] DOW = {"", "вс", "пн", "вт", "ср", "чт", "пт", "сб"};
    static final String[] DOW_FULL = {"", "воскресенье", "понедельник", "вторник", "среда", "четверг", "пятница", "суббота"};

    static final int TEXT = InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_SENTENCES;
    static final int MULTI = TEXT | InputType.TYPE_TEXT_FLAG_MULTI_LINE;
    static final int NUMBER = InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_FLAG_DECIMAL;

    static Calendar now() { return Calendar.getInstance(); }

    static String cap(String s) { return s == null || s.isEmpty() ? s : s.substring(0, 1).toUpperCase() + s.substring(1); }

    static String date(Calendar c) { return c.get(Calendar.DAY_OF_MONTH) + " " + MONTHS_GEN[c.get(Calendar.MONTH)]; }

    static String dateShort(Calendar c) { return c.get(Calendar.DAY_OF_MONTH) + " " + MONTHS_SHORT[c.get(Calendar.MONTH)]; }

    static String hhmm(Calendar c) { return String.format(Locale.US, "%02d:%02d", c.get(Calendar.HOUR_OF_DAY), c.get(Calendar.MINUTE)); }

    static String hhmm(long ms) { Calendar c = now(); c.setTimeInMillis(ms); return hhmm(c); }

    /** 12,5 — с запятой, без лишних нулей. */
    static String dec(double v, int digits) {
        String s = String.format(Locale.US, "%." + digits + "f", v);
        if (s.contains(".")) { s = s.replaceAll("0+$", ""); if (s.endsWith(".")) s = s.substring(0, s.length() - 1); }
        return s.replace('.', ',').replace("-", "−");
    }

    static String signed(double v, int digits) { return (v > 0 ? "+" : "") + dec(v, digits); }

    static long tomorrow() { return Store.midnight(now()).getTimeInMillis() + 86_400_000L + 1_000; }

    static long nextMinutes(int m) {
        long step = m * 60_000L;
        return (System.currentTimeMillis() / step + 1) * step + 500;
    }

    static double num(String s, double def) {
        try { return Double.parseDouble(s.trim().replace(" ", "").replace(" ", "").replace(',', '.')); } catch (Exception e) { return def; }
    }

    static int inum(String s, int def) { return (int) Math.round(num(s, def)); }

    // ── экраны ──────────────────────────────────────────────────
    static Intent input(Context c, Kinds.Kind k, String act, String title, String hint, String prefill, int type) {
        return new Intent(c, InputActivity.class)
                .setData(Uri.parse("kestesi://in/" + k.id + "/" + act))
                .putExtra(Cards.EXTRA_KIND, k.id).putExtra(Cards.EXTRA_ACT, act)
                .putExtra("title", title).putExtra("hint", hint).putExtra("text", prefill).putExtra("type", type);
    }

    static Intent view(String url) { return new Intent(Intent.ACTION_VIEW, Uri.parse(url)); }

    static Intent app(Context c, Class<?> cls, Kinds.Kind k) {
        return new Intent(c, cls).putExtra(Cards.EXTRA_KIND, k.id);
    }

    static boolean granted(Context c, String perm) {
        return c.checkSelfPermission(perm) == PackageManager.PERMISSION_GRANTED;
    }

    /** Карточка «нужно разрешение»: нажатие откроет настройку виджета, там спросим. */
    static Card needPerm(Context c, Kinds.Kind k, int wid, String what) {
        Card card = new Card(k);
        card.arch = "value";
        card.value("Доступ", null).sub("Нажмите и разрешите: " + what);
        card.subRole = Card.ACCENT;
        card.tap = wid > 0 ? Cards.configIntent(c, wid) : new Intent(c, MainActivity.class);
        return card;
    }

    // ── списки с отметками: строки «0|текст» / «1|текст» ────────
    static final class Item {
        boolean done; String text;
        Item(boolean d, String t) { done = d; text = t; }
    }

    static List<Item> items(Store s, String key) {
        List<Item> out = new ArrayList<>();
        for (String line : s.lines(key, "")) {
            if (line.length() > 2 && line.charAt(1) == '|') out.add(new Item(line.charAt(0) == '1', line.substring(2)));
            else out.add(new Item(false, line));
        }
        return out;
    }

    static void saveItems(Store s, String key, List<Item> items) {
        StringBuilder b = new StringBuilder();
        for (Item i : items) b.append(i.done ? "1|" : "0|").append(i.text.replace("\n", " ")).append('\n');
        s.put(key, b.toString());
    }

    static CharSequence strike(String s) {
        SpannableString sp = new SpannableString(s);
        sp.setSpan(new StrikethroughSpan(), 0, s.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
        return sp;
    }

    /** Чек-лист, который каждый день начинается заново (отметки за сегодня хранятся отдельно). */
    static boolean[] dailyMarks(Store s, String key, int n) {
        String day = s.str(key + ".day", "");
        boolean[] m = new boolean[n];
        if (!day.equals(Store.today())) return m;
        String bits = s.str(key + ".bits", "");
        for (int i = 0; i < n && i < bits.length(); i++) m[i] = bits.charAt(i) == '1';
        return m;
    }

    static void toggleDaily(Store s, String key, int i, int n) {
        boolean[] m = dailyMarks(s, key, Math.max(n, i + 1));
        m[i] = !m[i];
        StringBuilder b = new StringBuilder();
        for (boolean x : m) b.append(x ? '1' : '0');
        s.put(key + ".day", Store.today()).put(key + ".bits", b.toString());
    }

    /** Множество отмеченных дат (yyyy-MM-dd через запятую). */
    static boolean marked(Store s, String key, String day) { return ("," + s.str(key, "") + ",").contains("," + day + ","); }

    static void toggleMark(Store s, String key, String day) {
        String all = s.str(key, "");
        if (marked(s, key, day)) {
            String v = ("," + all + ",").replace("," + day + ",", ",");
            s.put(key, v.replaceAll("^,+|,+$", ""));
        } else s.put(key, all.isEmpty() ? day : all + "," + day);
    }

    /** Серия подряд идущих отмеченных дней, заканчивая сегодня (или вчера, если сегодня ещё нет). */
    static int streak(Store s, String key) {
        int n = 0, start = marked(s, key, Store.today()) ? 0 : 1;
        for (int i = start; i < 3660; i++) { if (marked(s, key, Store.dayAgo(i))) n++; else break; }
        return n;
    }

    static int count(Store s, String key) { String v = s.str(key, ""); return v.isEmpty() ? 0 : v.split(",").length; }

    static String dots(Store s, String key, int days) {
        StringBuilder b = new StringBuilder();
        for (int i = days - 1; i >= 0; i--) b.append(marked(s, key, Store.dayAgo(i)) ? "●" : "○").append(i > 0 ? " " : "");
        return b.toString();
    }

    /** Значение по дням: ключ + ".d." + yyyy-MM-dd. */
    static int dayVal(Store s, Kinds.Kind k, String what) { return s.i(k.p(what + ".d." + Store.today()), 0); }

    static int addDay(Store s, Kinds.Kind k, String what, int delta) {
        int v = Math.max(0, dayVal(s, k, what) + delta);
        s.put(k.p(what + ".d." + Store.today()), v);
        return v;
    }

    private Kx() {}
}
