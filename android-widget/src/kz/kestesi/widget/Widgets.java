package kz.kestesi.widget;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.res.ColorStateList;
import android.graphics.Typeface;
import android.os.Build;
import android.os.SystemClock;
import android.text.SpannableString;
import android.text.Spanned;
import android.text.style.StyleSpan;
import android.view.View;
import android.widget.RemoteViews;

import java.util.Calendar;

/** Каталог видов виджетов, их отрисовка, фоны и будильник обновления. */
final class Widgets {

    static final String ACTION_TICK = "kz.kestesi.widget.TICK";

    // ── Виды виджетов ───────────────────────────────────────────
    static final class Type {
        final String key, name, desc, defBg, size;
        final Class<?> cls;
        final int layoutS, layoutP, wDp, hDp;

        Type(String key, Class<?> cls, String name, String desc, String size, String defBg,
             int layoutS, int layoutP, int wDp, int hDp) {
            this.key = key; this.cls = cls; this.name = name; this.desc = desc; this.size = size;
            this.defBg = defBg; this.layoutS = layoutS; this.layoutP = layoutP; this.wDp = wDp; this.hDp = hDp;
        }
    }

    static final Type[] TYPES = {
        new Type("day", ScheduleWidget.class, "Расписание на день", "Все уроки сегодня, текущий урок и отсчёт до звонка",
                "4×4", "clear", R.layout.w_day_s, R.layout.w_day_p, 300, 290),
        new Type("now", NowWidget.class, "Сейчас", "Текущий урок крупно и сколько осталось",
                "2×2", "glass_dark", R.layout.w_now_s, R.layout.w_now_p, 170, 170),
        new Type("line", LineWidget.class, "Строка", "Урок и следующий урок в одну строку",
                "4×1", "glass_dark", R.layout.w_line_s, R.layout.w_line_p, 320, 70),
        new Type("week", WeekWidget.class, "Неделя", "Вся неделя сеткой, сегодняшний день подсвечен",
                "4×4", "paper", R.layout.w_week_s, R.layout.w_week_p, 320, 270),
        new Type("bells", BellsWidget.class, "Звонки", "Звонки на день: начало, конец и длина урока",
                "2×3", "chalk", R.layout.w_bells_s, R.layout.w_bells_p, 190, 270),
        new Type("clock", ClockWidget.class, "Часы и урок", "Большие часы, дата и текущий урок",
                "4×2", "clear", R.layout.w_clock_s, R.layout.w_clock_p, 320, 150),
        new Type("progress", ProgressWidget.class, "Прогресс дня", "Сколько уроков позади и полоса учебного дня",
                "2×2", "midnight", R.layout.w_progress_s, R.layout.w_progress_p, 170, 190),
        new Type("tomorrow", TomorrowWidget.class, "Завтра", "Уроки следующего учебного дня",
                "3×3", "grid", R.layout.w_tomorrow_s, R.layout.w_tomorrow_p, 250, 260),
        new Type("mini", MiniWidget.class, "Мини", "Только урок и таймер",
                "2×1", "ink", R.layout.w_mini_s, R.layout.w_mini_p, 170, 70),
    };

    static Type typeOf(Context ctx, int widgetId) {
        android.appwidget.AppWidgetProviderInfo info = AppWidgetManager.getInstance(ctx).getAppWidgetInfo(widgetId);
        if (info != null) {
            for (Type t : TYPES) if (t.cls.getName().equals(info.provider.getClassName())) return t;
        }
        return TYPES[0];
    }

    // ── Фоны: свой у каждого виджета ────────────────────────────
    private static SharedPreferences prefs(Context ctx) {
        return ctx.getSharedPreferences("widgets", Context.MODE_PRIVATE);
    }

    static Backgrounds.Bg bgOf(Context ctx, int widgetId, Type t) {
        return Backgrounds.byKey(prefs(ctx).getString("bg_" + widgetId, t.defBg));
    }

    static void setBg(Context ctx, int widgetId, String key) {
        prefs(ctx).edit().putString("bg_" + widgetId, key).apply();
    }

