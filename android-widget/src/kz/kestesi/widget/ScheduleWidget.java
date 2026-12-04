package kz.kestesi.widget;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Typeface;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.text.SpannableString;
import android.text.Spanned;
import android.text.style.StyleSpan;
import android.view.View;
import android.widget.RemoteViews;

import java.util.Calendar;

/**
 * Прозрачный виджет рабочего стола.
 * Перерисовывается ровно в моменты смены урока/перемены/дня,
 * а «сколько осталось» тикает сам (Chronometer в режиме обратного отсчёта).
 */
public class ScheduleWidget extends AppWidgetProvider {

    static final String ACTION_TICK = "kz.kestesi.widget.TICK";

    static final int C_TEXT   = 0xFFFFFFFF;
    static final int C_DIM    = 0x8CFFFFFF;
    static final int C_ACCENT = 0xFFFFC94A;
    static final int C_NEXT   = 0xFF9AD8FF;

    private static final int[] ROW  = {R.id.row1, R.id.row2, R.id.row3, R.id.row4, R.id.row5, R.id.row6, R.id.row7};
    private static final int[] NUM  = {R.id.num1, R.id.num2, R.id.num3, R.id.num4, R.id.num5, R.id.num6, R.id.num7};
    private static final int[] TIME = {R.id.time1, R.id.time2, R.id.time3, R.id.time4, R.id.time5, R.id.time6, R.id.time7};
    private static final int[] SUBJ = {R.id.subj1, R.id.subj2, R.id.subj3, R.id.subj4, R.id.subj5, R.id.subj6, R.id.subj7};

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) {
        updateAll(ctx);
    }

    @Override
    public void onAppWidgetOptionsChanged(Context ctx, AppWidgetManager mgr, int id, Bundle opts) {
        updateAll(ctx);
    }

    @Override
    public void onDisabled(Context ctx) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        am.cancel(tickIntent(ctx));
    }

    @Override
    public void onReceive(Context ctx, Intent intent) {
        super.onReceive(ctx, intent);
        String a = intent.getAction();
        if (ACTION_TICK.equals(a)
                || Intent.ACTION_TIME_CHANGED.equals(a)
                || Intent.ACTION_TIMEZONE_CHANGED.equals(a)
                || Intent.ACTION_BOOT_COMPLETED.equals(a)
                || Intent.ACTION_MY_PACKAGE_REPLACED.equals(a)) {
            updateAll(ctx);
        }
    }

    static void updateAll(Context ctx) {
        AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
        int[] ids = mgr.getAppWidgetIds(new ComponentName(ctx, ScheduleWidget.class));
        if (ids == null || ids.length == 0) return;

        Schedule.State st = Schedule.compute(Calendar.getInstance());
        mgr.updateAppWidget(ids, build(ctx, st));
        scheduleNext(ctx, st.nextUpdate);
    }

    static RemoteViews build(Context ctx, Schedule.State st) {
        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget);

        v.setTextViewText(R.id.header, st.header);
        v.setTextViewText(R.id.cls, Schedule.CLASS_NAME);
        v.setTextViewText(R.id.big, st.big);

        int statusColor = st.accent ? C_ACCENT : C_NEXT;
        if (st.countdownFormat != null) {
            long base = SystemClock.elapsedRealtime() + (st.countdownTarget - System.currentTimeMillis());
            v.setChronometer(R.id.chrono, base, st.countdownFormat, true);
            v.setChronometerCountDown(R.id.chrono, true);
            v.setTextColor(R.id.chrono, statusColor);
            v.setViewVisibility(R.id.chrono, View.VISIBLE);
            v.setViewVisibility(R.id.small, View.GONE);
        } else {
            v.setChronometer(R.id.chrono, SystemClock.elapsedRealtime(), null, false);
            v.setTextViewText(R.id.small, st.small);
            v.setTextColor(R.id.small, statusColor);
            v.setViewVisibility(R.id.small, View.VISIBLE);
            v.setViewVisibility(R.id.chrono, View.GONE);
        }

        v.setProgressBar(R.id.progress, 1000, Math.max(0, st.progress), false);

        for (int i = 0; i < Schedule.MAX_ROWS; i++) {
            if (i >= st.rows.length) {
                v.setViewVisibility(ROW[i], View.GONE);
                continue;
            }
            Schedule.Row r = st.rows[i];
            int c = r.state == Schedule.PAST ? C_DIM
                  : r.state == Schedule.NOW  ? C_ACCENT
                  : r.state == Schedule.NEXT ? C_NEXT
                  : C_TEXT;
            v.setViewVisibility(ROW[i], View.VISIBLE);
            v.setTextViewText(NUM[i], String.valueOf(r.n));
            v.setTextViewText(TIME[i], r.time);
            CharSequence subj = r.subject;
            if (r.state == Schedule.NOW) {
                SpannableString s = new SpannableString(r.subject + "  ●");
                s.setSpan(new StyleSpan(Typeface.BOLD), 0, s.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
                subj = s;
            }
            v.setTextViewText(SUBJ[i], subj);
            v.setTextColor(NUM[i], c);
            v.setTextColor(TIME[i], c);
            v.setTextColor(SUBJ[i], c);
        }

        Intent open = new Intent(ctx, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        v.setOnClickPendingIntent(R.id.root, PendingIntent.getActivity(ctx, 0, open,
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
        return v;
    }

    /** Будильник без пробуждения: если экран выключен, обновится при включении. */
    private static void scheduleNext(Context ctx, long when) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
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
        return PendingIntent.getBroadcast(ctx, 1, i,
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }
}
