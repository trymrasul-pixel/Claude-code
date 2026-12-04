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
        View v = new View(c);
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

    private Ui() {}
}