    static void forget(Context ctx, int widgetId) {
        prefs(ctx).edit().remove("bg_" + widgetId).remove("sbase_" + widgetId).apply();
    }

    /**
     * Размер, до которого виджет растянули, или -1, если он в исходном размере.
     * Исходный размер запоминается при первой отрисовке: пока виджет его не меняет,
     * остаётся родной дизайн; потянули за рамку — перестраиваемся под новый размер.
     */
    static int resized(Context ctx, int widgetId, boolean remember) {
        int now = Cards.measured(ctx, widgetId);
        if (now < 0) return -1;
        SharedPreferences p = prefs(ctx);
        int base = p.getInt("sbase_" + widgetId, -1);
        if (base < 0) {
            if (remember) p.edit().putInt("sbase_" + widgetId, now).apply();
            return -1;
        }
        return now == base ? -1 : now;
    }

    private static boolean fitsAsIs(Context ctx, RemoteViews v, int[] dm) {
        try {
            float d = ctx.getResources().getDisplayMetrics().density;
            android.view.View root = v.apply(ctx, new android.widget.FrameLayout(ctx));
            return Fit.check(root, Math.round(dm[0] * d), Math.round(dm[1] * d), false).ok();
        } catch (Throwable e) {
            return true;
        }
    }

    static String sizeLabel(Context ctx, int widgetId, Type t) {
        int r = resized(ctx, widgetId, false);
        return r < 0 ? t.size : Cards.SIZE_NAMES[r] + ", растянут";
    }

    static int[] idsOf(Context ctx, Type t) {
        int[] ids = AppWidgetManager.getInstance(ctx).getAppWidgetIds(new ComponentName(ctx, t.cls));
        return ids == null ? new int[0] : ids;
    }

    // ── Обновление ──────────────────────────────────────────────
    static void updateAll(Context ctx) {
        AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
        Calendar now = Calendar.getInstance();
        Schedule.State st = Schedule.compute(now);
        Schedule.State tm = Schedule.nextDay(now);
        boolean any = false;
        for (Type t : TYPES) {
            for (int id : idsOf(ctx, t)) {
                int cls = resized(ctx, id, true);
                int[] dm = Cards.dims(ctx, id);
                RemoteViews v = null;
                if (cls < 0) {
                    v = build(ctx, t, bgOf(ctx, id, t), st, tm);
                    // родной дизайн — только если он целиком помещается в настоящий размер
                    if (dm != null && !fitsAsIs(ctx, v, dm)) { v = null; cls = Cards.measured(ctx, id); }
                }
                if (v == null) {
                    // растянули или родной не влез: тот же вид из карточной системы, подогнанный под размер
                    try {
                        Kinds.Kind k = KSchedule.kindFor(t.key);
                        v = Cards.renderFit(ctx, Kinds.build(ctx, k, cls, id), bgOf(ctx, id, t), cls, id, dm[0], dm[1]);
                    } catch (Exception e) {
                        android.util.Log.w("Widgets", "resized " + id, e);
                        v = build(ctx, t, bgOf(ctx, id, t), st, tm);
                    }
                }
                mgr.updateAppWidget(id, v);
                any = true;
            }
        }
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (any) scheduleNext(ctx, am, st.nextUpdate);
        else am.cancel(tickIntent(ctx));
    }

