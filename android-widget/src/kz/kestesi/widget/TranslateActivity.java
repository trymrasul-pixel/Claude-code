package kz.kestesi.widget;

import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.text.Html;
import android.text.InputType;
import android.view.Gravity;
import android.view.View;
import android.widget.EditText;
import android.widget.HorizontalScrollView;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

import org.json.JSONObject;

/** Быстрый перевод RU ⇄ EN ⇄ KZ через MyMemory. Открывается с виджета и из меню выделенного текста. */
public class TranslateActivity extends Activity {

    private static final String[][] DIRS = {
        {"ru|en", "RU → EN"}, {"en|ru", "EN → RU"}, {"ru|kk", "RU → KZ"}, {"kk|ru", "KZ → RU"}, {"en|kk", "EN → KZ"}, {"kk|en", "KZ → EN"},
    };

    private Store s;
    private String dir;
    private EditText src;
    private TextView out, status;
    private LinearLayout chips;
    private final Handler ui = new Handler(Looper.getMainLooper());

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        s = new Store(this);
        dir = getIntent().getStringExtra("dir");
        if (dir == null) dir = s.str("tr.dir.code", "ru|en");
        CharSequence shared = getIntent().getCharSequenceExtra(Intent.EXTRA_PROCESS_TEXT);
        if (shared == null) shared = getIntent().getCharSequenceExtra(Intent.EXTRA_TEXT);

        LinearLayout col = Ui.page(this);
        col.addView(Ui.kicker(this, "Русский · English · Қазақша", Ui.MUTED));
        col.addView(Ui.text(this, "Перевод", 40, Ui.INK, "serif"), Ui.margins(this, 0, 8, 0, 16));

        HorizontalScrollView hs = new HorizontalScrollView(this);
        hs.setHorizontalScrollBarEnabled(false);
        chips = new LinearLayout(this);
        hs.addView(chips);
        col.addView(hs);
        paintChips();

        src = Ui.field(this, shared != null ? shared.toString() : "", "Текст для перевода", InputType.TYPE_CLASS_TEXT
                | InputType.TYPE_TEXT_FLAG_MULTI_LINE | InputType.TYPE_TEXT_FLAG_CAP_SENTENCES);
        src.setMinLines(3);
        src.setGravity(Gravity.TOP | Gravity.START);
        col.addView(src, Ui.margins(this, 0, 16, 0, 0));

        LinearLayout row = new LinearLayout(this);
        row.setGravity(Gravity.CENTER_VERTICAL);
        status = Ui.text(this, "", 13, Ui.MUTED, "sans-serif");
        row.addView(status, new LinearLayout.LayoutParams(0, -2, 1));
        TextView go = Ui.button(this, "Перевести", true);
        go.setOnClickListener(new View.OnClickListener() { @Override public void onClick(View v) { translate(); } });
        row.addView(go);
        col.addView(row, Ui.margins(this, 0, 14, 0, 0));

        col.addView(Ui.rule(this, Ui.INK, 1), Ui.margins(this, 0, 24, 0, 0));
        out = Ui.text(this, "", 22, Ui.INK, "serif");
        out.setLineSpacing(0, 1.2f);
        out.setTextIsSelectable(true);
        col.addView(out, Ui.margins(this, 0, 16, 0, 0));
        TextView copy = Ui.button(this, "Копировать", false);
        copy.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) {
                if (out.getText().length() == 0) return;
                ClipboardManager cm = getSystemService(ClipboardManager.class);
                cm.setPrimaryClip(ClipData.newPlainText("перевод", out.getText()));
                Toast.makeText(TranslateActivity.this, "Скопировано", Toast.LENGTH_SHORT).show();
            }
        });
        LinearLayout.LayoutParams cp = new LinearLayout.LayoutParams(-2, -2);
        cp.topMargin = Ui.dp(this, 18);
        col.addView(copy, cp);
        col.addView(Ui.text(this, "Перевод: MyMemory (бесплатно, до ~5000 символов в день).", 12, Ui.MUTED, "sans-serif"), Ui.margins(this, 0, 22, 0, 0));

        if (shared != null && shared.length() > 0) translate();
        else if (getIntent().getStringExtra("dir") == null && !s.str("tr.src", "").isEmpty()) {
            src.setText(s.str("tr.src", ""));
            out.setText(s.str("tr.dst", ""));
        }
    }

    private void paintChips() {
        chips.removeAllViews();
        for (final String[] d : DIRS) {
            TextView t = Ui.chip(this, d[1], d[0].equals(dir));
            t.setOnClickListener(new View.OnClickListener() {
                @Override public void onClick(View v) { dir = d[0]; paintChips(); if (src.length() > 0) translate(); }
            });
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-2, -2);
            lp.setMarginEnd(Ui.dp(this, 8));
            chips.addView(t, lp);
        }
    }

    private static String label(String code) {
        for (String[] d : DIRS) if (d[0].equals(code)) return d[1];
        return code;
    }

    private void translate() {
        final String text = src.getText().toString().trim();
        if (text.isEmpty()) return;
        final String pair = dir;
        status.setText("Перевожу…");
        new Thread(new Runnable() {
            @Override public void run() {
                String res = null;
                try {
                    String q = text.length() > 480 ? text.substring(0, 480) : text;
                    JSONObject j = new JSONObject(Net.get("https://api.mymemory.translated.net/get?q=" + Net.enc(q) + "&langpair=" + Net.enc(pair)));
                    JSONObject d = j.optJSONObject("responseData");
                    if (d != null) res = d.optString("translatedText", null);
                    if (res != null) res = Html.fromHtml(res).toString();
                    if (res != null && res.toUpperCase().startsWith("MYMEMORY WARNING")) res = null;
                } catch (Exception ignored) {}
                final String r = res;
                ui.post(new Runnable() {
                    @Override public void run() {
                        if (isFinishing()) return;
                        if (r == null) { status.setText("Нет связи или лимит — попробуйте позже"); return; }
                        status.setText("");
                        out.setText(r);
                        s.put("tr.src", text).put("tr.dst", r).put("tr.dir", label(pair)).put("tr.dir.code", pair);
                        Cards.updateAll(TranslateActivity.this);
                    }
                });
            }
        }).start();
    }
}
