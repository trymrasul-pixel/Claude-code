package kz.kestesi.widget;

import android.app.Activity;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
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
 * Главный экран: галерея виджетов с живыми превью, «мои виджеты»
 * (сменить фон), и «бумажное» расписание на неделю.
 */
public class MainActivity extends Activity {

    private LinearLayout content;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        Window w = getWindow();
        w.setStatusBarColor(Ui.PAPER);
        w.setNavigationBarColor(Ui.PAPER);
        w.getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);

        ScrollView scroll = new ScrollView(this);
        scroll.setBackgroundColor(Ui.PAPER);
        content = new LinearLayout(this);
        content.setOrientation(LinearLayout.VERTICAL);
        final int pad = Ui.dp(this, 24);
        content.setPadding(pad, Ui.dp(this, 28), pad, Ui.dp(this, 40));
        scroll.addView(content);
        scroll.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
            @Override public WindowInsets onApplyWindowInsets(View v, WindowInsets in) {
                content.setPadding(pad, Ui.dp(MainActivity.this, 28) + in.getSystemWindowInsetTop(),
                        pad, Ui.dp(MainActivity.this, 40) + in.getSystemWindowInsetBottom());
                return in;
            }
        });
        setContentView(scroll);
    }

    @Override
    protected void onResume() {
        super.onResume();
        Widgets.updateAll(this);
        Cards.updateAll(this);
        content.post(new Runnable() { @Override public void run() { render(); } });
    }

    private void render() {
        content.removeAllViews();
        Calendar now = Calendar.getInstance();
        Schedule.State st = Schedule.compute(now);
        int width = content.getWidth() - content.getPaddingLeft() - content.getPaddingRight();
        if (width <= 0) width = getResources().getDisplayMetrics().widthPixels - Ui.dp(this, 48);

        // Шапка
        content.addView(Ui.kicker(this, Schedule.CLASS_NAME + "  ·  II кезең  ·  v3.1", Ui.MUTED));
        TextView title = Ui.text(this, "Сабақ\nкестесі", 46, Ui.INK, "serif");
        title.setLineSpacing(0, 0.92f);
        content.addView(title, Ui.margins(this, 0, 10, 0, 0));

        String status;
        if (st.offset == 0 && st.cur >= 0) status = "Қазір: " + st.big;
        else if (st.offset == 0 && st.nxt > 0) status = "Қазір үзіліс · келесі " + st.rows[st.nxt].subject;
        else status = st.header + " — " + st.rows[0].subject + ", " + st.rows[0].time.substring(0, 5);
        content.addView(Ui.text(this, status, 15, Ui.INK, "sans-serif-medium"), Ui.margins(this, 0, 22, 0, 0));

        if (!Widgets.canExact(this)) {
            TextView exact = Ui.button(this, "Разрешить точное время звонков", false);
            exact.setOnClickListener(new View.OnClickListener() {
                @Override public void onClick(View v) {
                    startActivity(new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM,
                            Uri.parse("package:" + getPackageName())));
                }
            });
            content.addView(exact, Ui.margins(this, 0, 18, 0, 0));
        }

        // Мои виджеты
        mine();

        // 100 виджетов по разделам
        categories();

        // Галерея расписания
        // любой вид — любого размера; при растягивании на экране перестраивается сам
        section("Расписание", Kinds.inCategory(Kinds.SCHEDULE).size() + " видов · 4 размера");
        TextView how = Ui.text(this, "Выберите размер под превью — 2×2, 4×1, 4×2 или 4×4. Уже стоящий виджет можно растянуть: "
                + "долгое нажатие на нём → потяните за рамку, и он перестроится под новый размер.", 13, Ui.MUTED, "sans-serif");
        how.setLineSpacing(0, 1.25f);
        content.addView(how, Ui.margins(this, 0, 4, 0, 0));
        for (Kinds.Kind k : Kinds.inCategory(Kinds.SCHEDULE)) CatalogActivity.item(this, content, k, width);

        // Неделя
        section("Неделя", "расписание 9«А»");
        int today = now.get(Calendar.DAY_OF_WEEK);
        for (int dow = Calendar.MONDAY; dow <= Calendar.FRIDAY; dow++) addDay(dow, dow == st.dow, dow == today, st);
    }

    private void section(String name, String note) {
        content.addView(Ui.rule(this, Ui.INK, 2), Ui.margins(this, 0, 44, 0, 0));
        LinearLayout head = new LinearLayout(this);
        head.setOrientation(LinearLayout.HORIZONTAL);
        head.setGravity(Gravity.BOTTOM);
        head.addView(Ui.text(this, name, 30, Ui.INK, "serif"), new LinearLayout.LayoutParams(0, -2, 1));
        head.addView(Ui.kicker(this, note, Ui.MUTED));
        content.addView(head, Ui.margins(this, 0, 14, 0, 6));
    }

    private void categories() {
        section("100 виджетов", "10 разделов");
        content.addView(Ui.rule(this, Ui.INK, 1), Ui.margins(this, 0, 8, 0, 0));
        for (int i = 0; i < Kinds.SCHEDULE; i++) {
            final int cat = i;
            LinearLayout row = new LinearLayout(this);
            row.setGravity(Gravity.CENTER_VERTICAL);
            row.setPadding(0, Ui.dp(this, 16), 0, Ui.dp(this, 16));
            TextView n = Ui.text(this, String.format(java.util.Locale.US, "%02d", i + 1), 22, Ui.AMBER, "serif");
            n.setFontFeatureSettings("tnum");
            row.addView(n, new LinearLayout.LayoutParams(Ui.dp(this, 46), -2));
            LinearLayout txt = new LinearLayout(this);
            txt.setOrientation(LinearLayout.VERTICAL);
            txt.addView(Ui.text(this, Kinds.CATEGORIES[i], 20, Ui.INK, "serif"));
            txt.addView(Ui.text(this, Kinds.CATEGORY_NOTES[i], 13, Ui.MUTED, "sans-serif"), Ui.margins(this, 0, 4, 0, 0));
            row.addView(txt, new LinearLayout.LayoutParams(0, -2, 1));
            row.addView(Ui.text(this, "→", 20, Ui.INK, "serif"));
            row.setClickable(true);
            row.setBackgroundResource(android.R.drawable.list_selector_background);
            row.setOnClickListener(new View.OnClickListener() {
                @Override public void onClick(View v) {
                    startActivity(new Intent(MainActivity.this, CatalogActivity.class).putExtra(CatalogActivity.EXTRA_CAT, cat));
                }
            });
            content.addView(row);
            content.addView(Ui.rule(this, Ui.RULE, 1));
        }
    }

    private void mine() {
        int count = Cards.allIds(this).length;
        for (Widgets.Type t : Widgets.TYPES) count += Widgets.idsOf(this, t).length;
        section("На экране", count == 0 ? "пока пусто" : count + " шт.");
        if (count == 0) {
            TextView hint = Ui.text(this, "Добавьте виджет из разделов ниже — или долгим нажатием на рабочем столе → Виджеты → «Сабақ кестесі». "
                    + "Фон меняется здесь же или долгим нажатием на сам виджет.", 13, Ui.MUTED, "sans-serif");
            hint.setLineSpacing(0, 1.25f);
            content.addView(hint, Ui.margins(this, 0, 6, 0, 0));
            return;
        }
        for (final int id : Cards.allIds(this)) {
            Kinds.Kind k = Cards.kindOf(this, id);
            LinearLayout row = new LinearLayout(this);
            row.setGravity(Gravity.CENTER_VERTICAL);
            row.setPadding(0, Ui.dp(this, 14), 0, Ui.dp(this, 14));
            LinearLayout txt = new LinearLayout(this);
            txt.setOrientation(LinearLayout.VERTICAL);
            txt.addView(Ui.text(this, k == null ? "Виджет не выбран" : k.name, 17, Ui.INK, "sans-serif"));
            txt.addView(Ui.text(this, Cards.SIZE_NAMES[Cards.sizeOf(this, id)] + " · фон: " + Cards.bgOf(this, id, k).name, 13, Ui.MUTED, "sans-serif"),
                    Ui.margins(this, 0, 4, 0, 0));
            row.addView(txt, new LinearLayout.LayoutParams(0, -2, 1));
            row.addView(Ui.kicker(this, "Настроить →", Ui.AMBER));
            row.setClickable(true);
            row.setOnClickListener(new View.OnClickListener() {
                @Override public void onClick(View v) {
                    startActivity(new Intent(MainActivity.this, CardConfigActivity.class).putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id));
                }
            });
            content.addView(row);
            content.addView(Ui.rule(this, Ui.RULE, 1));
        }
        for (Widgets.Type t : Widgets.TYPES) {
            for (final int id : Widgets.idsOf(this, t)) {
                LinearLayout row = new LinearLayout(this);
                row.setOrientation(LinearLayout.HORIZONTAL);
                row.setGravity(Gravity.CENTER_VERTICAL);
                row.setPadding(0, Ui.dp(this, 14), 0, Ui.dp(this, 14));
                LinearLayout txt = new LinearLayout(this);
                txt.setOrientation(LinearLayout.VERTICAL);
                txt.addView(Ui.text(this, t.name, 17, Ui.INK, "sans-serif"));
                txt.addView(Ui.text(this, Widgets.sizeLabel(this, id, t) + " · фон: " + Widgets.bgOf(this, id, t).name, 13, Ui.MUTED, "sans-serif"),
                        Ui.margins(this, 0, 4, 0, 0));
                row.addView(txt, new LinearLayout.LayoutParams(0, -2, 1));
                row.addView(Ui.kicker(this, "Сменить фон →", Ui.AMBER));
                row.setClickable(true);
                row.setOnClickListener(new View.OnClickListener() {
                    @Override public void onClick(View v) { openConfig(id); }
                });
                content.addView(row);
                content.addView(Ui.rule(this, Ui.RULE, 1));
            }
        }
    }

    private void gallery(final Widgets.Type t, final int index, int width) {
        android.widget.FrameLayout pv = Ui.preview(this, t, Backgrounds.byKey(t.defBg), width);
        ((LinearLayout.LayoutParams) pv.getLayoutParams()).topMargin = Ui.dp(this, 22);
        content.addView(pv);
        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setGravity(Gravity.CENTER_VERTICAL);
        LinearLayout txt = new LinearLayout(this);
        txt.setOrientation(LinearLayout.VERTICAL);
        txt.addView(Ui.kicker(this, String.format("%02d", index + 1) + "  ·  " + t.size, Ui.MUTED));
        txt.addView(Ui.text(this, t.name, 21, Ui.INK, "serif"), Ui.margins(this, 0, 6, 0, 0));
        TextView desc = Ui.text(this, t.desc, 13, Ui.MUTED, "sans-serif");
        desc.setLineSpacing(0, 1.2f);
        txt.addView(desc, Ui.margins(this, 0, 5, 0, 0));
        row.addView(txt, new LinearLayout.LayoutParams(0, -2, 1));
        TextView add = Ui.button(this, "Добавить", true);
        add.setPadding(Ui.dp(this, 16), Ui.dp(this, 11), Ui.dp(this, 16), Ui.dp(this, 11));
        add.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) { pin(t, index); }
        });
        LinearLayout.LayoutParams ap = new LinearLayout.LayoutParams(-2, -2);
        ap.setMarginStart(Ui.dp(this, 12));
        row.addView(add, ap);
        content.addView(row, Ui.margins(this, 0, 12, 0, 8));
    }

    private void pin(Widgets.Type t, int index) {
        AppWidgetManager mgr = getSystemService(AppWidgetManager.class);
        if (mgr != null && mgr.isRequestPinAppWidgetSupported()) {
            // после добавления сразу откроется выбор фона
            int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
            PendingIntent then = PendingIntent.getActivity(this, 100 + index,
                    new Intent(this, ConfigActivity.class), flags);
            mgr.requestPinAppWidget(new ComponentName(this, t.cls), null, then);
        } else {
            Toast.makeText(this, "Долгое нажатие на рабочем столе → Виджеты → «Сабақ кестесі»", Toast.LENGTH_LONG).show();
        }
    }

    private void openConfig(int id) {
        startActivity(new Intent(this, ConfigActivity.class).putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id));
    }

    // ── неделя ──────────────────────────────────────────────────
    private void addDay(int dow, boolean shown, boolean isToday, Schedule.State st) {
        LinearLayout head = new LinearLayout(this);
        head.setOrientation(LinearLayout.HORIZONTAL);
        head.setGravity(Gravity.BOTTOM);
        head.addView(Ui.text(this, Schedule.DAY_NAMES[dow], 24, Ui.INK, "serif"), new LinearLayout.LayoutParams(0, -2, 1));
        String note = dow == Calendar.MONDAY ? "1-сабақ 30 мин" : "40 мин";
        if (isToday) note = "бүгін · " + note;
        head.addView(Ui.kicker(this, note, shown ? Ui.AMBER : Ui.MUTED));
        content.addView(head, Ui.margins(this, 0, 30, 0, 8));
        content.addView(Ui.rule(this, Ui.INK, 1));

        String[] lessons = Schedule.LESSONS[dow];
        String[][] t = Schedule.times(dow);
        for (int i = 0; i < lessons.length; i++) {
            int state = (shown && st.offset == 0) ? st.rows[i].state : Schedule.FUTURE;
            int accent = state == Schedule.NOW ? Ui.AMBER : Ui.MUTED;
            int ink = state == Schedule.PAST ? Ui.MUTED : state == Schedule.NOW ? Ui.AMBER : Ui.INK;
            LinearLayout row = new LinearLayout(this);
            row.setOrientation(LinearLayout.HORIZONTAL);
            row.setGravity(Gravity.CENTER_VERTICAL);
            row.setPadding(0, Ui.dp(this, 10), 0, Ui.dp(this, 10));
            row.addView(Ui.text(this, String.valueOf(i + 1), 13, accent, "sans-serif-medium"),
                    new LinearLayout.LayoutParams(Ui.dp(this, 24), ViewGroup.LayoutParams.WRAP_CONTENT));
            TextView tm = Ui.text(this, t[i][0] + "–" + t[i][1], 14, accent, "sans-serif");
            tm.setFontFeatureSettings("tnum");
            row.addView(tm, new LinearLayout.LayoutParams(Ui.dp(this, 104), ViewGroup.LayoutParams.WRAP_CONTENT));
            row.addView(Ui.text(this, lessons[i], 16, ink, state == Schedule.NOW ? "sans-serif-medium" : "sans-serif"),
                    new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1));
            content.addView(row);
            content.addView(Ui.rule(this, Ui.RULE, 1));
        }
    }
}
