package kz.kestesi.widget;

import android.app.Activity;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

import java.util.Locale;

/** Раздел каталога: 10 видов с живыми превью, выбор размера и «Добавить». */
public class CatalogActivity extends Activity {

    static final String EXTRA_CAT = "cat";
    private int cat;
    private LinearLayout col;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        cat = Math.max(0, Math.min(Kinds.CATEGORIES.length - 1, getIntent().getIntExtra(EXTRA_CAT, 0)));
        col = Ui.page(this);
        col.post(new Runnable() { @Override public void run() { render(); } });
    }

    private void render() {
        col.removeAllViews();
        int width = col.getWidth() - col.getPaddingLeft() - col.getPaddingRight();
        if (width <= 0) width = getResources().getDisplayMetrics().widthPixels - Ui.dp(this, 48);

        TextView back = Ui.kicker(this, "← Все разделы", Ui.MUTED);
        back.setClickable(true);
        back.setOnClickListener(new View.OnClickListener() { @Override public void onClick(View v) { finish(); } });
        col.addView(back);
        TextView big = Ui.text(this, String.format(Locale.US, "%02d", cat + 1), 64, Ui.AMBER, "serif");
        col.addView(big, Ui.margins(this, 0, 22, 0, 0));
        TextView title = Ui.text(this, Kinds.CATEGORIES[cat], 36, Ui.INK, "serif");
        title.setLineSpacing(0, 0.95f);
        col.addView(title, Ui.margins(this, 0, 4, 0, 0));
        col.addView(Ui.text(this, Kinds.CATEGORY_NOTES[cat] + " · виджеты " + (cat * 10 + 1) + "–" + (cat * 10 + 10), 14, Ui.MUTED, "sans-serif"),
                Ui.margins(this, 0, 10, 0, 0));

        for (Kinds.Kind k : Kinds.inCategory(cat)) item(k, width);

        // соседние разделы
        col.addView(Ui.rule(this, Ui.INK, 2), Ui.margins(this, 0, 40, 0, 0));
        LinearLayout nav = new LinearLayout(this);
        nav.setPadding(0, Ui.dp(this, 16), 0, 0);
        if (cat > 0) nav.addView(navLink(cat - 1, "← "), new LinearLayout.LayoutParams(0, -2, 1));
        else nav.addView(new View(this), new LinearLayout.LayoutParams(0, 1, 1));
        if (cat < Kinds.CATEGORIES.length - 1) {
            TextView n = navLink(cat + 1, "");
            n.setGravity(Gravity.END);
            nav.addView(n, new LinearLayout.LayoutParams(0, -2, 1));
        }
        col.addView(nav);
    }

    private TextView navLink(final int to, String arrowL) {
        TextView t = Ui.text(this, arrowL + Kinds.CATEGORIES[to] + (arrowL.isEmpty() ? " →" : ""), 16, Ui.INK, "serif");
        t.setClickable(true);
        t.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) {
                startActivity(new Intent(CatalogActivity.this, CatalogActivity.class).putExtra(EXTRA_CAT, to));
                overridePendingTransition(0, 0);
                finish();
            }
        });
        return t;
    }

    private void item(final Kinds.Kind k, final int width) {
        col.addView(Ui.rule(this, Ui.INK, 1), Ui.margins(this, 0, 34, 0, 0));
        LinearLayout head = new LinearLayout(this);
        head.setGravity(Gravity.BOTTOM);
        head.addView(Ui.kicker(this, String.format(Locale.US, "%02d", k.id), Ui.AMBER), new LinearLayout.LayoutParams(Ui.dp(this, 36), -2));
        TextView name = Ui.text(this, k.name, 20, Ui.INK, "serif");
        head.addView(name, new LinearLayout.LayoutParams(0, -2, 1));
        col.addView(head, Ui.margins(this, 0, 12, 0, 0));
        TextView desc = Ui.text(this, k.desc, 13, Ui.MUTED, "sans-serif");
        desc.setLineSpacing(0, 1.2f);
        desc.setPadding(Ui.dp(this, 36), 0, 0, 0);
        col.addView(desc, Ui.margins(this, 0, 5, 0, 12));

        final FrameLayout holder = new FrameLayout(this);
        col.addView(holder, new LinearLayout.LayoutParams(-1, -2));
        final int[] size = {k.size};
        final Backgrounds.Bg bg = Backgrounds.byKey(k.defBg);
        holder.addView(Ui.cardPreview(this, k, size[0], bg, width));

        LinearLayout row = new LinearLayout(this);
        row.setGravity(Gravity.CENTER_VERTICAL);
        final LinearLayout chips = new LinearLayout(this);
        row.addView(chips, new LinearLayout.LayoutParams(0, -2, 1));
        final Runnable[] paint = new Runnable[1];
        paint[0] = new Runnable() {
            @Override public void run() {
                chips.removeAllViews();
                for (int i = 0; i < 4; i++) {
                    final int sz = i;
                    TextView c = Ui.chip(CatalogActivity.this, Cards.SIZE_NAMES[i], i == size[0]);
                    c.setPadding(Ui.dp(CatalogActivity.this, 10), Ui.dp(CatalogActivity.this, 7), Ui.dp(CatalogActivity.this, 10), Ui.dp(CatalogActivity.this, 7));
                    c.setTextSize(12);
                    c.setOnClickListener(new View.OnClickListener() {
                        @Override public void onClick(View v) {
                            if (size[0] == sz) return;
                            size[0] = sz;
                            holder.removeAllViews();
                            holder.addView(Ui.cardPreview(CatalogActivity.this, k, sz, bg, width));
                            paint[0].run();
                        }
                    });
                    LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-2, -2);
                    lp.setMarginEnd(Ui.dp(CatalogActivity.this, 6));
                    chips.addView(c, lp);
                }
            }
        };
        paint[0].run();
        TextView add = Ui.button(this, "Добавить", true);
        add.setPadding(Ui.dp(this, 16), Ui.dp(this, 10), Ui.dp(this, 16), Ui.dp(this, 10));
        add.setOnClickListener(new View.OnClickListener() { @Override public void onClick(View v) { pin(k, size[0]); } });
        row.addView(add);
        col.addView(row, Ui.margins(this, 0, 12, 0, 0));
    }

    private void pin(Kinds.Kind k, int size) {
        AppWidgetManager mgr = getSystemService(AppWidgetManager.class);
        if (mgr == null || !mgr.isRequestPinAppWidgetSupported()) {
            Toast.makeText(this, "Долгое нажатие на рабочем столе → Виджеты → «Сабақ кестесі» → «Виджет " + Cards.SIZE_NAMES[size] + "»", Toast.LENGTH_LONG).show();
            return;
        }
        Cards.setPending(this, k.id, null);
        PendingIntent then = null;
        // если у вида есть настройки или нужен доступ — сразу открыть настройку
        if (!k.fields.isEmpty() || k.perms.length > 0 || k.special != null) {
            int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
            then = PendingIntent.getActivity(this, 300 + k.id, new Intent(this, CardConfigActivity.class), flags);
        }
        mgr.requestPinAppWidget(new ComponentName(this, Cards.PROVIDERS[size]), null, then);
    }
}