    static RemoteViews build(Context ctx, Type t, Backgrounds.Bg bg, Schedule.State st, Schedule.State tm) {
        RemoteViews v = new RemoteViews(ctx.getPackageName(), bg.shadow ? t.layoutS : t.layoutP);
        Cards.applyBg(ctx, v, bg);
        Ids ids = Ids.get(ctx);
        switch (t.key) {
            case "day":      day(v, bg, st, ids); break;
            case "now":      now(v, bg, st); break;
            case "line":     line(v, bg, st); break;
            case "week":     week(v, bg, st, ids); break;
            case "bells":    bells(v, bg, st, ids); break;
            case "clock":    clock(v, bg, st); break;
            case "progress": progress(v, bg, st); break;
            case "tomorrow": tomorrow(v, bg, tm, ids); break;
            case "mini":     text(v, R.id.big, st.big, bg.text); status(v, bg, st); break;
        }
        Intent open = new Intent(ctx, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        v.setOnClickPendingIntent(R.id.root, PendingIntent.getActivity(ctx, 0, open,
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
        return v;
    }

    // ── Виды ────────────────────────────────────────────────────
    private static void day(RemoteViews v, Backgrounds.Bg bg, Schedule.State st, Ids ids) {
        header(v, bg, st.header, Schedule.CLASS_NAME);
        text(v, R.id.big, st.big, bg.text);
        status(v, bg, st);
        bar(v, R.id.progress, bg, st.progress);
        rows(v, bg, st, ids, false);
    }

    private static void now(RemoteViews v, Backgrounds.Bg bg, Schedule.State st) {
        header(v, bg, shortHeader(st), Schedule.CLASS_NAME);
        text(v, R.id.big, st.big, bg.text);
        status(v, bg, st, true);
        bar(v, R.id.progress, bg, st.progress);
        String[] l = Schedule.LESSONS[st.dow];
        String[][] tt = Schedule.times(st.dow);
        String next;
        if (st.cur >= 0) {
            next = st.cur + 1 < l.length ? "→ " + l[st.cur + 1] + " · " + tt[st.cur + 1][0] : "Соңғы сабақ";
        } else {
            int i = Math.max(0, st.nxt);
            next = (i + 1) + "-сабақ · " + tt[i][0] + "–" + tt[i][1];
        }
        text(v, R.id.next, next, bg.next);
    }

    private static void line(RemoteViews v, Backgrounds.Bg bg, Schedule.State st) {
        text(v, R.id.big, st.big, bg.text);
        status(v, bg, st);
        String[] l = Schedule.LESSONS[st.dow];
        String[][] tt = Schedule.times(st.dow);
        int f = st.cur >= 0 ? st.cur : Math.max(0, st.nxt);
        text(v, R.id.nextlbl, "Келесі", bg.dim);
        text(v, R.id.next, f + 1 < l.length ? l[f + 1] + " · " + tt[f + 1][0] : "соңғы сабақ", bg.next);
    }

    private static void week(RemoteViews v, Backgrounds.Bg bg, Schedule.State st, Ids ids) {
        header(v, bg, "Апта", Schedule.CLASS_NAME);
        int today = Calendar.getInstance().get(Calendar.DAY_OF_WEEK);
        for (int d = 0; d < 5; d++) {
            int dow = Calendar.MONDAY + d;
            boolean focus = dow == st.dow;
            text(v, ids.wkh[d], Schedule.DAY_SHORT[dow], focus ? bg.accent : bg.dim);
            String[] l = Schedule.LESSONS[dow];
            // прошедшие дни этой недели (в выходные — неделя начинается заново)
            boolean pastDay = Schedule.isSchoolDay(today) && (dow < today || (dow == today && st.offset > 0));
            for (int r = 0; r < 7; r++) {
                if (r >= l.length) { text(v, ids.wk[d][r], "", bg.dim); continue; }
                int c = pastDay ? bg.dim : bg.text;
                CharSequence s = Schedule.shortName(l[r]);
                if (focus && st.offset == 0) {
                    int state = st.rows[r].state;
                    c = colorFor(bg, state);
                    if (state == Schedule.NOW) s = bold(s.toString());
                }
                text(v, ids.wk[d][r], s, c);
            }
        }
    }

    private static void bells(RemoteViews v, Backgrounds.Bg bg, Schedule.State st, Ids ids) {
        header(v, bg, "Қоңыраулар", Schedule.DAY_SHORT[st.dow]);
        String[][] tt = Schedule.times(st.dow);
        for (int i = 0; i < Schedule.MAX_ROWS; i++) {
            if (i >= st.rows.length) { v.setViewVisibility(ids.row[i], View.GONE); continue; }
            v.setViewVisibility(ids.row[i], View.VISIBLE);
            int c = st.offset == 0 ? colorFor(bg, st.rows[i].state) : (i == 0 ? bg.next : bg.text);
            int mins = Schedule.toMin(tt[i][1]) - Schedule.toMin(tt[i][0]);
            text(v, ids.num[i], String.valueOf(i + 1), c);
            CharSequence time = tt[i][0] + " – " + tt[i][1];
            if (st.offset == 0 && st.rows[i].state == Schedule.NOW) time = bold(time.toString());
            text(v, ids.time[i], time, c);
            text(v, ids.dur[i], mins + "′", mins != 40 ? bg.accent : bg.dim);
        }
    }

    private static void clock(RemoteViews v, Backgrounds.Bg bg, Schedule.State st) {
        v.setTextColor(R.id.clock, bg.text);
        v.setTextColor(R.id.date, bg.dim);
        text(v, R.id.big, st.big, bg.text);
        status(v, bg, st);
    }

    private static void progress(RemoteViews v, Backgrounds.Bg bg, Schedule.State st) {
        header(v, bg, shortHeader(st), "");
        text(v, R.id.count, String.valueOf(st.offset == 0 ? st.done : 0), bg.text);
        text(v, R.id.total, "/" + st.rows.length, bg.dim);
        text(v, R.id.big, st.big, bg.text);
        status(v, bg, st, true);
        bar(v, R.id.progress, bg, st.offset == 0 ? st.dayProgress : 0);
        text(v, R.id.range, st.dayStart + " → " + st.dayEnd, bg.dim);
    }

    private static void tomorrow(RemoteViews v, Backgrounds.Bg bg, Schedule.State tm, Ids ids) {
        header(v, bg, tm.header, Schedule.CLASS_NAME);
        String[][] tt = Schedule.times(tm.dow);
        for (int i = 0; i < Schedule.MAX_ROWS; i++) {
            if (i >= tm.rows.length) { v.setViewVisibility(ids.row[i], View.GONE); continue; }
            v.setViewVisibility(ids.row[i], View.VISIBLE);
            int c = i == 0 ? bg.next : bg.text;
            text(v, ids.num[i], String.valueOf(i + 1), bg.dim);
            text(v, ids.time[i], tt[i][0], i == 0 ? bg.next : bg.dim);
            text(v, ids.subj[i], tm.rows[i].subject, c);
        }
    }

    // ── Общие куски ─────────────────────────────────────────────
    private static void header(RemoteViews v, Backgrounds.Bg bg, String left, String right) {
        text(v, R.id.header, left, bg.dim);
        text(v, R.id.cls, right, bg.dim);
    }

    private static void rows(RemoteViews v, Backgrounds.Bg bg, Schedule.State st, Ids ids, boolean startOnly) {
        for (int i = 0; i < Schedule.MAX_ROWS; i++) {
            if (i >= st.rows.length) { v.setViewVisibility(ids.row[i], View.GONE); continue; }
            Schedule.Row r = st.rows[i];
            int c = colorFor(bg, r.state);
            v.setViewVisibility(ids.row[i], View.VISIBLE);
            text(v, ids.num[i], String.valueOf(r.n), c);
            text(v, ids.time[i], startOnly ? r.time.substring(0, 5) : r.time, c);
            text(v, ids.subj[i], r.state == Schedule.NOW ? bold(r.subject + "  ●") : r.subject, c);
        }
    }

    private static int colorFor(Backgrounds.Bg bg, int state) {
        switch (state) {
            case Schedule.PAST: return bg.dim;
            case Schedule.NOW:  return bg.accent;
            case Schedule.NEXT: return bg.next;
            default:            return bg.text;
        }
    }

    private static String shortHeader(Schedule.State st) {
        String d = Schedule.DAY_SHORT[st.dow];
        return st.offset == 0 ? "Бүгін · " + d : st.offset == 1 ? "Ертең · " + d : Schedule.DAY_NAMES[st.dow];
    }

    private static void status(RemoteViews v, Backgrounds.Bg bg, Schedule.State st) {
        status(v, bg, st, false);
    }

    /** Строка состояния: живой обратный отсчёт или обычный текст. compact — для маленьких виджетов. */
    private static void status(RemoteViews v, Backgrounds.Bg bg, Schedule.State st, boolean compact) {
        int c = st.accent ? bg.accent : bg.next;
        if (st.countdownFormat != null) {
            long base = SystemClock.elapsedRealtime() + (st.countdownTarget - System.currentTimeMillis());
            v.setChronometer(R.id.chrono, base, compact ? "%s қалды" : st.countdownFormat, true);
            v.setChronometerCountDown(R.id.chrono, true);
            v.setTextColor(R.id.chrono, c);
            v.setViewVisibility(R.id.chrono, View.VISIBLE);
            v.setViewVisibility(R.id.small, View.GONE);
        } else {
            v.setChronometer(R.id.chrono, SystemClock.elapsedRealtime(), null, false);
            text(v, R.id.small, compact ? st.small.replace("бірінші сабақ · ", "басталуы ") : st.small, c);
            v.setViewVisibility(R.id.small, View.VISIBLE);
            v.setViewVisibility(R.id.chrono, View.GONE);
        }
    }

    private static void bar(RemoteViews v, int id, Backgrounds.Bg bg, int value) {
        v.setProgressBar(id, 1000, Math.max(0, value), false);
        if (Build.VERSION.SDK_INT >= 31) {
            v.setColorStateList(id, "setProgressTintList", ColorStateList.valueOf(bg.accent));
            v.setColorStateList(id, "setProgressBackgroundTintList",
                    ColorStateList.valueOf((bg.text & 0x00FFFFFF) | 0x40000000));
        }
    }

    private static void text(RemoteViews v, int id, CharSequence s, int color) {
        v.setTextViewText(id, s);
        v.setTextColor(id, color);
    }

    private static CharSequence bold(String s) {
        SpannableString sp = new SpannableString(s);
        sp.setSpan(new StyleSpan(Typeface.BOLD), 0, s.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
        return sp;
    }

    /** id строк и клеток, найденные один раз. */
    static final class Ids {
        final int[] row = new int[7], num = new int[7], time = new int[7], subj = new int[7], dur = new int[7], wkh = new int[5];
        final int[][] wk = new int[5][7];
        private static Ids cached;

        static Ids get(Context ctx) {
            if (cached != null) return cached;
            Ids x = new Ids();
            android.content.res.Resources r = ctx.getResources();
            String p = ctx.getPackageName();
            for (int i = 0; i < 7; i++) {
                x.row[i] = r.getIdentifier("row" + (i + 1), "id", p);
                x.num[i] = r.getIdentifier("num" + (i + 1), "id", p);
                x.time[i] = r.getIdentifier("time" + (i + 1), "id", p);
                x.subj[i] = r.getIdentifier("subj" + (i + 1), "id", p);
                x.dur[i] = r.getIdentifier("dur" + (i + 1), "id", p);
            }
            for (int d = 0; d < 5; d++) {
                x.wkh[d] = r.getIdentifier("wkh" + d, "id", p);
                for (int i = 0; i < 7; i++) x.wk[d][i] = r.getIdentifier("wk" + d + "_" + i, "id", p);
            }
            return cached = x;
        }
    }

    // ── Будильник ───────────────────────────────────────────────
    private static void scheduleNext(Context ctx, AlarmManager am, long when) {
        PendingIntent pi = tickIntent(ctx);
        try {
            if (canExact(ctx)) am.setExact(AlarmManager.RTC, when, pi);
            else am.set(AlarmManager.RTC, when, pi);
        } catch (SecurityException e) {
            am.set(AlarmManager.RTC, when, pi);
        }
    }

    static boolean canExact(Context ctx) {
        if (Build.VERSION.SDK_INT < 31) return true;
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        return am.canScheduleExactAlarms();
    }

    private static PendingIntent tickIntent(Context ctx) {
        Intent i = new Intent(ctx, ScheduleWidget.class).setAction(ACTION_TICK);
        return PendingIntent.getBroadcast(ctx, 1, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    private Widgets() {}
}
