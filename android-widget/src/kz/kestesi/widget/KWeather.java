package kz.kestesi.widget;

import android.content.Context;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.Calendar;

/** 11–20. Погода и природа (Open-Meteo; солнце и луна считаются локально). */
final class KWeather {

    static String[] code(int c, boolean day) {
        if (c == 0) return new String[]{"Ясно", day ? "w_sun" : "w_moon"};
        if (c == 1) return new String[]{"Почти ясно", day ? "w_sun" : "w_moon"};
        if (c == 2) return new String[]{"Переменная облачность", "w_partly"};
        if (c == 3) return new String[]{"Пасмурно", "w_cloud"};
        if (c == 45 || c == 48) return new String[]{"Туман", "w_fog"};
        if (c >= 51 && c <= 57) return new String[]{"Морось", "w_rain"};
        if (c >= 61 && c <= 67) return new String[]{c >= 66 ? "Ледяной дождь" : "Дождь", "w_rain"};
        if (c >= 71 && c <= 77) return new String[]{"Снег", "w_snow"};
        if (c >= 80 && c <= 82) return new String[]{"Ливень", "w_rain"};
        if (c == 85 || c == 86) return new String[]{"Снегопад", "w_snow"};
        if (c >= 95) return new String[]{"Гроза", "w_storm"};
        return new String[]{"—", "w_cloud"};
    }

    static String temp(double t) { return (Math.round(t) > 0 ? "+" : "") + Kx.dec(Math.round(t), 0) + "°"; }

    static final String[] DIR = {"северный", "северо-восточный", "восточный", "юго-восточный", "южный", "юго-западный", "западный", "северо-западный"};
    static final String[] DIR_SHORT = {"С", "СВ", "В", "ЮВ", "Ю", "ЮЗ", "З", "СЗ"};

    static int dirIdx(double deg) { return (int) Math.round(((deg % 360) + 360) % 360 / 45.0) % 8; }

    static String beaufort(double v) {
        double[] lim = {0.3, 1.6, 3.4, 5.5, 8, 10.8, 13.9, 17.2, 20.8, 24.5, 28.5, 32.7};
        String[] n = {"Штиль", "Тихий ветер", "Лёгкий ветер", "Слабый ветер", "Умеренный ветер", "Свежий ветер", "Сильный ветер",
                "Крепкий ветер", "Очень крепкий ветер", "Шторм", "Сильный шторм", "Жестокий шторм", "Ураган"};
        for (int i = 0; i < lim.length; i++) if (v < lim[i]) return n[i];
        return n[12];
    }

    /** Индекс часа «сейчас» в массиве hourly.time (локальное время города). */
    static int nowIdx(JSONArray times, JSONObject current) {
        String cur = current != null ? current.optString("time", "") : "";
        String hour = cur.length() >= 13 ? cur.substring(0, 13) : "";
        for (int i = 0; i < times.length(); i++) if (times.optString(i).startsWith(hour)) return i;
        return 0;
    }

    static String updated(Store s, String n) {
        long t = s.l("net.ok." + n, 0);
        return t == 0 ? "" : "обновлено " + Kx.hhmm(t);
    }

    static Card noData(Card card, String n) {
        card.value("—", null).sub("Нет данных. Нужен интернет — нажмите, чтобы обновить");
        card.tapAct = "refresh";
        return card;
    }

