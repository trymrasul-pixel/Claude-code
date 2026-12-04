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


/**
 * Выбор фона для конкретного виджета: живое превью сверху,
 * все фоны по категориям ниже, «Готово» внизу.
 */
public class ConfigActivity extends Activity {

    private int widgetId;
    private Widgets.Type type;
    private Backgrounds.Bg chosen;
    private FrameLayout previewHolder;
    private BgPicker picker;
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
        picker = new BgPicker(this, list, chosen.key, new BgPicker.Listener() {
            @Override public void picked(Backgrounds.Bg bg) { chosen = bg; refreshPreview(); }
        });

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

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        if (picker == null || !picker.onResult(req, res, data)) super.onActivityResult(req, res, data);
    }

    @Override
    protected void onDestroy() {
        if (picker != null) picker.close();
        super.onDestroy();
    }

    private void save() {
        if (forAll.isChecked()) {
            for (Widgets.Type t : Widgets.TYPES)
                for (int id : Widgets.idsOf(this, t)) Widgets.setBg(this, id, chosen.key);
            for (int id : Cards.allIds(this)) Cards.setBg(this, id, chosen.key);
            Cards.updateAll(this);
        }
        Widgets.setBg(this, widgetId, chosen.key);
        Widgets.updateAll(this);
        setResult(RESULT_OK, new Intent().putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, widgetId));
        finish();
    }
}
