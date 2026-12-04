package kz.kestesi.widget;

import android.app.Activity;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.text.InputType;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.view.inputmethod.EditorInfo;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;

/** Короткий ввод с виджета: «+ дело», «+ расход», заметка… Лист снизу на затемнённом фоне. */
public class InputActivity extends Activity {

    private Kinds.Kind kind;
    private String act;
    private EditText field;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        kind = Kinds.byId(getIntent().getIntExtra(Cards.EXTRA_KIND, 0));
        act = getIntent().getStringExtra(Cards.EXTRA_ACT);
        if (kind == null || act == null) { finish(); return; }
        getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_STATE_VISIBLE | WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(0x99000000);
        root.setOnClickListener(new View.OnClickListener() { @Override public void onClick(View v) { finish(); } });

        LinearLayout sheet = new LinearLayout(this);
        sheet.setOrientation(LinearLayout.VERTICAL);
        sheet.setClickable(true);
        int pad = Ui.dp(this, 24);
        sheet.setPadding(pad, Ui.dp(this, 22), pad, Ui.dp(this, 18));
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(Ui.PAPER);
        float r = Ui.dp(this, 22);
        bg.setCornerRadii(new float[]{r, r, r, r, 0, 0, 0, 0});
        sheet.setBackground(bg);

        sheet.addView(Ui.kicker(this, kind.name, Ui.MUTED));
        String title = getIntent().getStringExtra("title");
        sheet.addView(Ui.text(this, title == null ? kind.title : title, 26, Ui.INK, "serif"), Ui.margins(this, 0, 6, 0, 14));

        field = new EditText(this);
        int type = getIntent().getIntExtra("type", InputType.TYPE_CLASS_TEXT);
        field.setInputType(type);
        boolean multi = (type & InputType.TYPE_TEXT_FLAG_MULTI_LINE) != 0;
        if (multi) { field.setMinLines(3); field.setMaxLines(8); field.setGravity(Gravity.TOP); }
        field.setHint(getIntent().getStringExtra("hint"));
        String pre = getIntent().getStringExtra("text");
        if (pre != null) { field.setText(pre); field.setSelection(pre.length()); }
        field.setTextSize(18);
        field.setTextColor(Ui.INK);
        field.setHintTextColor(Ui.MUTED);
        field.setBackground(null);
        field.setPadding(0, Ui.dp(this, 8), 0, Ui.dp(this, 8));
        if (!multi) {
            field.setImeOptions(EditorInfo.IME_ACTION_DONE);
            field.setOnEditorActionListener(new TextView.OnEditorActionListener() {
                @Override public boolean onEditorAction(TextView v, int id, android.view.KeyEvent e) { save(); return true; }
            });
        }
        sheet.addView(field, new LinearLayout.LayoutParams(-1, -2));
        sheet.addView(Ui.rule(this, Ui.INK, 1));

        LinearLayout row = new LinearLayout(this);
        row.setGravity(Gravity.END | Gravity.CENTER_VERTICAL);
        TextView cancel = Ui.button(this, "Отмена", false);
        cancel.setOnClickListener(new View.OnClickListener() { @Override public void onClick(View v) { finish(); } });
        TextView ok = Ui.button(this, "Сохранить", true);
        ok.setOnClickListener(new View.OnClickListener() { @Override public void onClick(View v) { save(); } });
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-2, -2);
        lp.setMarginStart(Ui.dp(this, 10));
        row.addView(cancel);
        row.addView(ok, lp);
        sheet.addView(row, Ui.margins(this, 0, 18, 0, 0));

        root.addView(sheet, new FrameLayout.LayoutParams(-1, -2, Gravity.BOTTOM));
        setContentView(root);
        field.requestFocus();
    }

    private void save() {
        Kinds.input(this, kind, act, field.getText().toString());
        Cards.updateAll(this);
        finish();
    }
}
