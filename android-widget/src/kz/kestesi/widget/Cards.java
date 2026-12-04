package kz.kestesi.widget;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.res.ColorStateList;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.util.TypedValue;
import android.view.View;
import android.widget.RemoteViews;

import java.util.Calendar;
import java.util.HashSet;
import java.util.Set;

/** Универсальные виджеты v3: какой вид у какого виджета, отрисовка карточки, действия, обновление. */
final class Cards {

    static final String ACTION_ACT = "kz.kestesi.widget.ACT";
    static final String ACTION_TICK = "kz.kestesi.widget.CARD_TICK";
    static final String EXTRA_KIND = "kind", EXTRA_ACT = "act", EXTRA_ARG = "arg";

    /** Размерные классы. */
    static final int S = 0, W = 1, M = 2, L = 3;
    static final Class<?>[] PROVIDERS = {CardS.class, CardW.class, CardM.class, CardL.class};
    static final String[] SIZE_NAMES = {"2×2", "4×1", "4×2", "4×4"};
    /** Размер превью в dp для каждого класса. */
    static final int[][] PREVIEW_DP = {{170, 170}, {330, 74}, {330, 160}, {330, 330}};

    // ── вид и фон каждого виджета ───────────────────────────────
    private static SharedPreferences prefs(Context c) { return c.getSharedPreferences("widgets", Context.MODE_PRIVATE); }

    static Kinds.Kind kindOf(Context c, int id) {
        SharedPreferences p = prefs(c);
        int k = p.getInt("kind_" + id, 0);
        if (k == 0) {
            // виджет, добавленный кнопкой «Добавить» из приложения: вид запомнен заранее
            int pend = p.getInt("pending_kind", 0);
            if (pend != 0 && System.currentTimeMillis() - p.getLong("pending_time", 0) < 10 * 60_000L) {
                p.edit().putInt("kind_" + id, pend).remove("pending_kind").apply();
                if (p.contains("pending_bg")) {
                    p.edit().putString("bg_" + id, p.getString("pending_bg", "")).remove("pending_bg").apply();
                }
                k = pend;
            }
        }
        return Kinds.byId(k);
    }

    static void setKind(Context c, int id, int kind) { prefs(c).edit().putInt("kind_" + id, kind).apply(); }

    static void setPending(Context c, int kind, String bg) {
        SharedPreferences.Editor e = prefs(c).edit().putInt("pending_kind", kind).putLong("pending_time", System.currentTimeMillis());
        if (bg != null) e.putString("pending_bg", bg); else e.remove("pending_bg");
        e.apply();
    }

    static Backgrounds.Bg bgOf(Context c, int id, Kinds.Kind k) {
        return Backgrounds.byKey(prefs(c).getString("bg_" + id, k != null ? k.defBg : "glass_dark"));
    }

    static void setBg(Context c, int id, String key) { prefs(c).edit().putString("bg_" + id, key).apply(); }

    static void forget(Context c, int id) { prefs(c).edit().remove("kind_" + id).remove("bg_" + id).apply(); }

    static int providerSize(Context c, int id) {
        android.appwidget.AppWidgetProviderInfo info = AppWidgetManager.getInstance(c).getAppWidgetInfo(id);
        if (info != null) {
            String n = info.provider.getClassName();
            for (int i = 0; i < PROVIDERS.length; i++) if (PROVIDERS[i].getName().equals(n)) return i;
        }
        return M;
    }

    /** Размерный класс по фактическому размеру (после растягивания пользователем). */
    static int sizeOf(Context c, int id) {
        int m = measured(c, id);
        return m >= 0 ? m : providerSize(c, id);
    }

