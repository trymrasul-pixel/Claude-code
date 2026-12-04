package kz.kestesi.widget;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.provider.Settings;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.Calendar;
import java.util.List;

/** 81–90. Развлечения. */
final class KFun {

    static Card build(final Context c, Kinds.Kind k, Store s, int size, int wid) {
        Card card = new Card(k);
        Calendar now = Kx.now();
        int day = Store.epochDay() + s.i(k.p("shift"), 0);
        switch (k.id) {
            case 81: {
                if (!MediaListener.granted(c)) {
                    card.value("Доступ", null).sub("Нажмите и разрешите «Сабақ» доступ к уведомлениям — так виджет видит, что играет");
                    card.subRole = Card.ACCENT;
                    card.tap = new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS);
                    break;
                }
                String title = s.str("music.title", "");
                boolean playing = s.b("music.playing", false);
                if (title.isEmpty()) {
                    card.value("Тишина", null).sub("Включите музыку в любом плеере");
                    break;
                }
                card.value(title, null); card.valueSp = 22;
                card.sub(s.str("music.artist", ""));
                card.subRole = Card.TEXT;
                card.meta = s.str("music.app", "");
                if (Img.exists(c, "music_art.jpg")) card.art = "music_art.jpg";
                card.btn(new Card.Btn("⏮", "media", "prev"), new Card.Btn(playing ? "Пауза" : "▶ Играть", "media", "play").on(!playing),
                        new Card.Btn("⏭", "media", "next"));
                break;
            }
            case 82: {
                String[] p = Content.pick(Content.PODCASTS, day).split("\\|");
                card.body = p[0]; card.bodySp = 28;
                card.sub = p[1];
                card.subRole = Card.TEXT;
                card.meta = Kx.dateShort(now);
                Intent listen = Kx.view("https://open.spotify.com/search/" + Uri.encode(p[2]) + "/podcasts");
                Intent yt = Kx.view("https://music.youtube.com/search?q=" + Uri.encode(p[2]));
                card.btn(new Card.Btn("Spotify", listen).on(true), new Card.Btn("YouTube", yt), new Card.Btn("Другой", "more", ""));
                card.next(Kx.tomorrow());
                break;
            }
            case 83: case 84: {
                if (!Kx.granted(c, Kinds.PHOTOS)) return Kx.needPerm(c, k, wid, "доступ к фото");
                boolean mem = k.id == 83;
                String file = mem ? "mem.jpg" : "rnd.jpg";
                if (!Img.exists(c, file)) {
                    final boolean m = mem;
                    Sensors.background(c, new Runnable() { @Override public void run() { if (m) Sensors.memories(c, true); else Sensors.randomPhoto(c, true); } });
                }
                if (mem && s.l("mem.taken", -1) == 0) {
                    card.value = "В этот день фото ещё нет";
                    card.sub("Снимайте — через год здесь появится воспоминание");
                    break;
                }
                if (!Img.exists(c, file)) {
                    card.value = "Ищу фото…";
                    card.sub(mem ? "Смотрю, что вы снимали в этот день" : "Если галерея пуста — снимите что-нибудь");
                    break;
                }
                card.image = file;
                long taken = s.l(mem ? "mem.taken" : "rnd.taken", 0);
                if (taken > 0) {
                    Calendar t = Kx.now(); t.setTimeInMillis(taken);
                    int years = now.get(Calendar.YEAR) - t.get(Calendar.YEAR);
                    card.value = mem ? (years == 1 ? "Год назад" : Store.plural(years, "год", "года", "лет") + " назад") : Kx.date(t) + " " + t.get(Calendar.YEAR);
                    card.sub(mem ? Kx.date(t) + " " + t.get(Calendar.YEAR) : "");
                }
                String uri = s.str(mem ? "mem.uri" : "rnd.uri", "");
                if (!uri.isEmpty()) card.tap = new Intent(Intent.ACTION_VIEW).setDataAndType(Uri.parse(uri), "image/*").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                if (!mem) card.btn(new Card.Btn("↻ Другое", "refresh", ""));
                card.next(mem ? Kx.tomorrow() : Kx.nextMinutes(60));
                break;
            }
            case 85: match(c, k, s, card); break;
            case 86: series(c, k, s, card, now); break;
            case 87: {
                card.body = Content.pick(Content.JOKES, day); card.bodySp = 16;
                card.meta = Kx.dateShort(now);
                card.btn(new Card.Btn("Ещё", "more", ""));
                card.next(Kx.tomorrow());
                break;
            }
            case 88: ttt(k, s, card); break;
            case 89: pet(c, k, s, card); break;
            case 90: {
                JSONObject a = Net.json(s, "net.art");
                if (a == null || !Img.exists(c, "art.jpg")) {
                    card.value = "Картина загрузится";
                    card.sub("Нужен интернет — нажмите, чтобы обновить");
                    card.tapAct = "refresh";
                    break;
                }
                card.image = "art.jpg";
                card.value = a.optString("title");
                card.sub(a.optString("artist_title", "Неизвестный автор") + " · " + a.optString("date_display"));
                card.meta = "Art Institute of Chicago";
                card.tap = Kx.view("https://www.artic.edu/artworks/" + a.optInt("id"));
                break;
            }
        }
        return card;
    }

    private static void match(Context c, Kinds.Kind k, Store s, Card card) {
        JSONObject j = Net.json(s, "net.sport");
        if (j == null) { KWeather.noData(card, "sport"); return; }
        String team = j.optString("team", k.get(s, "team"));
        card.meta = team;
        JSONObject last = j.optJSONObject("last");
        JSONArray res = last == null ? null : last.optJSONArray("results");
        if (res != null && res.length() > 0) {
            JSONObject e = res.optJSONObject(0);
            card.value(e.optString("intHomeScore", "–") + " : " + e.optString("intAwayScore", "–"), null);
            card.sub(e.optString("strHomeTeam") + " — " + e.optString("strAwayTeam"));
            card.subRole = Card.TEXT;
            card.foot = e.optString("strLeague") + " · " + date(e.optString("dateEvent"));
        } else {
            card.value("—", null).sub(team.isEmpty() ? "Команда не найдена" : "Нет последних матчей");
        }
        JSONObject nx = j.optJSONObject("next");
        JSONArray ev = nx == null ? null : nx.optJSONArray("events");
        if (ev != null && ev.length() > 0) {
            JSONObject e = ev.optJSONObject(0);
            card.foot = "Дальше: " + e.optString("strEvent").replace(" vs ", " — ") + " · " + date(e.optString("dateEvent"));
        }
        card.tapAct = "refresh";
    }

    static String date(String iso) {
        if (iso == null || iso.length() < 10) return "";
        Calendar d = Store.parseDate(iso.substring(8, 10) + "." + iso.substring(5, 7) + "." + iso.substring(0, 4));
        return d == null ? iso : Kx.dateShort(d);
    }

    private static void series(Context c, Kinds.Kind k, Store s, Card card, Calendar now) {
        JSONArray arr;
        try { arr = new JSONArray(s.str("net.tv", "")); } catch (Exception e) { card.arch = "value"; KWeather.noData(card, "tv"); return; }
        List<Card.Row> rows = new ArrayList<>();
        for (int i = 0; i < arr.length(); i++) {
            JSONObject sh = arr.optJSONObject(i);
            JSONObject emb = sh.optJSONObject("_embedded");
            JSONObject next = emb == null ? null : emb.optJSONObject("nextepisode");
            JSONObject prev = emb == null ? null : emb.optJSONObject("previousepisode");
            String right; int role = Card.DIM;
            if (next != null) {
                Calendar d = Store.parseDate(next.optString("airdate").length() >= 10 ? next.optString("airdate").substring(8, 10) + "." + next.optString("airdate").substring(5, 7) + "." + next.optString("airdate").substring(0, 4) : "");
                int days = d == null ? 99 : Store.daysBetween(now, d);
                right = "S" + next.optInt("season") + "E" + next.optInt("number") + " · " + (days == 0 ? "сегодня" : days == 1 ? "завтра" : d != null ? Kx.dateShort(d) : "скоро");
                role = days <= 1 ? Card.ACCENT : Card.NEXT;
            } else if (prev != null) {
                right = "последняя " + date(prev.optString("airdate"));
            } else right = "нет дат";
            rows.add(new Card.Row(null, sh.optString("name"), right).roles(Card.DIM, Card.TEXT, role)
                    .open(Kx.view(sh.optString("url", "https://www.tvmaze.com"))));
        }
        if (rows.isEmpty()) { card.arch = "value"; card.value("—", null).sub("Добавьте сериалы в настройках"); return; }
        card.rows(rows.toArray(new Card.Row[0]));
        card.meta = KWeather.updated(s, "tv");
        card.foot = "данные TVmaze";
    }

    // ── крестики-нолики ─────────────────────────────────────────
    static final int[][] LINES = {{0, 1, 2}, {3, 4, 5}, {6, 7, 8}, {0, 3, 6}, {1, 4, 7}, {2, 5, 8}, {0, 4, 8}, {2, 4, 6}};

    static char winner(char[] b) {
        for (int[] l : LINES) if (b[l[0]] != '.' && b[l[0]] == b[l[1]] && b[l[1]] == b[l[2]]) return b[l[0]];
        for (char x : b) if (x == '.') return 0;
        return 'D';
    }

    static int minimax(char[] b, boolean ai, int depth) {
        char w = winner(b);
        if (w == 'O') return 10 - depth;
        if (w == 'X') return depth - 10;
        if (w == 'D') return 0;
        int best = ai ? -100 : 100;
        for (int i = 0; i < 9; i++) if (b[i] == '.') {
            b[i] = ai ? 'O' : 'X';
            int v = minimax(b, !ai, depth + 1);
            b[i] = '.';
            best = ai ? Math.max(best, v) : Math.min(best, v);
        }
        return best;
    }

    static int aiMove(char[] b) {
        // иногда ошибается, чтобы можно было выиграть
        if (Math.random() < 0.18) {
            List<Integer> free = new ArrayList<>();
            for (int i = 0; i < 9; i++) if (b[i] == '.') free.add(i);
            if (!free.isEmpty()) return free.get((int) (Math.random() * free.size()));
        }
        int best = -1, bv = -1000;
        for (int i = 0; i < 9; i++) if (b[i] == '.') {
            b[i] = 'O';
            int v = minimax(b, false, 0);
            b[i] = '.';
            if (v > bv) { bv = v; best = i; }
        }
        return best;
    }

    private static void ttt(Kinds.Kind k, Store s, Card card) {
        char[] b = s.str(k.p("b"), ".........").toCharArray();
        for (int i = 0; i < 9; i++) card.tcells[i] = b[i] == 'X' ? "×" : b[i] == 'O' ? "○" : "";
        char w = winner(b);
        card.sub = w == 'X' ? "Победа! Вы выиграли" : w == 'O' ? "Телефон выиграл" : w == 'D' ? "Ничья" : "Ваш ход — вы ×";
        card.subRole = w == 'X' ? Card.ACCENT : w == 0 ? Card.TEXT : Card.DIM;
        card.meta = "вы " + s.i(k.p("w"), 0) + " : " + s.i(k.p("l"), 0) + " телефон";
    }

    // ── питомец ─────────────────────────────────────────────────
    static void petTick(Store s, Kinds.Kind k) {
        long now = System.currentTimeMillis(), t = s.l(k.p("t"), 0);
        if (t == 0) { s.put(k.p("t"), now).put(k.p("food"), 80f).put(k.p("joy"), 80f).put(k.p("energy"), 80f); return; }
        double h = (now - t) / 3_600_000.0;
        boolean sleep = s.b(k.p("sleep"), false);
        float food = clamp(s.f(k.p("food"), 80) - (float) (h * 4));
        float joy = clamp(s.f(k.p("joy"), 80) - (float) (h * (sleep ? 1 : 3)));
        float en = clamp(s.f(k.p("energy"), 80) + (float) (h * (sleep ? 12 : -2.5)));
        if (sleep && en >= 100) s.put(k.p("sleep"), false);
        s.put(k.p("t"), now).put(k.p("food"), food).put(k.p("joy"), joy).put(k.p("energy"), en);
    }

    static float clamp(float v) { return Math.max(0, Math.min(100, v)); }

    private static void pet(Context c, Kinds.Kind k, Store s, Card card) {
        petTick(s, k);
        float food = s.f(k.p("food"), 80), joy = s.f(k.p("joy"), 80), en = s.f(k.p("energy"), 80);
        boolean sleep = s.b(k.p("sleep"), false);
        boolean eating = System.currentTimeMillis() - s.l(k.p("ate"), 0) < 120_000;
        float avg = (food + joy + en) / 3;
        int mood = avg < 35 ? 0 : avg < 70 ? 1 : 2;
        card.art = Draw.pet(c, mood, sleep, eating);
        card.title = k.get(s, "name");
        String need = food < 30 ? "Хочет есть" : en < 25 ? "Устал, хочет спать" : joy < 30 ? "Скучает — поиграйте" : null;
        card.value(sleep ? "Спит" : eating ? "Ест" : mood == 2 ? "Счастлив" : mood == 1 ? "Нормально" : "Грустит", null);
        card.valueSp = 30;
        card.sub(need != null && !sleep ? need : "сытость " + Math.round(food) + " · радость " + Math.round(joy) + " · силы " + Math.round(en));
        card.subRole = need != null && !sleep ? Card.ACCENT : Card.DIM;
        card.progress(avg / 100);
        card.foot = "живёт с вами " + Store.days(Math.max(1, (int) ((System.currentTimeMillis() - s.l(k.p("born"), System.currentTimeMillis())) / 86_400_000L) + 1));
        if (!s.has(k.p("born"))) s.put(k.p("born"), System.currentTimeMillis());
        card.btn(new Card.Btn("Покормить", "feed", "").on(food < 40 && !sleep), new Card.Btn("Играть", "play", "").on(joy < 40 && !sleep),
                new Card.Btn(sleep ? "Разбудить" : "Спать", "sleep", ""));
        card.next(Kx.nextMinutes(30));
    }

    static void act(final Context c, Kinds.Kind k, Store s, String act, String arg) {
        switch (k.id) {
            case 81: if ("media".equals(act)) MediaListener.control(c, arg); break;
            case 82: case 87: if ("more".equals(act)) s.add(k.p("shift"), 1); break;
            case 84: if ("refresh".equals(act)) Sensors.background(c, new Runnable() { @Override public void run() { Sensors.randomPhoto(c, true); } }); break;
            case 85: case 86: case 90: if ("refresh".equals(act)) NetJob.runNow(c); break;
            case 88: {
                char[] b = s.str(k.p("b"), ".........").toCharArray();
                if ("reset".equals(act)) { s.put(k.p("b"), "........."); break; }
                if (!"cell".equals(act) || winner(b) != 0) { if (winner(b) != 0) s.put(k.p("b"), "........."); break; }
                int i = Integer.parseInt(arg);
                if (b[i] != '.') break;
                b[i] = 'X';
                if (winner(b) == 0) { int m = aiMove(b); if (m >= 0) b[m] = 'O'; }
                char w = winner(b);
                if (w == 'X') s.add(k.p("w"), 1); else if (w == 'O') s.add(k.p("l"), 1);
                s.put(k.p("b"), new String(b));
                break;
            }
            case 89: {
                petTick(s, k);
                boolean sleep = s.b(k.p("sleep"), false);
                if ("sleep".equals(act)) s.put(k.p("sleep"), !sleep);
                else if (sleep) break;
                else if ("feed".equals(act)) s.put(k.p("food"), clamp(s.f(k.p("food"), 0) + 35)).put(k.p("ate"), System.currentTimeMillis());
                else if ("play".equals(act)) s.put(k.p("joy"), clamp(s.f(k.p("joy"), 0) + 30)).put(k.p("energy"), clamp(s.f(k.p("energy"), 0) - 10))
                        .put(k.p("food"), clamp(s.f(k.p("food"), 0) - 5));
                break;
            }
        }
    }

    private KFun() {}
}
