package kz.kestesi.widget;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.graphics.Shader;
import android.graphics.Typeface;

import com.google.zxing.BarcodeFormat;
import com.google.zxing.EncodeHintType;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.qrcode.QRCodeWriter;
import com.google.zxing.qrcode.decoder.ErrorCorrectionLevel;

import java.util.HashMap;
import java.util.Map;
import java.util.Random;

/** Картинки, которые рисуются на телефоне и отдаются виджету файлом. */
final class Draw {

    private static Paint p(int color) {
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG);
        p.setColor(color);
        return p;
    }

    /** Сохранить, только если содержимое изменилось (по ключу) — иначе лаунчер будет зря перерисовывать. */
    static String save(Context c, String name, String stateKey, Bitmap b) {
        Store s = new Store(c);
        if (!stateKey.equals(s.str("draw." + name, "")) || !Img.exists(c, name)) {
            Img.save(c, name, b, true);
            s.put("draw." + name, stateKey);
        }
        return name;
    }

    static boolean fresh(Context c, String name, String stateKey) {
        return stateKey.equals(new Store(c).str("draw." + name, "")) && Img.exists(c, name);
    }

    // ── Луна ────────────────────────────────────────────────────
    static String moon(Context c, double age) {
        String key = "m" + Math.round(age * 4);
        if (fresh(c, "moon.png", key)) return "moon.png";
        int n = 240; float r = n / 2f - 6, cx = n / 2f;
        Bitmap b = Bitmap.createBitmap(n, n, Bitmap.Config.ARGB_8888);
        Canvas cv = new Canvas(b);
        Paint glow = p(0x22FFF3D6);
        cv.drawCircle(cx, cx, r + 5, glow);
        cv.drawCircle(cx, cx, r, p(0xFF2B2F3A));
        double k = Math.cos(2 * Math.PI * age / Astro.SYNODIC);
        boolean waxing = age < Astro.SYNODIC / 2;
        Paint lit = p(0xFFF4EBD6);
        lit.setShader(new LinearGradient(0, 0, n, n, 0xFFFFF8E8, 0xFFE2D3B1, Shader.TileMode.CLAMP));
        Path path = new Path();
        for (int y = 0; y < n; y++) {
            float dy = y + 0.5f - cx;
            if (Math.abs(dy) >= r) continue;
            float w = (float) Math.sqrt(r * r - dy * dy);
            float a, z;
            if (waxing) { a = (float) (k * w); z = w; } else { a = -w; z = (float) (-k * w); }
            if (z > a) path.addRect(cx + a, y, cx + z, y + 1, Path.Direction.CW);
        }
        cv.drawPath(path, lit);
        // кратеры
        Random rnd = new Random(7);
        Paint crater = p(0x18000000);
        for (int i = 0; i < 14; i++) {
            float x = cx + (rnd.nextFloat() - 0.5f) * r * 1.4f, y = cx + (rnd.nextFloat() - 0.5f) * r * 1.4f;
            cv.drawCircle(x, y, 4 + rnd.nextFloat() * 14, crater);
        }
        return save(c, "moon.png", key, b);
    }

    // ── Компас ветра ────────────────────────────────────────────
    static String compass(Context c, int dirFrom, int ink, int accent) {
        String key = dirFrom + ":" + ink + ":" + accent;
        if (fresh(c, "compass.png", key)) return "compass.png";
        int n = 240; float cx = n / 2f, r = n / 2f - 12;
        Bitmap b = Bitmap.createBitmap(n, n, Bitmap.Config.ARGB_8888);
        Canvas cv = new Canvas(b);
        Paint ring = p((ink & 0x00FFFFFF) | 0x55000000);
        ring.setStyle(Paint.Style.STROKE); ring.setStrokeWidth(2.5f);
        cv.drawCircle(cx, cx, r, ring);
        Paint tick = p((ink & 0x00FFFFFF) | 0x88000000); tick.setStrokeWidth(2);
        for (int i = 0; i < 36; i++) {
            double a = Math.toRadians(i * 10);
            float l = i % 9 == 0 ? 16 : 7;
            cv.drawLine(cx + (float) Math.sin(a) * r, cx - (float) Math.cos(a) * r,
                    cx + (float) Math.sin(a) * (r - l), cx - (float) Math.cos(a) * (r - l), tick);
        }
        Paint t = p(ink); t.setTextSize(26); t.setTextAlign(Paint.Align.CENTER); t.setTypeface(Typeface.create("sans-serif-medium", Typeface.NORMAL));
        String[] nesw = {"С", "В", "Ю", "З"};
        for (int i = 0; i < 4; i++) {
            double a = Math.toRadians(i * 90);
            cv.drawText(nesw[i], cx + (float) Math.sin(a) * (r - 34), cx - (float) Math.cos(a) * (r - 34) + 9, t);
        }
        // стрелка показывает, КУДА дует ветер
        cv.save();
        cv.rotate(dirFrom + 180, cx, cx);
        Path arrow = new Path();
        arrow.moveTo(cx, cx - r + 22);
        arrow.lineTo(cx + 15, cx + 18);
        arrow.lineTo(cx, cx + 6);
        arrow.lineTo(cx - 15, cx + 18);
        arrow.close();
        cv.drawPath(arrow, p(accent));
        Paint tail = p((ink & 0x00FFFFFF) | 0x66000000); tail.setStrokeWidth(4); tail.setStrokeCap(Paint.Cap.ROUND);
        cv.drawLine(cx, cx + 10, cx, cx + r - 26, tail);
        cv.restore();
        return save(c, "compass.png", key, b);
    }

    // ── Столбики осадков по часам ───────────────────────────────
    static String rainChart(Context c, int[] prob, String[] hours, int ink, int accent) {
        StringBuilder key = new StringBuilder();
        for (int v : prob) key.append(v).append(',');
        key.append(hours.length > 0 ? hours[0] : "").append(ink).append(accent);
        if (fresh(c, "rain.png", key.toString())) return "rain.png";
        int w = 720, h = 200;
        Bitmap b = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
        Canvas cv = new Canvas(b);
        int n = prob.length;
        float col = w / (float) n, top = 34, bottom = h - 34;
        Paint base = p((ink & 0x00FFFFFF) | 0x2E000000);
        Paint bar = p(accent);
        Paint lab = p((ink & 0x00FFFFFF) | 0x99000000); lab.setTextSize(22); lab.setTextAlign(Paint.Align.CENTER);
        Paint val = p(ink); val.setTextSize(22); val.setTextAlign(Paint.Align.CENTER);
        val.setTypeface(Typeface.create("sans-serif-medium", Typeface.NORMAL));
        for (int i = 0; i < n; i++) {
            float x = i * col + col * 0.22f, x2 = (i + 1) * col - col * 0.22f;
            cv.drawRoundRect(new RectF(x, top, x2, bottom), 6, 6, base);
            float y = bottom - (bottom - top) * prob[i] / 100f;
            if (prob[i] > 0) cv.drawRoundRect(new RectF(x, Math.min(y, bottom - 6), x2, bottom), 6, 6, bar);
            if (i % 2 == 0) cv.drawText(hours[i], (x + x2) / 2, h - 6, lab);
            if (prob[i] >= 20) cv.drawText(prob[i] + "", (x + x2) / 2, Math.min(y, bottom - 6) - 8, val);
        }
        return save(c, "rain.png", key.toString(), b);
    }

    // ── Палитра ─────────────────────────────────────────────────
    static String palette(Context c, int[] colors, String key) {
        if (fresh(c, "palette.png", key)) return "palette.png";
        int w = 1000, h = 520;
        Bitmap b = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
        Canvas cv = new Canvas(b);
        float gap = 14, cw = (w - gap * (colors.length - 1)) / colors.length;
        Paint t = p(0); t.setTextSize(30); t.setTypeface(Typeface.create("monospace", Typeface.NORMAL));
        for (int i = 0; i < colors.length; i++) {
            float x = i * (cw + gap);
            cv.drawRoundRect(new RectF(x, 0, x + cw, h), 26, 26, p(colors[i]));
            boolean dark = lum(colors[i]) < 0.5;
            t.setColor(dark ? 0xE6FFFFFF : 0xD916161A);
            cv.drawText(String.format("#%06X", colors[i] & 0xFFFFFF), x + 20, h - 28, t);
        }
        return save(c, "palette.png", key, b);
    }

    static double lum(int c) {
        return (0.2126 * Color.red(c) + 0.7152 * Color.green(c) + 0.0722 * Color.blue(c)) / 255.0;
    }

    // ── Образец шрифта ──────────────────────────────────────────
    private static final Map<String, Typeface> FONTS = new HashMap<>();

    static Typeface font(Context c, String file) {
        Typeface t = FONTS.get(file);
        if (t == null) {
            try { t = Typeface.createFromAsset(c.getAssets(), "fonts/" + file + ".ttf"); } catch (Exception e) { t = Typeface.SERIF; }
            FONTS.put(file, t);
        }
        return t;
    }

    static String specimen(Context c, String file, int ink, int accent) {
        String key = file + ink + ":" + accent;
        if (fresh(c, "font.png", key)) return "font.png";
        int w = 1000, h = 460;
        Bitmap b = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
        Canvas cv = new Canvas(b);
        Typeface tf = font(c, file);
        Paint big = p(ink); big.setTypeface(tf); big.setTextSize(230);
        cv.drawText("Аа", 0, 230, big);
        Paint acc = p(accent); acc.setTypeface(tf); acc.setTextSize(230);
        float aw = big.measureText("Аа");
        Paint mid = p(ink); mid.setTypeface(tf); mid.setTextSize(64);
        cv.drawText("Qq Gg Жж", aw + 50, 120, mid);
        Paint dim = p((ink & 0x00FFFFFF) | 0xA6000000); dim.setTypeface(tf); dim.setTextSize(48);
        cv.drawText("0123456789 №&?", aw + 50, 200, dim);
        Paint txt = p(ink); txt.setTypeface(tf); txt.setTextSize(44);
        cv.drawText("Съешь же ещё этих мягких", 0, 330, txt);
        cv.drawText("французских булок, да выпей чаю.", 0, 392, txt);
        Paint kz = p((ink & 0x00FFFFFF) | 0xA6000000); kz.setTypeface(tf); kz.setTextSize(40);
        cv.drawText("Қазақ әліпбиі: Әә Ғғ Ққ Ңң Өө Ұұ Үү Һһ Іі", 0, 448, kz);
        return save(c, "font.png", key, b);
    }

    // ── Питомец ─────────────────────────────────────────────────
    /** mood: 0 — грустный, 1 — нормально, 2 — счастлив; sleeping — спит. */
    static String pet(Context c, int mood, boolean sleeping, boolean eating) {
        String key = mood + ":" + sleeping + ":" + eating;
        if (fresh(c, "pet.png", key)) return "pet.png";
        int n = 300; float cx = n / 2f;
        Bitmap b = Bitmap.createBitmap(n, n, Bitmap.Config.ARGB_8888);
        Canvas cv = new Canvas(b);
        int body = 0xFFF2A65A, dark = 0xFF3A2A20;
        // уши
        Path ear = new Path();
        ear.moveTo(cx - 92, cx - 40); ear.lineTo(cx - 70, cx - 118); ear.lineTo(cx - 28, cx - 76); ear.close();
        ear.moveTo(cx + 92, cx - 40); ear.lineTo(cx + 70, cx - 118); ear.lineTo(cx + 28, cx - 76); ear.close();
        cv.drawPath(ear, p(body));
        Path inner = new Path();
        inner.moveTo(cx - 80, cx - 52); inner.lineTo(cx - 68, cx - 98); inner.lineTo(cx - 44, cx - 74); inner.close();
        inner.moveTo(cx + 80, cx - 52); inner.lineTo(cx + 68, cx - 98); inner.lineTo(cx + 44, cx - 74); inner.close();
        cv.drawPath(inner, p(0xFFF7C9A0));
        // тело-голова
        Paint bp = p(body);
        bp.setShader(new LinearGradient(0, cx - 100, 0, cx + 110, 0xFFF6B874, 0xFFE38B3F, Shader.TileMode.CLAMP));
        cv.drawOval(new RectF(cx - 110, cx - 90, cx + 110, cx + 112), bp);
        cv.drawOval(new RectF(cx - 60, cx + 10, cx + 60, cx + 100), p(0xFFFBE3C8));
        // щёки
        Paint cheek = p(0x55FF6B6B);
        cv.drawCircle(cx - 66, cx + 22, 16, cheek);
        cv.drawCircle(cx + 66, cx + 22, 16, cheek);
        Paint line = p(dark); line.setStyle(Paint.Style.STROKE); line.setStrokeWidth(7); line.setStrokeCap(Paint.Cap.ROUND);
        if (sleeping) {
            cv.drawArc(new RectF(cx - 62, cx - 18, cx - 26, cx + 8), 20, 140, false, line);
            cv.drawArc(new RectF(cx + 26, cx - 18, cx + 62, cx + 8), 20, 140, false, line);
            Paint z = p(0xCCFFFFFF); z.setTextSize(40); z.setTypeface(Typeface.create("sans-serif-medium", Typeface.BOLD));
            z.setShadowLayer(4, 0, 1, 0x66000000);
            cv.drawText("z", cx + 92, cx - 70, z);
            z.setTextSize(30);
            cv.drawText("z", cx + 120, cx - 100, z);
        } else if (mood == 2) {
            cv.drawArc(new RectF(cx - 62, cx - 20, cx - 26, cx + 12), 200, 140, false, line);
            cv.drawArc(new RectF(cx + 26, cx - 20, cx + 62, cx + 12), 200, 140, false, line);
        } else {
            Paint eye = p(dark);
            cv.drawOval(new RectF(cx - 56, cx - 22, cx - 32, cx + 8), eye);
            cv.drawOval(new RectF(cx + 32, cx - 22, cx + 56, cx + 8), eye);
            Paint hl = p(0xFFFFFFFF);
            cv.drawCircle(cx - 48, cx - 14, 5, hl);
            cv.drawCircle(cx + 40, cx - 14, 5, hl);
            if (mood == 0) {
                cv.drawLine(cx - 64, cx - 36, cx - 32, cx - 28, line);
                cv.drawLine(cx + 64, cx - 36, cx + 32, cx - 28, line);
            }
        }
        // нос и рот
        cv.drawOval(new RectF(cx - 10, cx + 12, cx + 10, cx + 24), p(dark));
        if (eating) {
            cv.drawOval(new RectF(cx - 16, cx + 34, cx + 16, cx + 62), p(0xFF7A2E2E));
        } else if (mood == 0 && !sleeping) {
            cv.drawArc(new RectF(cx - 22, cx + 40, cx + 22, cx + 70), 200, 140, false, line);
        } else {
            cv.drawArc(new RectF(cx - 24, cx + 18, cx, cx + 44), 0, 160, false, line);
            cv.drawArc(new RectF(cx, cx + 18, cx + 24, cx + 44), 20, 160, false, line);
        }
        return save(c, "pet.png", key, b);
    }

    // ── QR ──────────────────────────────────────────────────────
    static String qr(Context c, String text) {
        String key = String.valueOf(text.hashCode());
        if (fresh(c, "qr.png", key)) return "qr.png";
        try {
            Map<EncodeHintType, Object> hints = new HashMap<>();
            hints.put(EncodeHintType.CHARACTER_SET, "UTF-8");
            hints.put(EncodeHintType.ERROR_CORRECTION, ErrorCorrectionLevel.M);
            hints.put(EncodeHintType.MARGIN, 0);
            BitMatrix m = new QRCodeWriter().encode(text, BarcodeFormat.QR_CODE, 0, 0, hints);
            int modules = m.getWidth(), quiet = 3, cell = Math.max(4, 560 / (modules + 2 * quiet));
            int size = (modules + 2 * quiet) * cell;
            Bitmap b = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888);
            Canvas cv = new Canvas(b);
            cv.drawRoundRect(new RectF(0, 0, size, size), cell * 2.5f, cell * 2.5f, p(0xFFFFFFFF));
            Paint ink = p(0xFF16161A);
            for (int y = 0; y < modules; y++)
                for (int x = 0; x < modules; x++)
                    if (m.get(x, y)) {
                        float l = (x + quiet) * cell, t = (y + quiet) * cell;
                        cv.drawRoundRect(new RectF(l + 0.5f, t + 0.5f, l + cell - 0.5f, t + cell - 0.5f), cell * 0.3f, cell * 0.3f, ink);
                    }
            return save(c, "qr.png", key, b);
        } catch (Exception e) {
            return null;
        }
    }

    // ── Коллаж ──────────────────────────────────────────────────
    static String collage(Context c, String[] files, String key) {
        if (fresh(c, "collage.jpg", key)) return "collage.jpg";
        int n = 0;
        Bitmap[] bs = new Bitmap[files.length];
        for (int i = 0; i < files.length; i++) { bs[i] = Img.load(c, files[i], 700); if (bs[i] != null) n++; }
        if (n == 0) return null;
        int W = 900, H = 900, g = 6;
        Bitmap out = Bitmap.createBitmap(W, H, Bitmap.Config.RGB_565);
        Canvas cv = new Canvas(out);
        cv.drawColor(0xFF111111);
        RectF[] cells;
        if (n == 1) cells = new RectF[]{new RectF(0, 0, W, H)};
        else if (n == 2) cells = new RectF[]{new RectF(0, 0, W / 2f - g / 2f, H), new RectF(W / 2f + g / 2f, 0, W, H)};
        else if (n == 3) cells = new RectF[]{new RectF(0, 0, W * 0.6f - g / 2f, H), new RectF(W * 0.6f + g / 2f, 0, W, H / 2f - g / 2f),
                new RectF(W * 0.6f + g / 2f, H / 2f + g / 2f, W, H)};
        else cells = new RectF[]{new RectF(0, 0, W / 2f - g / 2f, H / 2f - g / 2f), new RectF(W / 2f + g / 2f, 0, W, H / 2f - g / 2f),
                new RectF(0, H / 2f + g / 2f, W / 2f - g / 2f, H), new RectF(W / 2f + g / 2f, H / 2f + g / 2f, W, H)};
        int j = 0;
        for (Bitmap b : bs) {
            if (b == null || j >= cells.length) continue;
            RectF dst = cells[j++];
            float sc = Math.max(dst.width() / b.getWidth(), dst.height() / b.getHeight());
            float sw = dst.width() / sc, sh = dst.height() / sc;
            android.graphics.Rect src = new android.graphics.Rect((int) ((b.getWidth() - sw) / 2), (int) ((b.getHeight() - sh) / 2),
                    (int) ((b.getWidth() + sw) / 2), (int) ((b.getHeight() + sh) / 2));
            cv.drawBitmap(b, src, dst, p(0xFFFFFFFF));
        }
        Img.save(c, "collage.jpg", out, false);
        new Store(c).put("draw.collage.jpg", key);
        return "collage.jpg";
    }

    /** Фото-фон для виджета: уменьшить и затемнить, чтобы текст читался. */
    static Bitmap darken(Bitmap src) {
        Bitmap b = src.copy(Bitmap.Config.ARGB_8888, true);
        Canvas cv = new Canvas(b);
        cv.drawColor(0x33000000);
        Paint g = new Paint();
        g.setShader(new LinearGradient(0, 0, 0, b.getHeight(), 0x26000000, 0x8C000000, Shader.TileMode.CLAMP));
        cv.drawRect(0, 0, b.getWidth(), b.getHeight(), g);
        return b;
    }

    private Draw() {}
}
