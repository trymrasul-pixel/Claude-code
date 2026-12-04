package kz.kestesi.widget;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.View;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Сетка выбора фона: «Из интернета» (100 фото Unsplash через Lorem Picsum), «Своё фото»
 * и все встроенные фоны по категориям. Встраивается в экран настройки.
 */
final class BgPicker {

    interface Listener { void picked(Backgrounds.Bg bg); }

    static final int REQ_PHOTO = 7301;
    private static final int COLS = 3;

    private final Activity a;
    private final LinearLayout list;
    private final Listener listener;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private final ExecutorService pool = Executors.newFixedThreadPool(4);
    private final List<FrameLayout> tiles = new ArrayList<>();
    private String current;
    private LinearLayout netBox;
    private boolean busy;

    BgPicker(Activity a, LinearLayout list, String current, Listener l) {
        this.a = a; this.list = list; this.current = current; this.listener = l;
        build();
    }

    void close() { pool.shutdownNow(); }

    // ── сборка ──────────────────────────────────────────────────
    private void build() {
        header("Из интернета", "100 фото · Unsplash");
        netBox = new LinearLayout(a);
        netBox.setOrientation(LinearLayout.VERTICAL);
        list.addView(netBox, new LinearLayout.LayoutParams(-1, -2));
        loadNet();

        header("Своё фото", "из галереи");
        List<View> own = new ArrayList<>();
        own.add(addPhotoTile());
        if (current != null && current.startsWith("photo:")) own.add(tile(Backgrounds.byKey(current), null));
        grid(own);

        for (int cat = 0; cat < Backgrounds.CATEGORIES.length; cat++) {
            List<View> items = new ArrayList<>();
            for (Backgrounds.Bg bg : Backgrounds.ALL) if (bg.category == cat) items.add(tile(bg, null));
            header(Backgrounds.CATEGORIES[cat], items.size() + " фонов");
            grid(items);
        }
    }

    private void header(String name, String note) {
        LinearLayout h = new LinearLayout(a);
        h.setGravity(Gravity.BOTTOM);
        h.addView(Ui.text(a, name, 20, Ui.INK, "serif"), new LinearLayout.LayoutParams(0, -2, 1));
        h.addView(Ui.kicker(a, note, Ui.MUTED));
        list.addView(h, Ui.margins(a, 0, 26, 0, 12));
    }

    private void grid(List<View> items) { grid(list, items); }