    static Card build(Context c, Kinds.Kind k, Store s, int size, int wid) {
        Card card = new Card(k);
        card.meta = Net.cityName(s);
        Backgrounds.Bg pal = wid > 0 ? Cards.bgOf(c, wid, k) : Backgrounds.byKey(k.defBg);
        JSONObject w = Net.json(s, "net.weather");
        JSONObject cur = w == null ? null : w.optJSONObject("current");
        card.next(Kx.nextMinutes(30));
        switch (k.id) {
            case 11: {
                if (cur == null) return noData(card, "weather");
                boolean day = cur.optInt("is_day", 1) == 1;
                String[] cd = code(cur.optInt("weather_code"), day);
                card.value(temp(cur.optDouble("temperature_2m")), null);
                card.icon = cd[1];
                card.sub(cd[0] + " · ощущается " + temp(cur.optDouble("apparent_temperature")));
                card.subRole = Card.TEXT;
                JSONObject d = w.optJSONObject("daily");
                String mm = "";
                if (d != null) mm = "днём " + temp(d.optJSONArray("temperature_2m_max").optDouble(0)) + ", ночью "
                        + temp(d.optJSONArray("temperature_2m_min").optDouble(0)) + " · ";
                card.foot = mm + "ветер " + Math.round(cur.optDouble("wind_speed_10m")) + " м/с · влажность "
                        + cur.optInt("relative_humidity_2m") + " %";
                card.tapAct = "refresh";
                break;
            }
            case 12: {
                JSONObject d = w == null ? null : w.optJSONObject("daily");
                if (d == null) { card.arch = "value"; return noData(card, "weather"); }
                JSONArray t = d.optJSONArray("time");
                Card.Row[] rows = new Card.Row[Math.min(7, t.length())];
                for (int i = 0; i < rows.length; i++) {
                    Calendar day = Store.parseDate(t.optString(i).substring(8, 10) + "." + t.optString(i).substring(5, 7) + "." + t.optString(i).substring(0, 4));
                    String name = i == 0 ? "Сегодня" : i == 1 ? "Завтра" : Kx.cap(Kx.DOW_FULL[day.get(Calendar.DAY_OF_WEEK)]);
                    String[] cd = code(d.optJSONArray("weather_code").optInt(i), true);
                    int pr = d.optJSONArray("precipitation_probability_max").optInt(i);
                    rows[i] = new Card.Row(null, name, temp(d.optJSONArray("temperature_2m_max").optDouble(i)) + "  "
                            + temp(d.optJSONArray("temperature_2m_min").optDouble(i))).icon(cd[1]);
                    rows[i].rightRole = Card.TEXT;
                    if (pr >= 40) rows[i].text = name + "  · " + pr + " %";
                }
                card.rows(rows);
                card.foot = updated(s, "weather");
                card.tapAct = "refresh";
                break;
            }
            case 13: {
                if (cur == null) return noData(card, "weather");
                double v = cur.optDouble("wind_speed_10m"), g = cur.optDouble("wind_gusts_10m");
                int deg = cur.optInt("wind_direction_10m");
                card.value(Kx.dec(v, v < 10 ? 1 : 0), "м/с");
                if (size == Cards.S) card.valueSp = 36;
                card.sub(beaufort(v));
                card.subRole = Card.TEXT;
                card.foot = Kx.cap(DIR[dirIdx(deg)]) + " · порывы до " + Math.round(g) + " м/с";
                card.art = Draw.compass(c, deg, pal.text, pal.accent);
                card.tapAct = "refresh";
                break;
            }
            case 14: sun(c, k, s, card); break;
            case 15: {
                long ms = System.currentTimeMillis();
                double age = Astro.moonAge(ms);
                card.art = Draw.moon(c, age);
                card.meta = "";
                String name = Astro.phaseName(age);
                card.value(Math.round(Astro.illumination(age) * 100) + "", "%");
                card.sub(name);
                card.subRole = Card.TEXT;
                double toFull = ((14.765 - age) % Astro.SYNODIC + Astro.SYNODIC) % Astro.SYNODIC;
                double toNew = Astro.SYNODIC - age;
                int f = (int) Math.round(toFull), n = (int) Math.round(toNew);
                card.foot = f <= n ? (f == 0 ? "полнолуние сегодня" : "полнолуние через " + Store.days(f))
                        : (n == 0 ? "новолуние сегодня" : "новолуние через " + Store.days(n));
                card.progress(age / Astro.SYNODIC);
                card.next(Kx.nextMinutes(180));
                break;
            }
            case 16: {
                JSONObject m = Net.json(s, "net.marine");
                JSONObject mc = m == null ? null : m.optJSONObject("current");
                if (mc == null || mc.isNull("sea_surface_temperature")) {
                    if (m != null) { card.value("—", null).sub("Для этой точки нет данных о море"); break; }
                    return noData(card, "marine");
                }
                double t = mc.optDouble("sea_surface_temperature");
                card.value(Kx.dec(t, 1) + "°", null);
                card.icon = "i_drop";
                card.sub(t < 10 ? "Холодная вода" : t < 18 ? "Прохладно для купания" : t < 22 ? "Можно купаться" : "Тёплое море");
                card.subRole = Card.TEXT;
                if (!mc.isNull("wave_height")) card.foot = "Каспий · волна " + Kx.dec(mc.optDouble("wave_height"), 1) + " м";
                card.tapAct = "refresh";
                break;
            }
            case 17: {
                JSONObject a = Net.json(s, "net.air");
                JSONObject ac = a == null ? null : a.optJSONObject("current");
                if (ac == null) return noData(card, "air");
                int aqi = ac.optInt("european_aqi");
                String[] n = {"Отличное", "Хорошее", "Умеренное", "Плохое", "Очень плохое", "Крайне плохое"};
                int lvl = aqi <= 20 ? 0 : aqi <= 40 ? 1 : aqi <= 60 ? 2 : aqi <= 80 ? 3 : aqi <= 100 ? 4 : 5;
                card.value(String.valueOf(aqi), "AQI").progress(Math.min(1, aqi / 100.0));
                card.sub(n[lvl] + (lvl >= 3 ? " · лучше меньше гулять" : ""));
                card.subRole = lvl >= 3 ? Card.ACCENT : Card.TEXT;
                card.icon = "i_air";
                card.foot = "PM2.5 " + Kx.dec(ac.optDouble("pm2_5"), 0) + " · PM10 " + Kx.dec(ac.optDouble("pm10"), 0) + " мкг/м³";
                card.tapAct = "refresh";
                break;
            }
            case 18: {
                if (cur == null) return noData(card, "weather");
                double uv = cur.optDouble("uv_index", 0);
                JSONObject d = w.optJSONObject("daily");
                double max = d == null ? uv : d.optJSONArray("uv_index_max").optDouble(0, uv);
                card.value(Kx.dec(uv, uv < 3 ? 1 : 0), null).progress(Math.min(1, uv / 11.0));
                int u = (int) Math.round(max);
                String lvl = u <= 2 ? "Низкий" : u <= 5 ? "Умеренный" : u <= 7 ? "Высокий" : u <= 10 ? "Очень высокий" : "Экстремальный";
                card.sub(lvl + " · максимум сегодня " + Kx.dec(max, 0));
                card.subRole = u >= 6 ? Card.ACCENT : Card.TEXT;
                card.icon = "w_sun";
                card.foot = u <= 2 ? "Защита не нужна" : u <= 5 ? "Днём — очки и крем SPF 30" : "Крем SPF 50, головной убор, тень в полдень";
                card.tapAct = "refresh";
                break;
            }
            case 19: {
                JSONObject h = w == null ? null : w.optJSONObject("hourly");
                if (h == null) return noData(card, "weather");
                JSONArray times = h.optJSONArray("time"), pr = h.optJSONArray("precipitation_probability");
                int i0 = nowIdx(times, cur);
                int n = 12;
                int[] v = new int[n]; String[] hrs = new String[n];
                int max = 0, maxAt = 0;
                for (int i = 0; i < n; i++) {
                    v[i] = pr.optInt(i0 + i, 0);
                    String tt = times.optString(i0 + i, "");
                    hrs[i] = tt.length() >= 13 ? tt.substring(11, 13) : "";
                    if (v[i] > max) { max = v[i]; maxAt = i; }
                }
                card.value(max + "", "%");
                if (size == Cards.M) card.valueSp = 30;
                card.sub(max < 15 ? "Ближайшие 12 часов без осадков" : "Максимум в " + hrs[maxAt] + ":00 · сейчас " + v[0] + " %");
                card.subRole = Card.TEXT;
                card.chart = Draw.rainChart(c, v, hrs, pal.text, pal.accent);
                if (size == Cards.S) card.foot = "сейчас " + v[0] + " % · через 3 ч " + v[3] + " %";
                card.icon = max >= 40 ? "w_rain" : "w_partly";
                card.tapAct = "refresh";
                break;
            }
            case 20: tide(c, k, s, card); break;
        }
        return card;
    }

