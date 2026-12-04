package kz.kestesi.widget;

import android.content.Context;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.util.Set;

/**
 * Данные из интернета. Всё грузится на телефоне, бесплатные открытые сервисы без ключей:
 * Open-Meteo (погода, море, воздух), open.er-api.com (курсы), CoinGecko (биткоин),
 * Stooq (акции), Art Institute of Chicago (картины), TVmaze (сериалы),
 * TheSportsDB (матчи), Lorem Picsum (фото Unsplash).
 */
final class Net {

    static String get(String url) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(10000);
        c.setReadTimeout(15000);
        c.setRequestProperty("User-Agent", "SabakKestesi/3 (Android widget)");
        c.setInstanceFollowRedirects(true);
        try (InputStream in = c.getInputStream()) {
            ByteArrayOutputStream b = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            int n;
            while ((n = in.read(buf)) > 0) b.write(buf, 0, n);
            return b.toString("UTF-8");
        } finally {
            c.disconnect();
        }
    }

    static boolean download(String url, File to) {
        try {
            HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
            c.setConnectTimeout(10000);
            c.setReadTimeout(20000);
            c.setRequestProperty("User-Agent", "SabakKestesi/3 (Android widget)");
            c.setInstanceFollowRedirects(true);
            File tmp = new File(to.getPath() + ".part");
            try (InputStream in = c.getInputStream(); OutputStream o = new FileOutputStream(tmp)) {
                byte[] buf = new byte[16384];
                int n;
                while ((n = in.read(buf)) > 0) o.write(buf, 0, n);
            } finally {
                c.disconnect();
            }
            return tmp.length() > 0 && tmp.renameTo(to);
        } catch (Exception e) {
            return false;
        }
    }

    static String enc(String s) {
        try { return URLEncoder.encode(s, "UTF-8"); } catch (Exception e) { return s; }
    }

    // ── город ───────────────────────────────────────────────────
    static final String[][] CITIES = {
        {"Курык", "43.188", "51.676"}, {"Актау", "43.651", "51.158"}, {"Жанаозен", "43.341", "52.861"},
        {"Атырау", "47.094", "51.923"}, {"Алматы", "43.238", "76.889"}, {"Астана", "51.169", "71.449"},
        {"Шымкент", "42.317", "69.596"}, {"Москва", "55.756", "37.617"}, {"Стамбул", "41.008", "28.978"},
        {"Дубай", "25.204", "55.271"}, {"Лондон", "51.507", "-0.128"}, {"Нью-Йорк", "40.713", "-74.006"},
    };

    static String cityName(Store s) { return s.str("city.name", CITIES[0][0]); }
    static String lat(Store s) { return s.str("city.lat", CITIES[0][1]); }
    static String lon(Store s) { return s.str("city.lon", CITIES[0][2]); }

    static void setCity(Store s, String[] c) {
        s.put("city.name", c[0]).put("city.lat", c[1]).put("city.lon", c[2]);
        s.remove("net.weather").remove("net.marine").remove("net.air");
    }

    // ── загрузка нужного ────────────────────────────────────────
    static void refresh(Context ctx, Set<String> needs) {
        Store s = new Store(ctx);
        String ll = "latitude=" + lat(s) + "&longitude=" + lon(s);
        for (String n : needs) {
            try {
                switch (n) {
                    case "weather":
                        s.put("net.weather", get("https://api.open-meteo.com/v1/forecast?" + ll
                                + "&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m,uv_index,is_day"
                                + "&hourly=precipitation_probability,temperature_2m,weather_code"
                                + "&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max"
                                + "&wind_speed_unit=ms&timezone=auto&forecast_days=7"));
                        break;
                    case "marine":
                        s.put("net.marine", get("https://marine-api.open-meteo.com/v1/marine?" + ll
                                + "&current=sea_surface_temperature,wave_height&hourly=sea_level_height_msl,sea_surface_temperature"
                                + "&timezone=auto&forecast_days=3"));
                        break;
                    case "air":
                        s.put("net.air", get("https://air-quality-api.open-meteo.com/v1/air-quality?" + ll
                                + "&current=european_aqi,us_aqi,pm2_5,pm10,uv_index,uv_index_clear_sky&timezone=auto"));
                        break;
                    case "rates": {
                        String day = Store.today();
                        if (!day.equals(s.str("net.rates.day", "")) && s.has("net.rates")) {
                            s.put("net.rates.prev", s.str("net.rates", ""));
                        }
                        s.put("net.rates", get("https://open.er-api.com/v6/latest/USD")).put("net.rates.day", day);
                        break;
                    }
                    case "btc":
                        s.put("net.btc", get("https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum&vs_currencies=usd,kzt&include_24hr_change=true"));
                        break;
                    case "stocks": {
                        StringBuilder q = new StringBuilder();
                        for (String sym : Kinds.byId(59).get(s, "list").split("[,\\s]+")) {
                            if (sym.isEmpty()) continue;
                            if (q.length() > 0) q.append(',');
                            q.append(sym.toLowerCase()).append(sym.contains(".") ? "" : ".us");
                        }
                        s.put("net.stocks", get("https://stooq.com/q/l/?s=" + q + "&f=sd2t2ohlc&h&e=csv"));
                        break;
                    }
                    case "art": {
                        int day = Store.epochDay();
                        if (s.i("net.art.day", -1) == day && Img.exists(ctx, "art.jpg")) break;
                        JSONObject j = new JSONObject(get("https://api.artic.edu/api/v1/artworks/search?query[term][is_public_domain]=true"
                                + "&fields=id,title,artist_title,date_display,image_id&limit=1&page=" + (1 + day % 300)
                                + "&q=painting"));
                        JSONObject a = j.getJSONArray("data").getJSONObject(0);
                        String img = a.optString("image_id");
                        if (!img.isEmpty() && download("https://www.artic.edu/iiif/2/" + img + "/full/600,/0/default.jpg", Img.file(ctx, "art.jpg"))) {
                            s.put("net.art", a.toString()).put("net.art.day", day);
                        }
                        break;
                    }
                    case "insp": {
                        int day = Store.epochDay();
                        if (s.i("net.insp.day", -1) == day && Img.exists(ctx, "insp.jpg")) break;
                        if (download("https://picsum.photos/seed/kestesi" + day + "/800/800", Img.file(ctx, "insp.jpg")))
                            s.put("net.insp.day", day);
                        break;
                    }
                    case "tv": {
                        JSONArray out = new JSONArray();
                        for (String show : Kinds.byId(86).get(s, "list").split("\n")) {
                            try {
                                JSONObject o = new JSONObject(get("https://api.tvmaze.com/singlesearch/shows?q=" + enc(show)
                                        + "&embed[]=nextepisode&embed[]=previousepisode"));
                                out.put(o);
                            } catch (Exception ignored) {
                            }
                        }
                        s.put("net.tv", out.toString());
                        break;
                    }
                    case "sport": {
                        String team = Kinds.byId(85).get(s, "team").trim();
                        JSONObject t = new JSONObject(get("https://www.thesportsdb.com/api/v1/json/3/searchteams.php?t=" + enc(team)));
                        JSONArray teams = t.optJSONArray("teams");
                        if (teams == null || teams.length() == 0) { s.put("net.sport", "{}"); break; }
                        String id = teams.getJSONObject(0).getString("idTeam");
                        JSONObject res = new JSONObject();
                        res.put("team", teams.getJSONObject(0).optString("strTeam"));
                        try { res.put("last", new JSONObject(get("https://www.thesportsdb.com/api/v1/json/3/eventslast.php?id=" + id))); } catch (Exception ignored) {}
                        try { res.put("next", new JSONObject(get("https://www.thesportsdb.com/api/v1/json/3/eventsnext.php?id=" + id))); } catch (Exception ignored) {}
                        s.put("net.sport", res.toString());
                        break;
                    }
                }
                s.put("net.ok." + n, System.currentTimeMillis());
            } catch (Exception e) {
                s.put("net.err." + n, System.currentTimeMillis());
            }
        }
    }

    /** Список 100 фото Unsplash через Lorem Picsum (для выбора фона). */
    static JSONArray picsumList(Context ctx) {
        Store s = new Store(ctx);
        try {
            if (!s.has("net.picsum")) {
                JSONArray all = new JSONArray(get("https://picsum.photos/v2/list?page=3&limit=100"));
                s.put("net.picsum", all.toString());
            }
            return new JSONArray(s.str("net.picsum", "[]"));
        } catch (Exception e) {
            return new JSONArray();
        }
    }

    static JSONObject json(Store s, String key) {
        try { return new JSONObject(s.str(key, "")); } catch (Exception e) { return null; }
    }

    private Net() {}
}
