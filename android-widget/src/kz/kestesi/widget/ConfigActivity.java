package kz.kestesi.widget;

import android.app.Activity;
import android.appwidget.AppWidgetManager;
import android.content.Intent;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowInsets;
import android.widget.CheckBox;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import java.util.ArrayList;
import java.util.List;

/**
 * Выбор фона для конкретного виджета: живое превью сверху,
 * все фоны по категориям ниже, «Готово» внизу.
 */
public class ConfigActivity extends Activity {

    private int widgetId;
    private Widgets.Type type;
    private Backgrounds.Bg chosen;
    private FrameLayout previewHolder;
    private final List<View> tiles = new ArrayList<>();
    private CheckBox forAll;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        widgetId = getIntent().getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID);
        setResult(RESULT_CANCELED, new Intent().putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, widgetId));
        if (widgetId == AppWidgetManager.INVALID_APPWIDGET_ID) { finish(); return; }

        type = Widgets.typeOf(this, widgetId);
        chosen = Widgets.bgOf(this, widgetId, type);

        Window w = getWindow();
        w.setStatusBarColor(Ui.PAPER);
        w.setNavigationBarColor(Ui.PAPER);
        w.getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);

        final LinearLayout page = new LinearLayout(this);
        page.setOrientation(LinearLayout.VERTICAL);
        page.setBackgroundColor(Ui.PAPER);

        // Шапка + превью (не прокручиваются)
        final LinearLayout top = new LinearLayout(this);
        top.setOrientation(LinearLayout.VERTICAL);
        final int pad = Ui.dp(this, 20);
        top.setPadding(pad, Ui.dp(this, 18), pad, Ui.dp(this, 12));
        top.addView(Ui.kicker(this, "Виджет · " + type.name, Ui.MUTED));
        top.addView(Ui.text(this, "Фон виджета", 32, Ui.INK, "serif"), Ui.margins(this, 0, 6, 0, 14));
        previewHolder = new FrameLayout(this);
        top.addView(previewHolder, new LinearLayout.LayoutParams(-1, -2));
        page.addView(top);
        page.addView(Ui.rule(this, Ui.RULE, 1));

        // Сетка фонов
        ScrollView scroll = new ScrollView(this);
        LinearLayout list = new LinearLayout(this);
        list.setOrientation(LinearLayout.VERTICAL);
        list.setPadding(pad, Ui.dp(this, 4), pad, Ui.dp(this, 24));
        scroll.addView(list);
        page.addView(scroll, new LinearLayout.LayoutParams(-1, 0, 1));
        buildGrid(list);

        // Низ: «для всех» + «Готово»
        page.addView(Ui.rule(this, Ui.RULE, 1));
        final LinearLayout bottom = new LinearLayout(this);
        bottom.setOrientation(LinearLayout.HORIZONTAL);
        bottom.setGravity(Gravity.CENTER_VERTICAL);
        bottom.setPadding(pad, Ui.dp(this, 12), pad, Ui.dp(this, 12));
        forAll = new CheckBox(this);
        forAll.setText("Для всех виджетов");
        forAll.setTextColor(Ui.INK);
        forAll.setButtonTintList(android.content.res.ColorStateList.valueOf(Ui.INK));
        bottom.addView(forAll, new LinearLayout.LayoutParams(0, -2, 1));
        TextView done = Ui.button(this, "Готово", true);
        done.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) { save(); }
        });
        bottom.addView(done);
        page.addView(bottom);

        page.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
            @Override public WindowInsets onApplyWindowInsets(View v, WindowInsets in) {
                top.setPadding(pad, Ui.dp(ConfigActivity.this, 18) + in.getSystemWindowInsetTop(), pad, Ui.dp(ConfigActivity.this, 12));
                bottom.setPadding(pad, Ui.dp(ConfigActivity.this, 12), pad, Ui.dp(ConfigActivity.this, 12) + in.getSystemWindowInsetBottom());
                return in;
            }
        });
        setContentView(page);
        page.post(new Runnable() { @Override public void run() { refreshPreview(); } });
    }

    private void refreshPreview() {
        previewHolder.removeAllViews();
        int width = previewHolder.getWidth() > 0 ? previewHolder.getWidth()
                : getResources().getDisplayMetrics().widthPixels - Ui.dp(this, 40);
        previewHolder.addView(Ui.preview(this, type, chosen, width));
    }

    private void buildGrid(LinearLayout list) {
        for (int cat = 0; cat < Backgrounds.CATEGORIES.length; cat++) {
            List<Backgrounds.Bg> items = new ArrayList<>();
            for (Backgrounds.Bg bg : Backgrounds.ALL) if (bg.category == cat) items.add(bg);
            TextView h = Ui.text(this, Backgrounds.CATEGORIES[cat], 20, Ui.INK, "serif");
            list.addView(h, Ui.margins(this, 0, 22, 0, 4));
            TextView n = Ui.kicker(this, items.size() + " фонов", Ui.MUTED);
            list.addView(n, Ui.margins(this, 0, 0, 0, 10));

            LinearLayout row = null;
            for (int i = 0; i < items.size(); i++) {
                if (i % 3 == 0) {
                    row = new LinearLayout(this);
                    row.setOrientation(LinearLayout.HORIZONTAL);
                    list.addView(row, Ui.margins(this, 0, 0, 0, 12));
                }
                LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, -2, 1);
                lp.setMarginEnd(i % 3 == 2 ? 0 : Ui.dp(this, 10));
                row.addView(tile(items.get(i)), lp);
            }
            // добить пустые места в последнем ряду
            int rest = items.size() % 3;
            if (rest != 0) for (int k = rest; k < 3; k++) {
                LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, 1, 1);
                lp.setMarginEnd(k == 2 ? 0 : Ui.dp(this, 10));
                row.addView(new View(this), lp);
            }
        }
    }

    private View tile(final Backgrounds.Bg bg) {
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);

        FrameLayout pic = new FrameLayout(this);
        GradientDrawable shape = new GradientDrawable();
        shape.setCornerRadius(Ui.dp(this, 14));
        pic.setBackground(shape);
        pic.setClipToOutline(true);
        pic.addView(Ui.wallpaper(this), new FrameLayout.LayoutParams(-1, -1));
        if (bg.res != 0) {
            ImageView iv = new ImageView(this);
            iv.setScaleType(ImageView.ScaleType.CENTER_CROP);
            if (bg.raster) iv.setImageBitmap(Ui.thumb(this, bg.res, 4));
            else iv.setImageDrawable(getDrawable(bg.res));
            FrameLayout.LayoutParams ip = new FrameLayout.LayoutParams(-1, -1);
            int inset = Ui.dp(this, 7);
            ip.setMargins(inset, inset, inset, inset);
            pic.addView(iv, ip);
        }
        LinearLayout sample = new LinearLayout(this);
        sample.setOrientation(LinearLayout.VERTICAL);
        sample.setPadding(Ui.dp(this, 14), Ui.dp(this, 12), Ui.dp(this, 10), Ui.dp(this, 10));
        TextView aa = Ui.text(this, "Физика", 15, bg.text, "sans-serif-medium");
        TextView tm = Ui.text(this, "24:59", 12, bg.accent, "sans-serif-medium");
        if (bg.shadow) {
            aa.setShadowLayer(Ui.dp(this, 3), 0, Ui.dp(this, 1), 0xD9000000);
            tm.setShadowLayer(Ui.dp(this, 3), 0, Ui.dp(this, 1), 0xD9000000);
        }
        sample.addView(aa);
        sample.addView(tm, Ui.margins(this, 0, 4, 0, 0));
        pic.addView(sample, new FrameLayout.LayoutParams(-1, -1));

        GradientDrawable sel = new GradientDrawable();
        sel.setCornerRadius(Ui.dp(this, 14));
        sel.setStroke(Ui.dp(this, 3), Ui.INK);
        pic.setForeground(bg == chosen ? sel : null);
        pic.setTag(sel);

        box.addView(pic, new LinearLayout.LayoutParams(-1, Ui.dp(this, 78)));
        TextView name = Ui.text(this, bg.name, 12, Ui.INK, "sans-serif");
        name.setMaxLines(2);
        box.addView(name, Ui.margins(this, 2, 6, 0, 0));
        box.setClickable(true);
        box.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) { select(bg); }
        });
        tiles.add(pic);
        pic.setContentDescription(bg.key);
        return box;
    }

    private void select(Backgrounds.Bg bg) {
        chosen = bg;
        for (View p : tiles) {
            FrameLayout f = (FrameLayout) p;
            f.setForeground(bg.key.equals(f.getContentDescription()) ? (GradientDrawable) f.getTag() : null);
        }
        refreshPreview();
    }

    private void save() {
        if (forAll.isChecked()) {
            for (Widgets.Type t : Widgets.TYPES)
                for (int id : Widgets.idsOf(this, t)) Widgets.setBg(this, id, chosen.key);
        }
        Widgets.setBg(this, widgetId, chosen.key);
        Widgets.updateAll(this);
        setResult(RESULT_OK, new Intent().putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, widgetId));
        finish();
    }
}