    private static void sun(Context c, Kinds.Kind k, Store s, Card card) {
        double lat = Kx.num(Net.lat(s), 43.188), lon = Kx.num(Net.lon(s), 51.676);
        Calendar now = Kx.now();
        long ms = now.getTimeInMillis();
        double[] t = Astro.sun(now, lat, lon);
        Calendar tm = Kx.now(); tm.add(Calendar.DAY_OF_YEAR, 1);
        double[] t2 = Astro.sun(tm, lat, lon);
        Calendar y = Kx.now(); y.add(Calendar.DAY_OF_YEAR, -1);
        double[] t0 = Astro.sun(y, lat, lon);
        if (Double.isNaN(t[0]) || Double.isNaN(t[1])) { card.value("—", null).sub("Полярный день или ночь"); return; }
        long rise = (long) t[0], set = (long) t[1];
        long len = (set - rise) / 60000, lenY = Double.isNaN(t0[0]) ? len : (long) ((t0[1] - t0[0]) / 60000);
        if (ms < rise) { card.value(Kx.hhmm(rise), "восход"); card.next(rise + 60_000); }
        else if (ms < set) { card.value(Kx.hhmm(set), "закат"); card.next(set + 60_000); card.progress((ms - rise) / (double) (set - rise)); }
        else { card.value(Kx.hhmm((long) t2[0]), "восход завтра"); card.next(Kx.tomorrow()); }
        card.icon = ms >= rise && ms < set ? "w_sun" : "w_moon";
        card.sub("восход " + Kx.hhmm(rise) + " · закат " + Kx.hhmm(set));
        card.subRole = Card.TEXT;
        long d = len - lenY;
        card.foot = "световой день " + Store.hm(len) + (d == 0 ? "" : " (" + (d > 0 ? "+" : "−") + Math.abs(d) + " мин)");
        if (card.progress < 0) card.progress = 0;
    }

