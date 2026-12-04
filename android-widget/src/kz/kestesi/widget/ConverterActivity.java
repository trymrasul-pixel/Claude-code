package kz.kestesi.widget;

import android.app.Activity;
import android.os.Bundle;
import android.text.Editable;
import android.text.InputType;
import android.text.TextWatcher;
import android.view.Gravity;
import android.view.View;
import android.widget.EditText;
import android.widget.HorizontalScrollView;
import android.widget.LinearLayout;
import android.widget.TextView;

/** Полный конвертер валют: сумма, «из» и сразу во все валюты. Курсы — из кэша виджета. */
public class ConverterActivity extends Activity {

    private static final String[] CUR = {"KZT", "USD", "EUR", "RUB", "CNY", "TRY", "AED", "GBP"};
    private static final String[] NAMES = {"Тенге", "Доллар США", "Евро", "Рубль", "Юань", "Лира", "Дирхам", "Фунт"};

    private Store s;
    private Kinds.Kind conv;
    private String from;
    private EditText amount;
    private LinearLayout chips, results;
    private TextView meta;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        s = new Store(this);
        conv = Kinds.byId(58);
        from = conv.get(s, "from");
        LinearLayout col = Ui.page(this);
        col.addView(Ui.kicker(this, "Финансы · курсы open.er-api", Ui.MUTED));
        col.addView(Ui.text(this, "Конвертер", 40, Ui.INK, "serif"), Ui.margins(this, 0, 8, 0, 18));

        amount = Ui.field(this, conv.get(s, "amount"), "Сумма", InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_FLAG_DECIMAL);
        amount.setTextSize(30);
        amount.setTypeface(android.graphics.Typeface.create("sans-serif-light", android.graphics.Typeface.NORMAL));
        col.addView(amount, new LinearLayout.LayoutParams(-1, -2));
        amount.addTextChangedListener(new TextWatcher() {
            @Override public void beforeTextChanged(CharSequence a, int x, int y, int z) {}
            @Override public void onTextChanged(CharSequence a, int x, int y, int z) {}
            @Override public void afterTextChanged(Editable e) { conv.set(s, "amount", e.toString()); calc(); }
        });

        HorizontalScrollView hs = new HorizontalScrollView(this);
        hs.setHorizontalScrollBarEnabled(false);
        chips = new LinearLayout(this);
        hs.addView(chips);
        col.addView(hs, Ui.margins(this, 0, 14, 0, 0));

        results = new LinearLayout(this);
        results.setOrientation(LinearLayout.VERTICAL);
        col.addView(results, Ui.margins(this, 0, 22, 0, 0));
        meta = Ui.text(this, "", 12, Ui.MUTED, "sans-serif");
        col.addView(meta, Ui.margins(this, 0, 14, 0, 0));
        paintChips();
        calc();
        if (Double.isNaN(KMoney.rate(s, "USD", "KZT"))) NetJob.runNow(this);
    }

    private void paintChips() {
        chips.removeAllViews();
        for (final String c : CUR) {
            TextView t = Ui.chip(this, c, c.equals(from));
            t.setOnClickListener(new View.OnClickListener() {
                @Override public void onClick(View v) { from = c; conv.set(s, "from", c); paintChips(); calc(); }
            });
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-2, -2);
            lp.setMarginEnd(Ui.dp(this, 8));
            chips.addView(t, lp);
        }
    }

    private void calc() {
        results.removeAllViews();
        double amt = Kx.num(amount.getText().toString(), 0);
        if (Double.isNaN(KMoney.rate(s, "USD", "KZT"))) {
            results.addView(Ui.text(this, "Курсы ещё не загружены — нужен интернет. Попробуйте через минуту.", 15, Ui.MUTED, "sans-serif"));
            return;
        }
        results.addView(Ui.rule(this, Ui.INK, 1));
        for (int i = 0; i < CUR.length; i++) {
            if (CUR[i].equals(from)) continue;
            double r = KMoney.rate(s, from, CUR[i]);
            if (Double.isNaN(r)) continue;
            LinearLayout row = new LinearLayout(this);
            row.setGravity(Gravity.CENTER_VERTICAL);
            row.setPadding(0, Ui.dp(this, 13), 0, Ui.dp(this, 13));
            LinearLayout name = new LinearLayout(this);
            name.setOrientation(LinearLayout.VERTICAL);
            name.addView(Ui.text(this, CUR[i], 15, Ui.INK, "sans-serif-medium"));
            name.addView(Ui.text(this, NAMES[i], 12, Ui.MUTED, "sans-serif"), Ui.margins(this, 0, 3, 0, 0));
            row.addView(name, new LinearLayout.LayoutParams(0, -2, 1));
            double v = amt * r;
            TextView val = Ui.text(this, KMoney.amount(v, KMoney.sym(CUR[i])), 22, Ui.INK, "sans-serif-light");
            val.setFontFeatureSettings("tnum");
            row.addView(val);
            results.addView(row);
            results.addView(Ui.rule(this, Ui.RULE, 1));
        }
        meta.setText(Kx.cap(KWeather.updated(s, "rates")) + " · 1 USD = " + Kx.dec(KMoney.rate(s, "USD", "KZT"), 2) + " ₸");
    }
}
