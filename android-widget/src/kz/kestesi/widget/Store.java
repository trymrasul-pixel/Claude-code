package kz.kestesi.widget;

import android.content.Context;
import android.content.SharedPreferences;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.List;
import java.util.Locale;

/** Хранилище данных виджетов: настройки, счётчики, списки. Общее для всех экземпляров одного вида. */
final class Store {
    private final SharedPreferences p;

    Store(Context c) { p = c.getSharedPreferences("cards", Context.MODE_PRIVATE); }

    String str(String k, String def) { return p.getString(k, def); }
    int i(String k, int def) {
        try { return p.getInt(k, def); } catch (ClassCastException e) { Object o = p.getAll().get(k); return o instanceof Number ? ((Number) o).intValue() : def; }
    }
    long l(String k, long def) {
        try { return p.getLong(k, def); } catch (ClassCastException e) { Object o = p.getAll().get(k); return o instanceof Number ? ((Number) o).longValue() : def; }
    }
    float f(String k, float def) { return p.getFloat(k, def); }
    boolean b(String k, boolean def) { return p.getBoolean(k, def); }
    boolean has(String k) { return p.contains(k); }

    Store put(String k, String v) { p.edit().putString(k, v).apply(); return this; }
    Store put(String k, int v) { p.edit().putInt(k, v).apply(); return this; }
    Store put(String k, long v) { p.edit().putLong(k, v).apply(); return this; }
    Store put(String k, float v) { p.edit().putFloat(k, v).apply(); return this; }
    Store put(String k, boolean v) { p.edit().putBoolean(k, v).apply(); return this; }
    Store remove(String k) { p.edit().remove(k).apply(); return this; }

    int add(String k, int delta) { int v = i(k, 0) + delta; put(k, v); return v; }
    long addL(String k, long delta) { long v = l(k, 0) + delta; put(k, v); return v; }

    /** Список строк, по одной в строке; пустые строки отбрасываются. */
    List<String> lines(String k, String def) {
        List<String> out = new ArrayList<>();
        for (String s : str(k, def).split("\n")) { s = s.trim(); if (!s.isEmpty()) out.add(s); }
        return out;
    }

    // ── даты ────────────────────────────────────────────────────
    static String day(Calendar c) { return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(c.getTime()); }
    static String today() { return day(Calendar.getInstance()); }
    static String month() { return new SimpleDateFormat("yyyy-MM", Locale.US).format(Calendar.getInstance().getTime()); }
    static String dayAgo(int n) { Calendar c = Calendar.getInstance(); c.add(Calendar.DAY_OF_YEAR, -n); return day(c); }

    /** Номер дня с начала эпохи — для «… дня», меняющихся каждый день. */
    static int epochDay() {
        Calendar c = Calendar.getInstance();
        long ms = c.getTimeInMillis() + c.get(Calendar.ZONE_OFFSET) + c.get(Calendar.DST_OFFSET);
        return (int) (ms / 86_400_000L);
    }

    /** Разбор «ДД.ММ» или «ДД.ММ.ГГГГ». Возвращает null, если не получилось. */
    static Calendar parseDate(String s) {
        if (s == null) return null;
        String[] p = s.trim().split("[.\\-/ ]");
        try {
            int d = Integer.parseInt(p[0]), m = Integer.parseInt(p[1]);
            Calendar c = Calendar.getInstance();
            c.set(Calendar.HOUR_OF_DAY, 0); c.set(Calendar.MINUTE, 0); c.set(Calendar.SECOND, 0); c.set(Calendar.MILLISECOND, 0);
            if (p.length > 2 && !p[2].isEmpty()) {
                int y = Integer.parseInt(p[2]);
                if (y < 100) y += 2000;
                c.set(y, m - 1, d);
            } else {
                c.set(Calendar.MONTH, m - 1);
                c.set(Calendar.DAY_OF_MONTH, d);
            }
            return c;
        } catch (Exception e) {
            return null;
        }
    }

    /** Ближайшая (сегодня или позже) дата с таким днём и месяцем. */
    static Calendar nextYearly(String ddmm) {
        Calendar c = parseDate(ddmm);
        if (c == null) return null;
        Calendar today = midnight(Calendar.getInstance());
        c.set(Calendar.YEAR, today.get(Calendar.YEAR));
        if (c.before(today)) c.add(Calendar.YEAR, 1);
        return c;
    }

    static Calendar midnight(Calendar c) {
        Calendar m = (Calendar) c.clone();
        m.set(Calendar.HOUR_OF_DAY, 0); m.set(Calendar.MINUTE, 0); m.set(Calendar.SECOND, 0); m.set(Calendar.MILLISECOND, 0);
        return m;
    }

    static int daysBetween(Calendar from, Calendar to) {
        long a = midnight(from).getTimeInMillis(), b = midnight(to).getTimeInMillis();
        return (int) Math.round((b - a) / 86_400_000.0);
    }

    /** «5 дней», «1 день», «2 дня» — по-русски. */
    static String plural(int n, String one, String few, String many) {
        int a = Math.abs(n) % 100, b = a % 10;
        if (a > 10 && a < 20) return n + " " + many;
        if (b == 1) return n + " " + one;
        if (b >= 2 && b <= 4) return n + " " + few;
        return n + " " + many;
    }

    static String days(int n) { return plural(n, "день", "дня", "дней"); }

    static String hm(long minutes) {
        long h = minutes / 60, m = minutes % 60;
        if (h == 0) return m + " мин";
        return m == 0 ? h + " ч" : h + " ч " + m + " мин";
    }

    static String money(double v) {
        long r = Math.round(v);
        String s = String.valueOf(Math.abs(r));
        StringBuilder b = new StringBuilder();
        for (int i = 0; i < s.length(); i++) {
            if (i > 0 && (s.length() - i) % 3 == 0) b.append(' ');
            b.append(s.charAt(i));
        }
        return (r < 0 ? "−" : "") + b;
    }
}
