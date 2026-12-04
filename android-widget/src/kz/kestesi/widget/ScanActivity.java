package kz.kestesi.widget;

import android.app.Activity;
import android.content.ClipData;
import android.content.ContentValues;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Matrix;
import android.graphics.Paint;
import android.graphics.pdf.PdfDocument;
import android.media.ExifInterface;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.provider.MediaStore;
import android.view.Gravity;
import android.view.View;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.Locale;

/**
 * Сканер документов: снимок камерой → обесцвечивание, выравнивание яркости и контраст →
 * многостраничный PDF в «Документы/Сабақ».
 */
public class ScanActivity extends Activity {

    private static final int REQ_CAM = 1;
    private final List<Bitmap> pages = new ArrayList<>();
    private final Handler ui = new Handler(Looper.getMainLooper());
    private LinearLayout strip;
    private TextView status, save;
    private ImageView big;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        LinearLayout col = Ui.page(this);
        col.addView(Ui.kicker(this, "Снимок → скан → PDF", Ui.MUTED));
        col.addView(Ui.text(this, "Сканер", 40, Ui.INK, "serif"), Ui.margins(this, 0, 8, 0, 16));
        big = new ImageView(this);
        big.setAdjustViewBounds(true);
        big.setBackgroundColor(Ui.CARD);
        big.setScaleType(ImageView.ScaleType.FIT_CENTER);
        col.addView(big, new LinearLayout.LayoutParams(-1, Ui.dp(this, 380)));
        status = Ui.text(this, "Положите лист на тёмный стол и снимайте сверху, при хорошем свете.", 14, Ui.MUTED, "sans-serif");
        status.setLineSpacing(0, 1.2f);
        col.addView(status, Ui.margins(this, 0, 12, 0, 0));
        android.widget.HorizontalScrollView hs = new android.widget.HorizontalScrollView(this);
        strip = new LinearLayout(this);
        hs.addView(strip);
        col.addView(hs, Ui.margins(this, 0, 14, 0, 0));