    private void grid(LinearLayout into, List<View> items) {
        LinearLayout row = null;
        for (int i = 0; i < items.size(); i++) {
            if (i % COLS == 0) {
                row = new LinearLayout(a);
                into.addView(row, Ui.margins(a, 0, 0, 0, 12));
            }
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, -2, 1);
            lp.setMarginEnd(i % COLS == COLS - 1 ? 0 : Ui.dp(a, 10));
            row.addView(items.get(i), lp);
        }
        int rest = items.size() % COLS;
        if (rest != 0) for (int k = rest; k < COLS; k++) {
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, 1, 1);
            lp.setMarginEnd(k == COLS - 1 ? 0 : Ui.dp(a, 10));
            row.addView(new View(a), lp);
        }
    }

    // ── плитка ──────────────────────────────────────────────────
    private FrameLayout frame() {
        FrameLayout pic = new FrameLayout(a);
        GradientDrawable shape = new GradientDrawable();
        shape.setCornerRadius(Ui.dp(a, 14));
        shape.setColor(0xFFE6E0D3);
        pic.setBackground(shape);
        pic.setClipToOutline(true);
        return pic;
    }

    /** Плитка фона. thumb != null — готовая миниатюра (фото из интернета). */
    private View tile(final Backgrounds.Bg bg, Bitmap thumb) {
        LinearLayout box = new LinearLayout(a);
        box.setOrientation(LinearLayout.VERTICAL);
        FrameLayout pic = frame();
        ImageView iv = new ImageView(a);
        iv.setScaleType(ImageView.ScaleType.CENTER_CROP);
        if (thumb != null) {
            pic.addView(iv, new FrameLayout.LayoutParams(-1, -1));
            iv.setImageBitmap(thumb);
        } else if (bg.file != null) {
            pic.addView(iv, new FrameLayout.LayoutParams(-1, -1));
            iv.setImageBitmap(Img.load(a, bg.file, 300));
        } else {
            pic.addView(Ui.wallpaper(a), new FrameLayout.LayoutParams(-1, -1));
            if (bg.res != 0) {
                if (bg.raster) iv.setImageBitmap(Ui.thumb(a, bg.res, 4));
                else iv.setImageDrawable(a.getDrawable(bg.res));
                FrameLayout.LayoutParams ip = new FrameLayout.LayoutParams(-1, -1);
                int inset = Ui.dp(a, 7);
                ip.setMargins(inset, inset, inset, inset);
                pic.addView(iv, ip);
            }
        }
        if (thumb == null) {
            LinearLayout sample = new LinearLayout(a);
            sample.setOrientation(LinearLayout.VERTICAL);
            sample.setPadding(Ui.dp(a, 14), Ui.dp(a, 12), Ui.dp(a, 10), Ui.dp(a, 10));
            TextView aa = Ui.text(a, "Физика", 15, bg.text, "sans-serif-medium");
            TextView tm = Ui.text(a, "24:59", 12, bg.accent, "sans-serif-medium");
            if (bg.shadow) {
                aa.setShadowLayer(Ui.dp(a, 3), 0, Ui.dp(a, 1), 0xD9000000);
                tm.setShadowLayer(Ui.dp(a, 3), 0, Ui.dp(a, 1), 0xD9000000);
            }
            sample.addView(aa);
            sample.addView(tm, Ui.margins(a, 0, 4, 0, 0));
            pic.addView(sample, new FrameLayout.LayoutParams(-1, -1));
        }
        pic.setContentDescription(bg.key);
        mark(pic, bg.key.equals(current));
        tiles.add(pic);
        box.addView(pic, new LinearLayout.LayoutParams(-1, Ui.dp(a, 78)));
        TextView name = Ui.text(a, bg.name, 12, Ui.INK, "sans-serif");
        name.setMaxLines(1);
        name.setEllipsize(android.text.TextUtils.TruncateAt.END);
        box.addView(name, Ui.margins(a, 2, 6, 0, 0));
        box.setClickable(true);
        box.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) { choose(bg); }
        });
        return box;
    }

    private void mark(FrameLayout pic, boolean on) {
        if (!on) { pic.setForeground(null); return; }
        GradientDrawable sel = new GradientDrawable();
        sel.setCornerRadius(Ui.dp(a, 14));
        sel.setStroke(Ui.dp(a, 3), Ui.INK);
        pic.setForeground(sel);
    }

    private void choose(Backgrounds.Bg bg) {
        current = bg.key;
        for (FrameLayout p : tiles) mark(p, bg.key.contentEquals(p.getContentDescription()));
        listener.picked(bg);
    }

    // ── своё фото ───────────────────────────────────────────────
    private View addPhotoTile() {
        LinearLayout box = new LinearLayout(a);
        box.setOrientation(LinearLayout.VERTICAL);
        FrameLayout pic = frame();
        GradientDrawable dash = new GradientDrawable();
        dash.setCornerRadius(Ui.dp(a, 14));
        dash.setColor(Ui.CARD);
        dash.setStroke(Ui.dp(a, 1), Ui.MUTED, Ui.dp(a, 5), Ui.dp(a, 4));
        pic.setBackground(dash);
        TextView plus = Ui.text(a, "+", 30, Ui.INK, "serif");
        plus.setGravity(Gravity.CENTER);
        pic.addView(plus, new FrameLayout.LayoutParams(-1, -1));
        box.addView(pic, new LinearLayout.LayoutParams(-1, Ui.dp(a, 78)));
        box.addView(Ui.text(a, "Выбрать фото", 12, Ui.INK, "sans-serif"), Ui.margins(a, 2, 6, 0, 0));
        box.setClickable(true);
        box.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) {
                Intent i = new Intent(Intent.ACTION_GET_CONTENT).setType("image/*").addCategory(Intent.CATEGORY_OPENABLE);
                try { a.startActivityForResult(i, REQ_PHOTO); } catch (Exception e) { toast("Нет приложения галереи"); }
            }
        });
        return box;
    }

    /** Вызвать из onActivityResult экрана. true — результат наш. */
    boolean onResult(int req, int res, Intent data) {
        if (req != REQ_PHOTO) return false;
        if (res != Activity.RESULT_OK || data == null || data.getData() == null) return true;
        final Uri src = data.getData();
        work("Готовлю фото…", new Job() {
            @Override public Backgrounds.Bg run() {
                String name = "photo_" + System.currentTimeMillis() + ".jpg";
                if (!Img.copyScaled(a, src, "tmp_" + name, 1100)) return null;
                Bitmap b = Img.load(a, "tmp_" + name, 1100);
                Img.file(a, "tmp_" + name).delete();
                if (b == null) return null;
                Img.save(a, name, Draw.darken(b), false);
                cleanupPhotos(name);
                return Backgrounds.byKey("photo:" + name);
            }
        });
        return true;
    }

    /** Старые свои фото, которые не стоят ни на одном виджете, удаляем. */
    private void cleanupPhotos(String keep) {
        java.util.Set<String> used = new java.util.HashSet<>();
        for (Object v : a.getSharedPreferences("widgets", 0).getAll().values()) if (v instanceof String) used.add((String) v);
        File[] files = Img.dir(a).listFiles();
        if (files == null) return;
        for (File f : files) {
            String n = f.getName();
            if (n.startsWith("photo_") && !n.equals(keep) && !used.contains("photo:" + n)) f.delete();
        }
    }

    // ── из интернета ────────────────────────────────────────────
    private void loadNet() {
        netBox.removeAllViews();
        final TextView wait = Ui.text(a, "Загружаю подборку…", 14, Ui.MUTED, "sans-serif");
        netBox.addView(wait);
        pool.execute(new Runnable() {
            @Override public void run() {
                final JSONArray arr = Net.picsumList(a);
                ui.post(new Runnable() { @Override public void run() { showNet(arr); } });
            }
        });
    }

    private void showNet(JSONArray arr) {
        if (a.isFinishing()) return;
        netBox.removeAllViews();
        if (arr.length() == 0) {
            TextView t = Ui.text(a, "Нет интернета — подборка загрузится, когда появится связь.", 14, Ui.MUTED, "sans-serif");
            t.setLineSpacing(0, 1.2f);
            netBox.addView(t);
            TextView retry = Ui.button(a, "Повторить", false);
            retry.setOnClickListener(new View.OnClickListener() { @Override public void onClick(View v) { loadNet(); } });
            netBox.addView(retry, Ui.margins(a, 0, 12, 0, 0));
            return;
        }
        List<View> items = new ArrayList<>();
        for (int i = 0; i < arr.length(); i++) {
            JSONObject o = arr.optJSONObject(i);
            if (o == null) continue;
            items.add(netTile(o.optString("id"), o.optString("author")));
        }
        grid(netBox, items);
        TextView credit = Ui.text(a, "Фото: авторы Unsplash, через Lorem Picsum. Выбранное фото слегка затемняется, чтобы текст читался.", 12, Ui.MUTED, "sans-serif");
        credit.setLineSpacing(0, 1.2f);
        netBox.addView(credit, Ui.margins(a, 0, 2, 0, 0));
    }

    private View netTile(final String id, final String author) {
        LinearLayout box = new LinearLayout(a);
        box.setOrientation(LinearLayout.VERTICAL);
        final FrameLayout pic = frame();
        final ImageView iv = new ImageView(a);
        iv.setScaleType(ImageView.ScaleType.CENTER_CROP);
        pic.addView(iv, new FrameLayout.LayoutParams(-1, -1));
        final String key = "net:" + id;
        pic.setContentDescription(key);
        mark(pic, key.equals(current));
        tiles.add(pic);
        box.addView(pic, new LinearLayout.LayoutParams(-1, Ui.dp(a, 78)));
        TextView name = Ui.text(a, author, 12, Ui.INK, "sans-serif");
        name.setMaxLines(1);
        name.setEllipsize(android.text.TextUtils.TruncateAt.END);
        box.addView(name, Ui.margins(a, 2, 6, 0, 0));
        pool.execute(new Runnable() {
            @Override public void run() {
                File dir = new File(a.getCacheDir(), "picsum");
                dir.mkdirs();
                File f = new File(dir, id + ".jpg");
                if (!f.exists() && !Net.download("https://picsum.photos/id/" + id + "/240/160", f)) return;
                BitmapFactory.Options o = new BitmapFactory.Options();
                o.inPreferredConfig = Bitmap.Config.RGB_565;
                final Bitmap b = BitmapFactory.decodeFile(f.getPath(), o);
                if (b != null) ui.post(new Runnable() { @Override public void run() { iv.setImageBitmap(b); } });
            }
        });
        box.setClickable(true);
        box.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) {
                final String file = "net_" + id + ".jpg";
                if (Img.exists(a, file)) { choose(Backgrounds.byKey(key)); return; }
                work("Загружаю фото…", new Job() {
                    @Override public Backgrounds.Bg run() {
                        File tmp = new File(a.getCacheDir(), "net_full.jpg");
                        if (!Net.download("https://picsum.photos/id/" + id + "/900/700", tmp)) return null;
                        Bitmap b = BitmapFactory.decodeFile(tmp.getPath());
                        tmp.delete();
                        if (b == null) return null;
                        Img.save(a, file, Draw.darken(b), false);
                        return Backgrounds.byKey(key);
                    }
                });
            }
        });
        return box;
    }

    // ── фоновая работа ──────────────────────────────────────────
    private interface Job { Backgrounds.Bg run(); }

    private void work(String msg, final Job job) {
        if (busy) return;
        busy = true;
        toast(msg);
        pool.execute(new Runnable() {
            @Override public void run() {
                Backgrounds.Bg r = null;
                try { r = job.run(); } catch (Exception ignored) {}
                final Backgrounds.Bg res = r;
                ui.post(new Runnable() {
                    @Override public void run() {
                        busy = false;
                        if (a.isFinishing()) return;
                        if (res == null) toast("Не получилось — проверьте интернет");
                        else choose(res);
                    }
                });
            }
        });
    }

    private void toast(String s) { Toast.makeText(a, s, Toast.LENGTH_SHORT).show(); }
}