    /** Размерный класс по размеру, который сообщил рабочий стол; -1 — если он ещё не сообщил. */
    static int measured(Context c, int id) {
        Bundle o = AppWidgetManager.getInstance(c).getAppWidgetOptions(id);
        if (o == null) return -1;
        int w = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 0);
        int h = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 0);
        if (w == 0 || h == 0) return -1;
        if (h < 100) return W;
        if (w < 220) return S;
        if (h < 230) return M;
        return L;
    }

    static int[] ids(Context c, int size) {
        int[] ids = AppWidgetManager.getInstance(c).getAppWidgetIds(new ComponentName(c, PROVIDERS[size]));
        return ids == null ? new int[0] : ids;
    }

    static int[] allIds(Context c) {
        int n = 0;
        int[][] all = new int[4][];
        for (int s = 0; s < 4; s++) { all[s] = ids(c, s); n += all[s].length; }
        int[] out = new int[n];
        int j = 0;
        for (int[] a : all) for (int id : a) out[j++] = id;
        return out;
    }

    /** Какие сетевые данные нужны виджетам, стоящим на экране. */
    static Set<String> netNeeds(Context c) {
        Set<String> s = new HashSet<>();
        for (int id : allIds(c)) {
            Kinds.Kind k = kindOf(c, id);
            if (k != null && k.net != null) for (String n : k.net.split(",")) s.add(n);
        }
        return s;
    }

    // ── обновление ──────────────────────────────────────────────
    static void updateAll(Context c) {
        AppWidgetManager mgr = AppWidgetManager.getInstance(c);
        long next = 0; boolean exact = false;
        int[] all = allIds(c);
        for (int id : all) {
            Card card;
            try {
                Kinds.Kind k = kindOf(c, id);
                int size = sizeOf(c, id);
                card = k == null ? unassigned(c, id) : Kinds.build(c, k, size, id);
                mgr.updateAppWidget(id, render(c, card, bgOf(c, id, k), size, id));
            } catch (Exception e) {
                android.util.Log.w("Cards", "render " + id, e);
                continue;
            }
            if (card.nextUpdate > 0 && (next == 0 || card.nextUpdate < next)) { next = card.nextUpdate; }
            exact |= card.exact && card.nextUpdate == next;
        }
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        PendingIntent pi = tickIntent(c);
        if (all.length == 0) { am.cancel(pi); return; }
        // не реже раза в сутки (полночь) и не чаще раза в минуту
        long midnight = Store.midnight(Calendar.getInstance()).getTimeInMillis() + 86_400_000L + 2_000;
        if (next == 0 || next > midnight) next = midnight;
        next = Math.max(next, System.currentTimeMillis() + 30_000);
        try {
            if (exact && Widgets.canExact(c)) am.setExact(AlarmManager.RTC, next, pi);
            else am.set(AlarmManager.RTC, next, pi);
        } catch (SecurityException e) {
            am.set(AlarmManager.RTC, next, pi);
        }
        NetJob.schedule(c);
    }

    private static PendingIntent tickIntent(Context c) {
        return PendingIntent.getBroadcast(c, 2, new Intent(c, CardS.class).setAction(ACTION_TICK),
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    static Card unassigned(Context c, int id) {
        Card card = new Card(Kinds.PLACEHOLDER);
        card.title = "Сабақ · виджет";
        card.value("Выбрать", null).sub("Нажмите и выберите вид: расписание или один из 100 виджетов");
        card.tap = configIntent(c, id);
        return card;
    }

    static Intent configIntent(Context c, int id) {
        return new Intent(c, CardConfigActivity.class).putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
    }

    // ── действия ────────────────────────────────────────────────
    static PendingIntent act(Context c, int widgetId, Kinds.Kind k, String act, String arg) {
        Intent i = new Intent(c, CardS.class).setAction(ACTION_ACT)
                .setData(Uri.parse("kestesi://act/" + widgetId + "/" + k.id + "/" + Uri.encode(act) + "/" + Uri.encode(arg == null ? "" : arg)))
                .putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, widgetId)
                .putExtra(EXTRA_KIND, k.id).putExtra(EXTRA_ACT, act).putExtra(EXTRA_ARG, arg);
        return PendingIntent.getBroadcast(c, 0, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    private static int reqSeq = 1000;

    static PendingIntent open(Context c, Intent i, int widgetId, int slot) {
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        int code = (widgetId & 0xFFFF) * 64 + slot;
        return PendingIntent.getActivity(c, code, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    static void handle(Context c, Intent intent) {
        Kinds.Kind k = Kinds.byId(intent.getIntExtra(EXTRA_KIND, 0));
        if (k == null) return;
        int id = intent.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, 0);
        try {
            Kinds.act(c, k, intent.getStringExtra(EXTRA_ACT), intent.getStringExtra(EXTRA_ARG), id);
        } catch (Exception e) {
            android.util.Log.w("Cards", "act", e);
        }
        updateAll(c);
    }

    // ── отрисовка ───────────────────────────────────────────────
    static int color(Backgrounds.Bg bg, int role) {
        switch (role) {
            case Card.ACCENT: return bg.accent;
            case Card.NEXT: return bg.next;
            case Card.DIM: return bg.dim;
            default: return bg.text;
        }
    }

    static int layout(Context c, String arch, boolean shadow) {
        return c.getResources().getIdentifier("c_" + arch + (shadow ? "_s" : "_p"), "layout", c.getPackageName());
    }

    static int id(Context c, String name) { return c.getResources().getIdentifier(name, "id", c.getPackageName()); }

    static int drawable(Context c, String name) { return c.getResources().getIdentifier(name, "drawable", c.getPackageName()); }

    static void applyBg(Context c, RemoteViews v, Backgrounds.Bg bg) {
        if (bg.file != null && Img.exists(c, bg.file)) {
            v.setViewVisibility(R.id.bg, View.VISIBLE);
            v.setImageViewUri(R.id.bg, Img.uri(c, bg.file));
        } else if (bg.res != 0) {
            v.setViewVisibility(R.id.bg, View.VISIBLE);
            v.setImageViewResource(R.id.bg, bg.res);
        } else {
            v.setViewVisibility(R.id.bg, View.GONE);
        }
    }

    static RemoteViews render(Context c, Card card, Backgrounds.Bg bg, int size, int widgetId) {
        String arch = card.arch;
        boolean strip = size == W && !arch.equals("world") && !arch.equals("analog");
        if (strip) arch = "strip";
        // фото-виджеты всегда со светлым текстом и тенью
        boolean photo = arch.equals("image") && card.image != null && card.imageIsPhoto;
        Backgrounds.Bg pal = photo ? Backgrounds.PHOTO : bg;
        RemoteViews v = new RemoteViews(c.getPackageName(), layout(c, arch, pal.shadow || photo));
        applyBg(c, v, bg);
        R2 r = new R2(c, v, pal, size, card, widgetId);
        switch (arch) {
            case "value": r.value(); break;
            case "list": r.list(); break;
            case "text": r.text(); break;
            case "grid": r.grid(); break;
            case "clock": r.clock(); break;
            case "world": r.world(); break;
            case "analog": r.analog(); break;
            case "image": r.image(); break;
            case "buttons": r.keys(); break;
            case "ttt": r.ttt(); break;
            case "pad": r.pad(); break;
            case "strip": r.strip(); break;
        }
        // нажатие на сам виджет
        if (card.tap != null) v.setOnClickPendingIntent(R.id.root, open(c, card.tap, widgetId, 63));
        else if (card.tapAct != null) v.setOnClickPendingIntent(R.id.root, act(c, widgetId, card.kind, card.tapAct, card.tapArg));
        else if (widgetId > 0) v.setOnClickPendingIntent(R.id.root, open(c, configIntent(c, widgetId), widgetId, 62));
        return v;
    }

    /** Помощник отрисовки одной карточки. */
    private static final class R2 {
        final Context c; final RemoteViews v; final Backgrounds.Bg bg; final int size; final Card k; final int wid;

        R2(Context c, RemoteViews v, Backgrounds.Bg bg, int size, Card k, int wid) {
            this.c = c; this.v = v; this.bg = bg; this.size = size; this.k = k; this.wid = wid;
        }

        void text(int id, CharSequence s, int role) {
            if (s == null || s.length() == 0) { v.setViewVisibility(id, View.GONE); return; }
            v.setViewVisibility(id, View.VISIBLE);
            v.setTextViewText(id, s);
            v.setTextColor(id, color(bg, role));
        }

        void textAlways(int id, CharSequence s, int role) {
            v.setTextViewText(id, s == null ? "" : s);
            v.setTextColor(id, color(bg, role));
        }

        void sp(int id, float sp) { v.setTextViewTextSize(id, TypedValue.COMPLEX_UNIT_SP, sp); }

        void header() {
            textAlways(R.id.title, k.title, Card.DIM);
            // в 2×2 заголовок важнее: длинную пометку справа не показываем
            int tl = k.title == null ? 0 : k.title.length(), ml = k.meta == null ? 0 : k.meta.length();
            textAlways(R.id.meta, size == S && tl + ml > 17 ? "" : k.meta, Card.DIM);
        }

        void image(int id, String file) {
            if (file == null || !Img.exists(c, file)) { v.setViewVisibility(id, View.GONE); return; }
            v.setViewVisibility(id, View.VISIBLE);
            v.setImageViewUri(id, Img.uri(c, file));
        }

        void icon(int id, String name, int role) {
            int res = name == null ? 0 : drawable(c, name);
            if (res == 0) { v.setViewVisibility(id, View.GONE); return; }
            v.setViewVisibility(id, View.VISIBLE);
            v.setImageViewResource(id, res);
            v.setInt(id, "setColorFilter", color(bg, role));
        }

        /** Крупный таймер на месте значения (когда значения нет, а отсчёт есть). */
        boolean bigChrono(float sp) {
            if (k.chronoFmt == null || (k.value != null && k.value.length() > 0)) { v.setViewVisibility(R.id.cbig, View.GONE); return false; }
            long now = System.currentTimeMillis();
            long base = k.chronoUp ? SystemClock.elapsedRealtime() - (now - k.chronoFrom)
                    : SystemClock.elapsedRealtime() + (k.chronoTarget - now);
            v.setChronometer(R.id.cbig, base, k.chronoFmt, true);
            v.setChronometerCountDown(R.id.cbig, !k.chronoUp);
            v.setTextColor(R.id.cbig, color(bg, k.valueRole));
            sp(R.id.cbig, sp);
            v.setViewVisibility(R.id.cbig, View.VISIBLE);
            v.setViewVisibility(R.id.value, View.GONE);
            v.setViewVisibility(R.id.chrono, View.GONE);
            return true;
        }

        void chrono() {
            if (k.chronoFmt == null) { v.setViewVisibility(R.id.chrono, View.GONE); return; }
            long now = System.currentTimeMillis();
            long base = k.chronoUp ? SystemClock.elapsedRealtime() - (now - k.chronoFrom)
                    : SystemClock.elapsedRealtime() + (k.chronoTarget - now);
            v.setChronometer(R.id.chrono, base, k.chronoFmt, true);
            v.setChronometerCountDown(R.id.chrono, !k.chronoUp);
            v.setTextColor(R.id.chrono, bg.accent);
            v.setViewVisibility(R.id.chrono, View.VISIBLE);
        }

        void bar() {
            if (k.progress < 0) { v.setViewVisibility(R.id.bar, View.GONE); return; }
            v.setViewVisibility(R.id.bar, View.VISIBLE);
            v.setProgressBar(R.id.bar, 1000, k.progress, false);
            if (Build.VERSION.SDK_INT >= 31) {
                v.setColorStateList(R.id.bar, "setProgressTintList", ColorStateList.valueOf(bg.accent));
                v.setColorStateList(R.id.bar, "setProgressBackgroundTintList",
                        ColorStateList.valueOf((bg.text & 0x00FFFFFF) | 0x33000000));
            }
        }

        int pill() { return bg.light ? R.drawable.btn_on_dark : R.drawable.btn_on_light; }

        void buttons(int max) {
            int[] ids = {R.id.b1, R.id.b2, R.id.b3};
            int shown = 0;
            for (int i = 0; i < 3; i++) {
                if (i < k.buttons.length && i < max && k.buttons[i] != null) {
                    Card.Btn b = k.buttons[i];
                    v.setViewVisibility(ids[i], View.VISIBLE);
                    v.setTextViewText(ids[i], b.label);
                    v.setTextColor(ids[i], b.on ? 0xFF16161A : bg.text);
                    v.setInt(ids[i], "setBackgroundResource", b.on ? R.drawable.btn_accent : pill());
                    v.setOnClickPendingIntent(ids[i], b.open != null ? open(c, b.open, wid, 40 + i) : act(c, wid, k.kind, b.act, b.arg));
                    shown++;
                } else {
                    v.setViewVisibility(ids[i], View.GONE);
                }
            }
            v.setViewVisibility(R.id.btns, shown > 0 ? View.VISIBLE : View.GONE);
        }

        float vsz(float s, float m, float l) {
            float base = size == S ? s : size == L ? l : m;
            int len = k.value == null ? 0 : k.value.length();
            if (size == S && len > 6) base *= len > 9 ? 0.62f : 0.76f;
            else if (size != S && len > 10) base *= 0.75f;
            return k.valueSp > 0 ? k.valueSp * (size == S ? 0.85f : size == L ? 1.2f : 1f) : base;
        }

        void value() {
            header();
            icon(R.id.icon, k.icon, Card.TEXT);
            image(R.id.art, k.art);
            text(R.id.value, k.value, k.valueRole);
            sp(R.id.value, vsz(34, 40, 54));
            text(R.id.unit, k.unit, Card.DIM);
            if (!bigChrono(vsz(34, 40, 54))) chrono();
            text(R.id.sub, k.sub, k.subRole);
            if (k.subSp > 0) sp(R.id.sub, k.subSp);
            else sp(R.id.sub, size == S ? 12.5f : size == L ? 15 : 13.5f);
            // маленьким размерам не хватает высоты: с кнопками ужимаем подпись и прячем низ
            boolean hasB = k.buttons.length > 0, hasSub = k.sub != null && k.sub.length() > 0;
            boolean tight = hasB && (size == S || (size == M && (k.chart != null || k.progress >= 0 || (k.foot != null && k.foot.length() > 0))));
            v.setInt(R.id.sub, "setMaxLines", size == L ? 4 : tight ? 1 : 2);
            if (tight && size == M && k.progress >= 0) { sp(R.id.value, vsz(34, 40, 54) * 0.78f); sp(R.id.cbig, vsz(34, 40, 54) * 0.78f); }
            if (k.chart != null && size != S) image(R.id.chart, k.chart); else v.setViewVisibility(R.id.chart, View.GONE);
            bar();
            text(R.id.foot, tight && hasSub ? null : k.foot, k.footRole);
            v.setInt(R.id.foot, "setMaxLines", size == L ? 3 : 1);
            buttons(size == S ? 2 : 3);
        }

        void list() {
            header();
            text(R.id.sub, k.sub, k.subRole);
            chrono();
            boolean hasB = k.buttons.length > 0, hasF = k.foot != null && k.foot.length() > 0;
            int max = size == S ? (hasB ? 2 : 3) : size == M ? (hasB && hasF ? 2 : hasB || hasF ? 3 : 4) : (hasB && hasF ? 6 : hasB || hasF ? 7 : 8);
            if (k.sub != null && size != L) max = Math.max(1, max - 1);
            if (k.chronoFmt != null && size != L) max = Math.max(1, max - 1);
            // строка «+ ещё N» тоже занимает место
            if (k.rows.length > max && !hasF && max > 1) max--;
            if (k.maxRows > 0 && size != L) max = k.maxRows;
            for (int i = 0; i < 8; i++) {
                int row = id(c, "r" + i);
                if (i >= k.rows.length || i >= max) { v.setViewVisibility(row, View.GONE); continue; }
                Card.Row r = k.rows[i];
                v.setViewVisibility(row, View.VISIBLE);
                int m = id(c, "rm" + i), t = id(c, "rt" + i), rr = id(c, "rr" + i), ri = id(c, "ri" + i);
                if (r.mark == null) v.setViewVisibility(m, View.GONE); else { v.setViewVisibility(m, View.VISIBLE); textAlways(m, r.mark, r.markRole); }
                icon(ri, r.icon, r.textRole);
                textAlways(t, r.text, r.textRole);
                text(rr, r.right, r.rightRole);
                float fs = size == L ? 15 : size == S ? 13 : 14;
                sp(t, fs);
                if (r.open != null) v.setOnClickPendingIntent(row, open(c, r.open, wid, i));
                else if (r.act != null) v.setOnClickPendingIntent(row, act(c, wid, k.kind, r.act, r.arg));
            }
            String more = k.rows.length > max ? "+ ещё " + (k.rows.length - max) : null;
            CharSequence foot = k.foot;
            if (more != null) foot = foot == null ? more : more + "  ·  " + foot;
            text(R.id.foot, foot, k.footRole);
            buttons(size == S ? 2 : 3);
        }

        void text() {
            header();
            if (k.pic != null) {
                image(R.id.pic, k.pic);
                v.setViewVisibility(R.id.sp, View.GONE);
            } else {
                v.setViewVisibility(R.id.pic, View.GONE);
                v.setViewVisibility(R.id.sp, View.VISIBLE);
            }
            text(R.id.body, k.body, k.bodyRole);
            float bs = k.bodySp > 0 ? k.bodySp : 20;
            int len = k.body == null ? 0 : k.body.length();
            if (len > 90) bs *= 0.8f; else if (len > 50) bs *= 0.9f;
            sp(R.id.body, size == S ? bs * 0.72f : size == L ? bs * 1.15f : bs * 0.92f);
            v.setInt(R.id.body, "setMaxLines", size == S ? 5 : size == M ? 4 : 10);
            text(R.id.sub, k.sub, k.subRole);
            sp(R.id.sub, size == S ? 11.5f : size == L ? 14 : 12.5f);
            boolean tight = k.buttons.length > 0 && size != L && k.sub != null && k.sub.length() > 0;
            v.setInt(R.id.sub, "setMaxLines", size == L ? 5 : tight ? 1 : 2);
            if (tight) v.setInt(R.id.body, "setMaxLines", size == S ? 3 : 2);
            text(R.id.foot, tight ? null : k.foot, k.footRole);
            buttons(size == S ? 2 : 3);
        }

        void grid() {
            header();
            text(R.id.sub, k.sub, k.subRole);
            if (k.gridHead == null) v.setViewVisibility(R.id.ghead, View.GONE);
            else for (int col = 0; col < 7; col++) textAlways(id(c, "gh" + col), k.gridHead[col], Card.DIM);
            int dot = bg.light ? R.drawable.dot_on_dark : R.drawable.dot_on_light;
            int ring = bg.light ? R.drawable.ring_on_dark : R.drawable.ring_on_light;
            for (int r = 0; r < 6; r++) {
                v.setViewVisibility(id(c, "gr" + r), r < k.gridRows ? View.VISIBLE : View.GONE);
                for (int col = 0; col < 7; col++) {
                    int i = r * 7 + col, cid = id(c, "g" + r + "_" + col);
                    String s = k.cells[i];
                    textAlways(cid, s == null ? "" : s, k.cellRole[i]);
                    sp(cid, size == S ? 11 : size == L ? 14 : 12);
                    int b = k.cellBg[i];
                    int res = b == 1 ? dot : b == 2 ? ring : b == 3 ? R.drawable.dot_accent : 0;
                    v.setInt(cid, "setBackgroundResource", res);
                    if (b == 3) v.setTextColor(cid, 0xFF16161A);
                    if (k.cellAct[i] != null) v.setOnClickPendingIntent(cid, act(c, wid, k.kind, k.cellAct[i], k.cellArg[i] != null ? k.cellArg[i] : String.valueOf(i)));
                }
            }
            text(R.id.foot, k.foot, k.footRole);
            buttons(size == S ? 1 : 3);
        }

        void clock() {
            textAlways(R.id.title, k.title, Card.DIM);
            v.setTextColor(R.id.clock, bg.text);
            v.setTextColor(R.id.date, bg.dim);
            v.setTextViewTextSize(R.id.clock, TypedValue.COMPLEX_UNIT_SP, size == S ? 46 : size == L ? 96 : 70);
            text(R.id.sub, k.sub, k.subRole);
        }

        void world() {
            textAlways(R.id.title, size == W ? "" : k.title, Card.DIM);
            if (size == W) v.setViewVisibility(R.id.title, View.GONE);
            for (int i = 0; i < 3; i++) {
                int col = id(c, "w" + i);
                if (k.tz[i] == null) { v.setViewVisibility(col, View.GONE); continue; }
                v.setViewVisibility(col, View.VISIBLE);
                textAlways(id(c, "wn" + i), k.tzName[i], i == 2 ? Card.ACCENT : Card.DIM);
                int clock = id(c, "wc" + i);
                v.setString(clock, "setTimeZone", k.tz[i]);
                v.setTextColor(clock, bg.text);
                v.setTextViewTextSize(clock, TypedValue.COMPLEX_UNIT_SP, size == S ? 20 : size == W ? 24 : size == L ? 40 : 32);
                textAlways(id(c, "wd" + i), k.tzNote[i], Card.DIM);
            }
        }

        void analog() {
            text(R.id.sub, size == W ? null : k.sub, Card.DIM);
        }

        void image() {
            header();
            boolean has = k.image != null && Img.exists(c, k.image);
            if (has && k.imageIsPhoto) {
                image(R.id.photo, k.image);
                v.setViewVisibility(R.id.scrim, View.VISIBLE);
                v.setViewVisibility(R.id.pic, View.GONE);
                v.setViewVisibility(R.id.bg, View.GONE);
            } else {
                v.setViewVisibility(R.id.photo, View.GONE);
                v.setViewVisibility(R.id.scrim, View.GONE);
                if (has) image(R.id.pic, k.image); else v.setViewVisibility(R.id.pic, View.GONE);
            }
            v.setViewVisibility(R.id.sp, has && !k.imageIsPhoto ? View.GONE : View.VISIBLE);
            if (has && k.imageIsPhoto) v.setViewVisibility(R.id.pic, View.GONE);
            text(R.id.value, k.value, Card.TEXT);
            v.setTextViewTextSize(R.id.value, TypedValue.COMPLEX_UNIT_SP, size == S ? 14 : size == L ? 21 : 17);
            text(R.id.sub, k.sub, k.subRole == Card.DIM ? Card.TEXT : k.subRole);
            buttons(size == S ? 1 : 3);
        }

        void keys() {
            header();
            text(R.id.sub, k.sub, k.subRole);
            int n = Math.min(6, k.buttons.length);
            int perRow = n <= 3 ? n : (n + 1) / 2;
            if (size == S && n > 4) n = 4;
            if (size == S) perRow = n <= 2 ? n : 2;
            int circle = bg.light ? R.drawable.key_on_dark : R.drawable.key_on_light;
            for (int r = 0; r < 2; r++) v.setViewVisibility(id(c, "kr" + r), r * 3 < 6 && (r == 0 || n > perRow) ? View.VISIBLE : View.GONE);
            for (int i = 0; i < 6; i++) v.setViewVisibility(id(c, "k" + i), View.GONE);
            for (int i = 0; i < n; i++) {
                Card.Btn b = k.buttons[i];
                int slot = (i / perRow) * 3 + (i % perRow);
                int key = id(c, "k" + slot), kc = id(c, "kc" + slot), ki = id(c, "ki" + slot), kt = id(c, "kt" + slot), kl = id(c, "kl" + slot);
                v.setViewVisibility(key, View.VISIBLE);
                v.setInt(kc, "setBackgroundResource", b.on ? R.drawable.key_accent : circle);
                int ic = b.icon == null ? 0 : drawable(c, b.icon);
                if (ic != 0) {
                    v.setViewVisibility(ki, View.VISIBLE); v.setViewVisibility(kt, View.GONE);
                    v.setImageViewResource(ki, ic);
                    v.setInt(ki, "setColorFilter", b.on ? 0xFF16161A : bg.text);
                } else {
                    v.setViewVisibility(ki, View.GONE); v.setViewVisibility(kt, View.VISIBLE);
                    String ini = b.icon != null && b.icon.startsWith("@") ? b.icon.substring(1) : initials(b.label);
                    v.setTextViewText(kt, ini);
                    v.setTextColor(kt, b.on ? 0xFF16161A : bg.text);
                }
                textAlways(kl, b.label, Card.TEXT);
                PendingIntent pi = b.open != null ? open(c, b.open, wid, 20 + i) : act(c, wid, k.kind, b.act, b.arg);
                v.setOnClickPendingIntent(key, pi);
            }
        }

        void ttt() {
            header();
            int cell = bg.light ? R.drawable.cell_on_dark : R.drawable.cell_on_light;
            for (int i = 0; i < 9; i++) {
                int id = id(c, "t" + i);
                String s = k.tcells[i] == null ? "" : k.tcells[i];
                v.setTextViewText(id, s);
                v.setTextColor(id, "X".equals(s) || "×".equals(s) ? bg.text : bg.accent);
                v.setInt(id, "setBackgroundResource", cell);
                v.setTextViewTextSize(id, TypedValue.COMPLEX_UNIT_SP, size == S ? 22 : size == L ? 40 : 28);
                v.setOnClickPendingIntent(id, act(c, wid, k.kind, "cell", String.valueOf(i)));
            }
            textAlways(R.id.sub, k.sub, k.subRole);
            v.setTextColor(R.id.b1, bg.text);
            v.setInt(R.id.b1, "setBackgroundResource", pill());
            v.setOnClickPendingIntent(R.id.b1, act(c, wid, k.kind, "reset", ""));
        }

        void pad() {
            textAlways(R.id.sub, k.sub, Card.DIM);
            textAlways(R.id.value, k.value, Card.TEXT);
            float vs = size == S ? 22 : size == L ? 40 : 24;
            int len = k.value == null ? 0 : k.value.length();
            if (len > 9) vs *= Math.max(0.5f, 9f / len);
            v.setTextViewTextSize(R.id.value, TypedValue.COMPLEX_UNIT_SP, vs);
            if (size == M) v.setViewVisibility(R.id.sub, View.GONE);
            int cell = bg.light ? R.drawable.cell_on_dark : R.drawable.cell_on_light;
            String keys = "C⌫%÷789×456−123+±0,=";
            for (int i = 0; i < 20; i++) {
                int id = id(c, "p" + i);
                boolean op = i % 4 == 3 || i < 3;
                v.setTextColor(id, i == 19 ? 0xFF16161A : op ? bg.accent : bg.text);
                v.setInt(id, "setBackgroundResource", i == 19 ? R.drawable.cell_accent : cell);
                v.setTextViewTextSize(id, TypedValue.COMPLEX_UNIT_SP, size == S ? 13 : size == L ? 22 : 13);
                v.setOnClickPendingIntent(id, act(c, wid, k.kind, "key", String.valueOf(keys.charAt(i))));
            }
        }

        void strip() {
            CharSequence title = k.title + (k.meta != null && k.meta.length() > 0 ? " · " + k.meta : "");
            textAlways(R.id.title, title, Card.DIM);
            CharSequence val = k.value, sub = k.sub, unit = k.unit;
            int valRole = k.valueRole;
            if (k.arch.equals("clock")) {
                v.setViewVisibility(R.id.value, View.GONE);
                v.setViewVisibility(R.id.clock, View.VISIBLE);
                v.setTextColor(R.id.clock, bg.text);
                unit = null;
            } else {
                v.setViewVisibility(R.id.clock, View.GONE);
                if (val == null && k.rows.length > 0) { val = k.rows[0].text; if (sub == null) sub = k.rows[0].right; valRole = Card.TEXT; }
                if (val == null && k.body != null) { val = k.body; }
                if (val == null) val = "";
            }
            if (!k.arch.equals("clock")) {
                text(R.id.value, val, valRole);
                sp(R.id.value, val.length() > 14 ? 15 : val.length() > 8 ? 18 : 22);
            }
            text(R.id.unit, unit, Card.DIM);
            text(R.id.sub, sub, k.subRole);
            icon(R.id.icon, k.icon, Card.TEXT);
            String art = k.art != null ? k.art : (k.arch.equals("image") ? k.image : null);
            image(R.id.art, art);
            if (!k.arch.equals("clock") && !bigChrono(22)) chrono();
            else if (k.arch.equals("clock")) v.setViewVisibility(R.id.chrono, View.GONE);
            int[] ids = {R.id.b1, R.id.b2};
            for (int i = 0; i < 2; i++) {
                if (i < k.buttons.length && k.buttons[i] != null) {
                    Card.Btn b = k.buttons[i];
                    v.setViewVisibility(ids[i], View.VISIBLE);
                    v.setTextViewText(ids[i], b.label.length() > 12 ? b.label.substring(0, 11) + "…" : b.label);
                    v.setTextColor(ids[i], b.on ? 0xFF16161A : bg.text);
                    v.setInt(ids[i], "setBackgroundResource", b.on ? R.drawable.btn_accent : pill());
                    v.setOnClickPendingIntent(ids[i], b.open != null ? open(c, b.open, wid, 40 + i) : act(c, wid, k.kind, b.act, b.arg));
                } else v.setViewVisibility(ids[i], View.GONE);
            }
        }
    }

    static String initials(String s) {
        if (s == null || s.isEmpty()) return "?";
        String[] p = s.trim().split("\\s+");
        String a = p[0].substring(0, 1);
        if (p.length > 1 && !p[1].isEmpty()) a += p[1].substring(0, 1);
        return a.toUpperCase();
    }

    private Cards() {}
}
