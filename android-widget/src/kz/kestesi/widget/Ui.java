package kz.kestesi.widget;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.RemoteViews;
import android.widget.TextView;

import java.util.Calendar;
import java.util.HashMap;
import java.util.Map;

/** Общая «бумажная» типографика приложения и живые превью виджетов. */
final class Ui {

    static final int PAPER = 0xFFF3EFE6;
    static final int CARD  = 0xFFFBF9F4;
    static final int INK   = 0xFF16161A;
    static final int MUTED = 0xFF8A857A;
    static final int RULE  = 0xFFDCD5C7;
    static final int AMBER = 0xFFD99A00;

    static int dp(Context c, float v) {
        return Math.round(TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v, c.getResources().getDisplayMetrics()));
    }

    static TextView text(Context c, String s, float sp, int color, String face) {
        TextView tv = new TextView(c);
        tv.setText(s);
        tv.setTextSize(TypedValue.COMPLEX_UNIT_SP, sp);
        tv.setTextColor(color);
        tv.setTypeface(Typeface.create(face, Typeface.NORMAL));
        tv.setIncludeFontPadding(false);
        return tv;
    }

    static TextView kicker(Context c, String s, int color) {
        TextView tv = text(c, s, 11, color, "sans-serif-medium");
        tv.setAllCaps(true);
        tv.setLetterSpacing(0.18f);
        return tv;
    }

    static TextView button(Context c, String s, boolean filled) {
        TextView b = text(c, s, 15, filled ? PAPER : INK, "sans-serif-medium");
        b.setGravity(Gravity.CENTER);
        b.setPadding(dp(c, 20), dp(c, 15), dp(c, 20), dp(c, 15));
        GradientDrawable g = new GradientDrawable();
        g.setColor(filled ? INK : 0x00000000);
        if (!filled) g.setStroke(dp(c, 1), INK);
        g.setCornerRadius(dp(c, 2));
        b.setBackground(g);
        b.setClickable(true);
        b.setFocusable(true);
        return b;
    }

    static View rule(Context c, int color, int hDp) {
        final int h = Math.max(1, dp(c, hDp));
        // высота линии фиксирована, какие бы LayoutParams ей ни дали
        View v = new View(c) {
            @Override protected void onMeasure(int w, int hs) {
                setMeasuredDimension(View.MeasureSpec.getSize(w), h);
            }
        };
        v.setBackgroundColor(color);
        v.setLayoutParams(new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(c, hDp)));
        return v;
    }

    static LinearLayout.LayoutParams margins(Context c, int l, int t, int r, int b) {
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        p.setMargins(dp(c, l), dp(c, t), dp(c, r), dp(c, b));
        return p;
    }

    // ── картинки ────────────────────────────────────────────────
    private static final Map<Integer, Bitmap> THUMBS = new HashMap<>();

    /** Уменьшенная копия растрового фона (чтобы 30+ плиток не съели память). */
    static Bitmap thumb(Context c, int res, int sample) {
        Integer k = res * 8 + sample;
        Bitmap b = THUMBS.get(k);
        if (b == null) {
            BitmapFactory.Options o = new BitmapFactory.Options();
            o.inSampleSize = sample;
            b = BitmapFactory.decodeResource(c.getResources(), res, o);
            THUMBS.put(k, b);
        }
        return b;
    }

    static ImageView wallpaper(Context c) {
        ImageView iv = new ImageView(c);
        iv.setScaleType(ImageView.ScaleType.CENTER_CROP);
        iv.setImageBitmap(thumb(c, R.drawable.wall_sample, 1));
        return iv;
    }

    /**
     * Живое превью виджета: настоящий RemoteViews на «обоях».
     * Возвращает рамку шириной maxW (px), виджет внутри масштабирован.
     */
    static FrameLayout preview(Context c, Widgets.Type t, Backgrounds.Bg bg, int maxW) {
        Calendar now = Calendar.getInstance();
        RemoteViews rv = Widgets.build(c, t, bg, Schedule.compute(now), Schedule.nextDay(now));
        FrameLayout frame = new FrameLayout(c);
        GradientDrawable shape = new GradientDrawable();
        shape.setCornerRadius(dp(c, 18));
        frame.setBackground(shape);
        frame.setClipToOutline(true);
        frame.addView(wallpaper(c), new FrameLayout.LayoutParams(-1, -1));

        int pad = dp(c, 20);
        int w = dp(c, t.wDp), h = dp(c, t.hDp);
        float scale = Math.min(1f, (maxW - 2f * pad) / w);
        View v = rv.apply(c, frame);
        v.setOnClickListener(null);
        v.setClickable(false);
        FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(w, h, Gravity.CENTER);
        v.setScaleX(scale);
        v.setScaleY(scale);
        frame.addView(v, lp);
        frame.setLayoutParams(new LinearLayout.LayoutParams(maxW, Math.round(h * scale) + 2 * pad));
        return frame;
    }

    /** Превью виджета-карточки v3 на «обоях» (размерный класс size). */
    static FrameLayout cardPreview(Context c, Kinds.Kind k, int size, Backgrounds.Bg bg, int maxW) {
        FrameLayout frame = new FrameLayout(c);
        GradientDrawable shape = new GradientDrawable();
        shape.setCornerRadius(dp(c, 18));
        frame.setBackground(shape);
        frame.setClipToOutline(true);
        frame.addView(wallpaper(c), new FrameLayout.LayoutParams(-1, -1));
        int pad = dp(c, 18);
        int w = dp(c, Cards.PREVIEW_DP[size][0]), h = dp(c, Cards.PREVIEW_DP[size][1]);
        float scale = Math.min(1f, (maxW - 2f * pad) / w);
        View v;
        try {
            Card card = Kinds.build(c, k, size, 0);
            v = Cards.renderFit(c, card, bg, size, 0, Cards.PREVIEW_DP[size][0], Cards.PREVIEW_DP[size][1]).apply(c, frame);
        } catch (Exception e) {
            android.util.Log.w("Ui", "preview " + k.id, e);
            v = text(c, k.title, 15, 0xFFFFFFFF, "sans-serif-medium");
            ((TextView) v).setGravity(Gravity.CENTER);
        }
        v.setOnClickListener(null);
        v.setClickable(false);
        blockClicks(v);
        FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(w, h, Gravity.CENTER);
        v.setScaleX(scale);
        v.setScaleY(scale);
        frame.addView(v, lp);
        frame.setLayoutParams(new LinearLayout.LayoutParams(maxW, Math.round(h * scale) + 2 * pad));
        return frame;
    }

    /** В превью кнопки виджета не должны срабатывать. */
    private static void blockClicks(View v) {
        v.setOnClickListener(null);
        v.setClickable(false);
        if (v instanceof ViewGroup) {
            ViewGroup g = (ViewGroup) v;
            for (int i = 0; i < g.getChildCount(); i++) blockClicks(g.getChildAt(i));
        }
    }

    /** Таблетка-переключатель (выбор из вариантов). */
    static TextView chip(Context c, String s, boolean on) {
        TextView t = text(c, s, 14, on ? PAPER : INK, "sans-serif-medium");
        t.setGravity(Gravity.CENTER);
        t.setPadding(dp(c, 14), dp(c, 9), dp(c, 14), dp(c, 9));
        GradientDrawable g = new GradientDrawable();
        g.setColor(on ? INK : 0x00000000);
        g.setStroke(dp(c, 1), on ? INK : RULE);
        g.setCornerRadius(dp(c, 40));
        t.setBackground(g);
        t.setClickable(true);
        return t;
    }

    /** Поле ввода в «бумажном» стиле: без рамки, линия снизу. */
    static android.widget.EditText field(Context c, String value, String hint, int inputType) {
        android.widget.EditText e = new android.widget.EditText(c);
        e.setInputType(inputType);
        e.setText(value);
        e.setHint(hint);
        e.setTextSize(TypedValue.COMPLEX_UNIT_SP, 17);
        e.setTextColor(INK);
        e.setHintTextColor(MUTED);
        GradientDrawable line = new GradientDrawable();
        line.setColor(CARD);
        line.setStroke(dp(c, 1), RULE);
        line.setCornerRadius(dp(c, 4));
        e.setBackground(line);
        e.setPadding(dp(c, 12), dp(c, 11), dp(c, 12), dp(c, 11));
        return e;
    }

    /** Окно в «бумажных» цветах: светлые системные панели. */
    static void paperWindow(android.app.Activity a) {
        android.view.Window w = a.getWindow();
        w.setStatusBarColor(PAPER);
        w.setNavigationBarColor(PAPER);
        w.getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
    }

    /** Прокручиваемая страница с отступами под системные панели; возвращает колонку содержимого. */
    static LinearLayout page(final android.app.Activity a) {
        paperWindow(a);
        android.widget.ScrollView scroll = new android.widget.ScrollView(a);
        scroll.setBackgroundColor(PAPER);
        final LinearLayout col = new LinearLayout(a);
        col.setOrientation(LinearLayout.VERTICAL);
        final int pad = dp(a, 24);
        col.setPadding(pad, dp(a, 28), pad, dp(a, 40));
        scroll.addView(col);
        scroll.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
            @Override public android.view.WindowInsets onApplyWindowInsets(View v, android.view.WindowInsets in) {
                col.setPadding(pad, dp(a, 28) + in.getSystemWindowInsetTop(), pad, dp(a, 40) + in.getSystemWindowInsetBottom());
                return in;
            }
        });
        a.setContentView(scroll);
        return col;
    }

    private Ui() {}
}