        LinearLayout row = new LinearLayout(this);
        row.setGravity(Gravity.CENTER_VERTICAL);
        TextView shot = Ui.button(this, "+ Страница", false);
        shot.setOnClickListener(new View.OnClickListener() { @Override public void onClick(View v) { camera(); } });
        row.addView(shot, new LinearLayout.LayoutParams(0, -2, 1));
        save = Ui.button(this, "Сохранить PDF", true);
        save.setOnClickListener(new View.OnClickListener() { @Override public void onClick(View v) { savePdf(); } });
        LinearLayout.LayoutParams sp = new LinearLayout.LayoutParams(0, -2, 1);
        sp.setMarginStart(Ui.dp(this, 10));
        row.addView(save, sp);
        col.addView(row, Ui.margins(this, 0, 18, 0, 0));
        save.setEnabled(false);
        save.setAlpha(0.35f);
        if (b == null) camera();
    }

    private void camera() {
        Uri out = Uri.parse("content://" + Img.AUTH + "/" + ImgProvider.SCAN_TMP);
        Intent i = new Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT, out)
                .addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
        i.setClipData(ClipData.newRawUri("scan", out));
        try { startActivityForResult(i, REQ_CAM); }
        catch (Exception e) { status.setText("Не нашлось приложения камеры"); }
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        if (req != REQ_CAM) return;
        if (res != RESULT_OK) { if (pages.isEmpty()) finish(); return; }
        status.setText("Обрабатываю…");
        new Thread(new Runnable() {
            @Override public void run() {
                final Bitmap page = process(Img.file(ScanActivity.this, ImgProvider.SCAN_TMP));
                Img.file(ScanActivity.this, ImgProvider.SCAN_TMP).delete();
                ui.post(new Runnable() {
                    @Override public void run() {
                        if (page == null) { status.setText("Снимок не получился — попробуйте ещё раз"); return; }
                        pages.add(page);
                        big.setImageBitmap(page);
                        addThumb(page);
                        status.setText(Store.plural(pages.size(), "страница", "страницы", "страниц")
                                + " · можно добавить ещё или сохранить");
                        save.setEnabled(true);
                        save.setAlpha(1f);
                    }
                });
            }
        }).start();
    }

    private void addThumb(Bitmap b) {
        ImageView iv = new ImageView(this);
        iv.setScaleType(ImageView.ScaleType.CENTER_CROP);
        iv.setImageBitmap(b);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(Ui.dp(this, 54), Ui.dp(this, 72));
        lp.setMarginEnd(Ui.dp(this, 8));
        strip.addView(iv, lp);
    }

    /** Поворот по EXIF, серый, «вытягивание» уровней по гистограмме, лёгкий контраст. */
    static Bitmap process(File f) {
        if (!f.exists() || f.length() == 0) return null;
        BitmapFactory.Options o = new BitmapFactory.Options();
        o.inJustDecodeBounds = true;
        BitmapFactory.decodeFile(f.getPath(), o);
        int s = 1;
        while (Math.max(o.outWidth, o.outHeight) / (s * 2) >= 2000) s *= 2;
        BitmapFactory.Options o2 = new BitmapFactory.Options();
        o2.inSampleSize = s;
        Bitmap src = BitmapFactory.decodeFile(f.getPath(), o2);
        if (src == null) return null;
        int rot = 0;
        try {
            int or = new ExifInterface(f.getPath()).getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL);
            rot = or == ExifInterface.ORIENTATION_ROTATE_90 ? 90 : or == ExifInterface.ORIENTATION_ROTATE_180 ? 180 : or == ExifInterface.ORIENTATION_ROTATE_270 ? 270 : 0;
        } catch (Exception ignored) {}
        if (rot != 0) {
            Matrix m = new Matrix();
            m.postRotate(rot);
            src = Bitmap.createBitmap(src, 0, 0, src.getWidth(), src.getHeight(), m, true);
        }
        int w = src.getWidth(), h = src.getHeight();
        int[] px = new int[w * h];
        src.getPixels(px, 0, w, 0, 0, w, h);
        int[] hist = new int[256];
        for (int i = 0; i < px.length; i++) {
            int c = px[i];
            int y = (((c >> 16) & 255) * 299 + ((c >> 8) & 255) * 587 + (c & 255) * 114) / 1000;
            px[i] = y;
            hist[y]++;
        }
        // чёрная и белая точки: 1% и 92% (бумага — светлая масса)
        int lo = 0, hi = 255, acc = 0;
        for (int i = 0; i < 256; i++) { acc += hist[i]; if (acc > px.length * 0.01) { lo = i; break; } }
        acc = 0;
        for (int i = 0; i < 256; i++) { acc += hist[i]; if (acc > px.length * 0.92) { hi = i; break; } }
        if (hi - lo < 40) { lo = Math.max(0, lo - 20); hi = Math.min(255, hi + 20); }
        int[] lut = new int[256];
        for (int i = 0; i < 256; i++) {
            double v = Math.max(0, Math.min(1, (i - lo) / (double) (hi - lo)));
            v = v < 0.5 ? 2 * v * v : 1 - 2 * (1 - v) * (1 - v); // S-кривая
            v = Math.pow(v, 0.9);
            int g = (int) Math.round(v * 255);
            lut[i] = 0xFF000000 | (g << 16) | (g << 8) | g;
        }
        for (int i = 0; i < px.length; i++) px[i] = lut[px[i]];
        Bitmap out = Bitmap.createBitmap(w, h, Bitmap.Config.RGB_565);
        out.setPixels(px, 0, w, 0, 0, w, h);
        return out;
    }

    private void savePdf() {
        if (pages.isEmpty()) return;
        save.setEnabled(false);
        status.setText("Сохраняю PDF…");
        new Thread(new Runnable() {
            @Override public void run() {
                final String uri = writePdf();
                ui.post(new Runnable() {
                    @Override public void run() {
                        if (uri == null) { status.setText("Не удалось сохранить"); save.setEnabled(true); return; }
                        Store st = new Store(ScanActivity.this);
                        st.add("scan.count", 1);
                        st.put("scan.last", uri);
                        Cards.updateAll(ScanActivity.this);
                        Toast.makeText(ScanActivity.this, Build.VERSION.SDK_INT >= 29 ? "PDF сохранён в «Документы/Сабақ»" : "PDF сохранён", Toast.LENGTH_LONG).show();
                        finish();
                    }
                });
            }
        }).start();
    }

    private String writePdf() {
        PdfDocument doc = new PdfDocument();
        Paint p = new Paint(Paint.FILTER_BITMAP_FLAG);
        int pw = 595, ph = 842, margin = 18; // A4 в пунктах
        for (int i = 0; i < pages.size(); i++) {
            Bitmap b = pages.get(i);
            PdfDocument.Page page = doc.startPage(new PdfDocument.PageInfo.Builder(pw, ph, i + 1).create());
            Canvas c = page.getCanvas();
            float k = Math.min((pw - 2f * margin) / b.getWidth(), (ph - 2f * margin) / b.getHeight());
            float dw = b.getWidth() * k, dh = b.getHeight() * k;
            c.save();
            c.translate((pw - dw) / 2f, (ph - dh) / 2f);
            c.scale(k, k);
            c.drawBitmap(b, 0, 0, p);
            c.restore();
            doc.finishPage(page);
        }
        String name = "Скан_" + new SimpleDateFormat("yyyy-MM-dd_HH-mm", Locale.US).format(new Date()) + ".pdf";
        try {
            if (Build.VERSION.SDK_INT >= 29) {
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
                v.put(MediaStore.MediaColumns.MIME_TYPE, "application/pdf");
                v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOCUMENTS + "/Сабақ");
                Uri u = getContentResolver().insert(MediaStore.Files.getContentUri("external"), v);
                if (u == null) return null;
                try (OutputStream o = getContentResolver().openOutputStream(u)) { doc.writeTo(o); }
                return u.toString();
            } else {
                String file = "scan_" + System.currentTimeMillis() + ".pdf";
                try (OutputStream o = new FileOutputStream(Img.file(this, file))) { doc.writeTo(o); }
                return "content://" + Img.AUTH + "/" + file;
            }
        } catch (Exception e) {
            return null;
        } finally {
            doc.close();
        }
    }
}
