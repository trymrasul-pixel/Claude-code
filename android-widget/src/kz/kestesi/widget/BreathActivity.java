package kz.kestesi.widget;

import android.app.Activity;
import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.RadialGradient;
import android.graphics.Shader;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.Gravity;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;

/** Дыхание 4-7-8: круг растёт на вдохе, держится, медленно сдувается на выдохе. 4 цикла. */
public class BreathActivity extends Activity {

    private static final int IN = 4, HOLD = 7, OUT = 8, CYCLE = IN + HOLD + OUT, ROUNDS = 4;
    private static final int BG = 0xFF14211C, GLOW = 0xFF9FCDB3, INK = 0xFFEAF2EC, DIM = 0x99EAF2EC;

    private long start;
    private boolean counted;
    private TextView phase, count, round;
    private Orb orb;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        Window w = getWindow();
        w.setStatusBarColor(BG);
        w.setNavigationBarColor(BG);
        w.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(BG);
        orb = new Orb(this);
        root.addView(orb, new FrameLayout.LayoutParams(-1, -1));

        LinearLayout col = new LinearLayout(this);
        col.setOrientation(LinearLayout.VERTICAL);
        col.setGravity(Gravity.CENTER_HORIZONTAL);
        phase = Ui.text(this, "", 34, INK, "serif");
        count = Ui.text(this, "", 64, INK, "sans-serif-light");
        count.setFontFeatureSettings("tnum");
        col.addView(phase, new LinearLayout.LayoutParams(-1, -2));
        col.addView(count, Ui.margins(this, 0, 8, 0, 0));
        phase.setGravity(Gravity.CENTER);
        count.setGravity(Gravity.CENTER);
        root.addView(col, new FrameLayout.LayoutParams(-1, -2, Gravity.CENTER));

        TextView kick = Ui.kicker(this, "Дыхание 4 · 7 · 8", DIM);
        FrameLayout.LayoutParams kp = new FrameLayout.LayoutParams(-2, -2, Gravity.TOP | Gravity.CENTER_HORIZONTAL);
        kp.topMargin = Ui.dp(this, 64);
        root.addView(kick, kp);

        round = Ui.text(this, "", 14, DIM, "sans-serif");
        FrameLayout.LayoutParams rp = new FrameLayout.LayoutParams(-2, -2, Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL);
        rp.bottomMargin = Ui.dp(this, 64);
        root.addView(round, rp);
        root.setOnClickListener(new View.OnClickListener() { @Override public void onClick(View v) { if (done()) finish(); } });
        setContentView(root);
        start = SystemClock.uptimeMillis() + 1200; // секунда, чтобы устроиться
        tick();
    }

    private boolean done() { return SystemClock.uptimeMillis() - start >= ROUNDS * CYCLE * 1000L; }

    private void tick() {
        if (isFinishing()) return;
        long t = SystemClock.uptimeMillis() - start;
        float r;
        if (t < 0) {
            phase.setText("Устройтесь удобно");
            count.setText("");
            round.setText("Вдох носом, выдох ртом");
            r = 0.35f;
        } else if (done()) {
            phase.setText("Готово");
            count.setText("✓");
            round.setText("Нажмите, чтобы закрыть");
            r = 0.35f;
            if (!counted) {
                counted = true;
                Kx.addDay(new Store(this), Kinds.byId(49), "n", 1);
                Cards.updateAll(this);
            }
            orb.set(r);
            return;
        } else {
            int n = (int) (t / (CYCLE * 1000L));
            float s = (t % (CYCLE * 1000L)) / 1000f;
            String p; int left;
            if (s < IN) { p = "Вдох"; left = IN - (int) s; r = 0.35f + 0.65f * ease(s / IN); }
            else if (s < IN + HOLD) { p = "Задержка"; left = IN + HOLD - (int) s; r = 1f; }
            else { p = "Выдох"; left = CYCLE - (int) s; r = 1f - 0.65f * ease((s - IN - HOLD) / OUT); }
            phase.setText(p);
            count.setText(String.valueOf(left));
            round.setText("цикл " + (n + 1) + " из " + ROUNDS);
        }
        orb.set(r);
        orb.postDelayed(new Runnable() { @Override public void run() { tick(); } }, 33);
    }

    private static float ease(float x) { return (float) (0.5 - 0.5 * Math.cos(Math.PI * Math.max(0, Math.min(1, x)))); }

    /** Светящийся круг. */
    private static final class Orb extends View {
        private final Paint fill = new Paint(Paint.ANTI_ALIAS_FLAG), ring = new Paint(Paint.ANTI_ALIAS_FLAG);
        private float r = 0.35f;

        Orb(Context c) {
            super(c);
            ring.setStyle(Paint.Style.STROKE);
            ring.setColor(0x33EAF2EC);
            ring.setStrokeWidth(c.getResources().getDisplayMetrics().density * 1.2f);
        }

        void set(float v) { r = v; invalidate(); }

        @Override protected void onDraw(Canvas cv) {
            float cx = getWidth() / 2f, cy = getHeight() / 2f, max = Math.min(getWidth(), getHeight()) * 0.42f;
            float rad = max * r;
            fill.setShader(new RadialGradient(cx, cy, Math.max(1, rad), new int[]{0x669FCDB3, 0x339FCDB3, 0x009FCDB3}, new float[]{0, 0.7f, 1}, Shader.TileMode.CLAMP));
            cv.drawCircle(cx, cy, rad, fill);
            cv.drawCircle(cx, cy, max, ring);
            ring.setColor(0x14EAF2EC);
            cv.drawCircle(cx, cy, max * 0.35f, ring);
            ring.setColor(0x33EAF2EC);
        }
    }
}