    private static void tide(Context c, Kinds.Kind k, Store s, Card card) {
        JSONObject m = Net.json(s, "net.marine");
        JSONObject h = m == null ? null : m.optJSONObject("hourly");
        if (h == null) { noData(card, "marine"); return; }
        JSONArray times = h.optJSONArray("time"), lvl = h.optJSONArray("sea_level_height_msl");
        if (lvl == null || lvl.length() < 6 || lvl.isNull(0)) {
            card.value("—", null).sub("Для этой точки модель приливов не даёт данных");
            card.foot = "На Каспии приливов почти нет — уровень меняет ветер (нагоны)";
            return;
        }
        int i0 = nowIdx(times, m.optJSONObject("current"));
        String high = null, low = null; double hv = 0, lv = 0, mn = 1e9, mx = -1e9;
        for (int i = Math.max(1, i0); i < lvl.length() - 1 && i < i0 + 30; i++) {
            double a = lvl.optDouble(i - 1), b = lvl.optDouble(i), cc = lvl.optDouble(i + 1);
            mn = Math.min(mn, b); mx = Math.max(mx, b);
            if (high == null && b > a && b >= cc) { high = times.optString(i).substring(11, 16); hv = b; }
            if (low == null && b < a && b <= cc) { low = times.optString(i).substring(11, 16); lv = b; }
        }
        double amp = (mx - mn) * 100;
        boolean rising = lvl.optDouble(i0 + 1) > lvl.optDouble(i0);
        card.value(high != null && (low == null || high.compareTo(low) < 0 || rising) ? high : (low != null ? low : "—"),
                high != null && (low == null || high.compareTo(low) < 0 || rising) ? "прилив" : "отлив");
        card.sub((high != null ? "прилив " + high : "") + (high != null && low != null ? " · " : "") + (low != null ? "отлив " + low : ""));
        card.subRole = Card.TEXT;
        card.icon = "i_drop";
        card.foot = "размах " + Kx.dec(amp, 0) + " см" + (amp < 15 ? " — на Каспии приливы едва заметны" : "") + " · сейчас " + (rising ? "растёт" : "падает");
        card.tapAct = "refresh";
    }

    static void act(Context c, Kinds.Kind k, Store s, String act, String arg) {
        if ("refresh".equals(act)) NetJob.runNow(c);
    }

    private KWeather() {}
}
