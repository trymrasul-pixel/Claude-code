package kz.kestesi.widget;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.net.Uri;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;

/** Картинки для виджетов: лежат в files/img и отдаются лаунчеру через ImgProvider. */
final class Img {
    static final String AUTH = "kz.kestesi.widget.img";

    static File dir(Context c) {
        File d = new File(c.getFilesDir(), "img");
        if (!d.exists()) d.mkdirs();
        return d;
    }

    static File file(Context c, String name) { return new File(dir(c), name); }

    static boolean exists(Context c, String name) { return name != null && file(c, name).length() > 0; }

    /** URI для RemoteViews. v — «версия», чтобы лаунчер не держал старую картинку в кэше. */
    static Uri uri(Context c, String name) {
        File f = file(c, name);
        Uri u = Uri.parse("content://" + AUTH + "/" + name + "?v=" + f.lastModified());
        for (String p : hosts(c)) {
            try { c.grantUriPermission(p, u, android.content.Intent.FLAG_GRANT_READ_URI_PERMISSION); } catch (Exception ignored) {}
        }
        return u;
    }

    private static java.util.List<String> hosts;

    /** Рабочие столы и системный интерфейс — им можно читать картинки виджетов. */
    static synchronized java.util.List<String> hosts(Context c) {
        if (hosts != null) return hosts;
        java.util.List<String> out = new java.util.ArrayList<>();
        android.content.Intent home = new android.content.Intent(android.content.Intent.ACTION_MAIN).addCategory(android.content.Intent.CATEGORY_HOME);
        for (android.content.pm.ResolveInfo r : c.getPackageManager().queryIntentActivities(home, 0)) {
            if (!out.contains(r.activityInfo.packageName)) out.add(r.activityInfo.packageName);
        }
        out.add("com.android.systemui");
        return hosts = out;
    }

    static void save(Context c, String name, Bitmap b, boolean png) {
        try (OutputStream o = new FileOutputStream(file(c, name))) {
            b.compress(png ? Bitmap.CompressFormat.PNG : Bitmap.CompressFormat.JPEG, png ? 100 : 88, o);
        } catch (Exception ignored) {
        }
    }

    /** Скопировать картинку из чужого Uri, уменьшив до maxSide. */
    static boolean copyScaled(Context c, Uri src, String name, int maxSide) {
        try {
            BitmapFactory.Options o = new BitmapFactory.Options();
            o.inJustDecodeBounds = true;
            try (InputStream in = c.getContentResolver().openInputStream(src)) { BitmapFactory.decodeStream(in, null, o); }
            int s = 1;
            while (Math.max(o.outWidth, o.outHeight) / (s * 2) >= maxSide) s *= 2;
            BitmapFactory.Options o2 = new BitmapFactory.Options();
            o2.inSampleSize = s;
            Bitmap b;
            try (InputStream in = c.getContentResolver().openInputStream(src)) { b = BitmapFactory.decodeStream(in, null, o2); }
            if (b == null) return false;
            float k = Math.min(1f, (float) maxSide / Math.max(b.getWidth(), b.getHeight()));
            if (k < 1f) b = Bitmap.createScaledBitmap(b, Math.round(b.getWidth() * k), Math.round(b.getHeight() * k), true);
            save(c, name, b, false);
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    static Bitmap load(Context c, String name, int maxSide) {
        File f = file(c, name);
        if (!f.exists()) return null;
        BitmapFactory.Options o = new BitmapFactory.Options();
        o.inJustDecodeBounds = true;
        BitmapFactory.decodeFile(f.getPath(), o);
        int s = 1;
        while (Math.max(o.outWidth, o.outHeight) / (s * 2) >= maxSide) s *= 2;
        BitmapFactory.Options o2 = new BitmapFactory.Options();
        o2.inSampleSize = s;
        return BitmapFactory.decodeFile(f.getPath(), o2);
    }

    private Img() {}
}
