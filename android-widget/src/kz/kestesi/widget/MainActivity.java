package kz.kestesi.widget;

import android.app.Activity;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Intent;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowInsets;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

import java.util.Calendar;

/**
 * Экран приложения: «бумажное» расписание на неделю + кнопка добавить виджет.
 */
public class MainActivity extends Activity {

    private static final int PAPER = 0xFFF3EFE6;
    private static final int INK   = 0xFF16161A;
    private static final int MUTED = 0xFF8A857A;
    private static final int RULE  = 0xFFDCD5C7;
    private static final int AMBER = 0xFFD99A00;

    private LinearLayout content;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        Window w = getWindow();
        w.setStatusBarColor(PAPER);
        w.setNavigationBarColor(PAPER);
        w.getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR
                        | (Build.VERSION.SDK_INT >= 26 ? View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR : 0));

        ScrollView scroll = new ScrollView(this);
        scroll.setBackgroundColor(PAPER);
        scroll.setFillViewport(true);
        content = new LinearLayout(this);
        content.setOrientation(LinearLayout.VERTICAL);
        final int pad = dp(24);
        content.setPadding(pad, dp(28), pad, dp(40));
        scroll.addView(content);
        scroll.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
            @Override
            public WindowInsets onApplyWindowInsets(View v, WindowInsets in) {
                content.setPadding(pad, dp(28) + in.getSystemWindowInsetTop(),
                        pad, dp(40) + in.getSystemWindowInsetBottom());
                return in;
            }
        });
        setContentView(scroll);
    }

    @Override
    protected void onResume() {
        super.onResume();
        render();
        ScheduleWidget.updateAll(this);
    }

    private void render() {
        content.removeAllViews();
        Calendar now = Calendar.getInstance();
        Schedule.State st = Schedule.compute(now);

        // Шапка
        TextView kicker = text(Schedule.CLASS_NAME + "  ·  II кезең", 11, MUTED, "sans-serif-medium");
        kicker.setAllCaps(true);
        kicker.setLetterSpacing(0.2f);
        content.addView(kicker);

        TextView title = text("Сабақ\nкестесі", 46, INK, "serif");
        title.setLineSpacing(0, 0.92f);
        content.addView(title, margins(0, dp(10), 0, 0));

        // Сейчас
        String status;
        if (st.offset == 0 && st.progress >= 0) status = "Қазір: " + st.big;
        else if (st.offset == 0 && "Үзіліс".equals(st.big)) status = "Қазір үзіліс";
        else status = st.header + " — " + st.rows[0].subject + ", " + st.rows[0].time.substring(0, 5);
        TextView now1 = text(status, 15, INK, "sans-serif-medium");
        content.addView(now1, margins(0, dp(22), 0, 0));

        // Кнопки
        TextView add = button("Добавить виджет на экран", INK, PAPER);
        add.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) { pinWidget(); }
        });
        content.addView(add, margins(0, dp(20), 0, 0));

        if (!ScheduleWidget.canExact(this)) {
            TextView exact = button("Разрешить точное время звонков", PAPER, INK);
            GradientDrawable g = (GradientDrawable) exact.getBackground();
            g.setStroke(dp(1), INK);
            exact.setOnClickListener(new View.OnClickListener() {
                @Override public void onClick(View v) {
                    startActivity(new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM,
                            Uri.parse("package:" + getPackageName())));
                }
            });
            content.addView(exact, margins(0, dp(10), 0, 0));
        }

        TextView hint = text("Или вручную: долгое нажатие на рабочем столе → Виджеты → «Сабақ кестесі». "
                + "Фон виджета прозрачный, после уроков он сам переключится на следующий день.",
                13, MUTED, "sans-serif");
        hint.setLineSpacing(0, 1.25f);
        content.addView(hint, margins(0, dp(14), 0, 0));

        // Неделя
        int today = now.get(Calendar.DAY_OF_WEEK);
        int[] week = {Calendar.MONDAY, Calendar.TUESDAY, Calendar.WEDNESDAY, Calendar.THURSDAY, Calendar.FRIDAY};
        for (int dow : week) addDay(dow, dow == st.dow, dow == today, st);
    }

    private void addDay(int dow, boolean shown, boolean isToday, Schedule.State st) {
        LinearLayout head = new LinearLayout(this);
        head.setOrientation(LinearLayout.HORIZONTAL);
        head.setGravity(Gravity.BOTTOM);
        TextView name = text(Schedule.DAY_NAMES[dow], 26, INK, "serif");
        head.addView(name, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1));
        String note = dow == Calendar.MONDAY ? "1-сабақ 30 мин" : "40 мин";
        if (isToday) note = "бүгін · " + note;
        TextView tag = text(note, 11, shown ? AMBER : MUTED, "sans-serif-medium");
        tag.setAllCaps(true);
        tag.setLetterSpacing(0.14f);
        head.addView(tag);
        content.addView(head, margins(0, dp(40), 0, dp(8)));
        content.addView(rule(INK, 2));

        String[] lessons = Schedule.LESSONS[dow];
        String[][] t = Schedule.times(dow);
        for (int i = 0; i < lessons.length; i++) {
            LinearLayout row = new LinearLayout(this);
            row.setOrientation(LinearLayout.HORIZONTAL);
            row.setGravity(Gravity.CENTER_VERTICAL);
            row.setPadding(0, dp(11), 0, dp(11));

            int state = (shown && st.offset == 0) ? st.rows[i].state : Schedule.FUTURE;
            int accent = state == Schedule.NOW ? AMBER : MUTED;
            int ink = state == Schedule.PAST ? MUTED : state == Schedule.NOW ? AMBER : INK;
            TextView n = text(String.valueOf(i + 1), 13, accent, "sans-serif-medium");
            row.addView(n, new LinearLayout.LayoutParams(dp(24), ViewGroup.LayoutParams.WRAP_CONTENT));
            TextView tm = text(t[i][0] + "–" + t[i][1], 14, accent, "sans-serif");
            tm.setFontFeatureSettings("tnum");
            row.addView(tm, new LinearLayout.LayoutParams(dp(104), ViewGroup.LayoutParams.WRAP_CONTENT));
            TextView s = text(lessons[i], 16, ink, state == Schedule.NOW ? "sans-serif-medium" : "sans-serif");
            row.addView(s, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1));

            content.addView(row);
            content.addView(rule(RULE, 1));
        }
    }

    private void pinWidget() {
        AppWidgetManager mgr = getSystemService(AppWidgetManager.class);
        if (mgr != null && mgr.isRequestPinAppWidgetSupported()) {
            mgr.requestPinAppWidget(new ComponentName(this, ScheduleWidget.class), null, null);
        } else {
            Toast.makeText(this, "Долгое нажатие на рабочем столе → Виджеты → «Сабақ кестесі»",
                    Toast.LENGTH_LONG).show();
        }
    }

    // ── мелочи ──────────────────────────────────────────────────
    private TextView text(String s, float sp, int color, String face) {
        TextView tv = new TextView(this);
        tv.setText(s);
        tv.setTextSize(TypedValue.COMPLEX_UNIT_SP, sp);
        tv.setTextColor(color);
        tv.setTypeface(Typeface.create(face, Typeface.NORMAL));
        tv.setIncludeFontPadding(false);
        return tv;
    }

    private TextView button(String s, int bg, int fg) {
        TextView b = text(s, 15, fg, "sans-serif-medium");
        b.setGravity(Gravity.CENTER);
        b.setPadding(dp(20), dp(16), dp(20), dp(16));
        GradientDrawable g = new GradientDrawable();
        g.setColor(bg);
        g.setCornerRadius(dp(2));
        b.setBackground(g);
        b.setClickable(true);
        b.setFocusable(true);
        return b;
    }

    private View rule(int color, int heightDp) {
        View v = new View(this);
        v.setBackgroundColor(color);
        v.setLayoutParams(new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(heightDp)));
        return v;
    }

    private LinearLayout.LayoutParams margins(int l, int t, int r, int b) {
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        p.setMargins(l, t, r, b);
        return p;
    }

    private int dp(float v) {
        return Math.round(TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v,
                getResources().getDisplayMetrics()));
    }
}
