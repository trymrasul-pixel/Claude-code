package kz.kestesi.widget;

import android.app.AppOpsManager;
import android.app.usage.UsageEvents;
import android.app.usage.UsageStatsManager;
import android.content.ContentUris;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.database.Cursor;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.HandlerThread;
import android.os.Process;
import android.provider.MediaStore;

import java.util.ArrayList;
import java.util.Calendar;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.Set;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;

/** Данные с телефона, которые читаются в фоне: шаги, экранное время, пульс, фото из галереи. */
final class Sensors {

    static Set<Integer> kindsOnScreen(Context c) {
        Set<Integer> out = new HashSet<>();
        for (int id : Cards.allIds(c)) { Kinds.Kind k = Cards.kindOf(c, id); if (k != null) out.add(k.id); }
        return out;
    }

    /** Вызывается из фонового потока. */
    static void refresh(Context c) {
        Set<Integer> on = kindsOnScreen(c);
        if (on.contains(41)) steps(c);
        if (on.contains(48)) usage(c);
        if (on.contains(44)) heart(c);
        if (on.contains(83)) memories(c, false);
        if (on.contains(84)) randomPhoto(c, false);
    }

    private static boolean busy;

    /** Выполнить в фоне и перерисовать виджеты. */
    static synchronized void background(final Context c, final Runnable r) {
        if (busy) return;
        busy = true;
        new Thread(new Runnable() {
            @Override public void run() {
                try { r.run(); } catch (Exception ignored) {} finally {
                    synchronized (Sensors.class) { busy = false; }
                    Cards.updateAll(c);
                }
            }
        }).start();
    }

    // ── шаги ────────────────────────────────────────────────────
    static void steps(Context c) {
        if (!Kx.granted(c, Kinds.STEPS)) return;
        SensorManager sm = c.getSystemService(SensorManager.class);
        Sensor sensor = sm == null ? null : sm.getDefaultSensor(Sensor.TYPE_STEP_COUNTER);
        Store s = new Store(c);
        if (sensor == null) { s.put("steps.none", true); return; }
        final float[] val = {-1};
        final CountDownLatch latch = new CountDownLatch(1);
        HandlerThread ht = new HandlerThread("steps");
        ht.start();
        SensorEventListener l = new SensorEventListener() {
            @Override public void onSensorChanged(SensorEvent e) { val[0] = e.values[0]; latch.countDown(); }
            @Override public void onAccuracyChanged(Sensor sensor, int accuracy) {}
        };
        sm.registerListener(l, sensor, SensorManager.SENSOR_DELAY_NORMAL, new Handler(ht.getLooper()));
        try { latch.await(4, TimeUnit.SECONDS); } catch (InterruptedException ignored) {}
        sm.unregisterListener(l);
        ht.quitSafely();
        if (val[0] < 0) return;
        long raw = (long) val[0];
        String today = Store.today();
        long last = s.l("steps.raw", -1);
        long count = today.equals(s.str("steps.day", "")) ? s.l("steps.today", 0) : 0;
        long delta = last < 0 ? 0 : raw >= last ? raw - last : raw; // после перезагрузки счётчик начинается с нуля
        if (delta > 30000) delta = 0;
        s.put("steps.raw", raw).put("steps.day", today).put("steps.today", count + delta).put("steps.time", System.currentTimeMillis());
    }

    // ── экранное время ──────────────────────────────────────────
    static boolean usageGranted(Context c) {
        AppOpsManager ao = c.getSystemService(AppOpsManager.class);
        if (ao == null) return false;
        int m = ao.unsafeCheckOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), c.getPackageName());
        return m == AppOpsManager.MODE_ALLOWED;
    }

    static void usage(Context c) {
        if (!usageGranted(c)) return;
        UsageStatsManager um = c.getSystemService(UsageStatsManager.class);
        long start = Store.midnight(Calendar.getInstance()).getTimeInMillis(), end = System.currentTimeMillis();
        UsageEvents ev = um.queryEvents(start, end);
        Map<String, Long> fg = new HashMap<>(), open = new HashMap<>();
        UsageEvents.Event e = new UsageEvents.Event();
        while (ev.hasNextEvent()) {
            ev.getNextEvent(e);
            String p = e.getPackageName();
            int t = e.getEventType();
            if (t == UsageEvents.Event.ACTIVITY_RESUMED) open.put(p, e.getTimeStamp());
            else if (t == UsageEvents.Event.ACTIVITY_PAUSED || t == UsageEvents.Event.ACTIVITY_STOPPED) {
                Long st = open.remove(p);
                if (st != null) fg.put(p, (fg.containsKey(p) ? fg.get(p) : 0L) + e.getTimeStamp() - st);
            }
        }
        for (Map.Entry<String, Long> o : open.entrySet()) fg.put(o.getKey(), (fg.containsKey(o.getKey()) ? fg.get(o.getKey()) : 0L) + end - o.getValue());
        // рабочий стол не считаем
        PackageManager pm = c.getPackageManager();
        ResolveInfo home = pm.resolveActivity(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME), 0);
        if (home != null) fg.remove(home.activityInfo.packageName);
        fg.remove("com.android.systemui");
        List<Map.Entry<String, Long>> list = new ArrayList<>(fg.entrySet());
        Collections.sort(list, new Comparator<Map.Entry<String, Long>>() {
            @Override public int compare(Map.Entry<String, Long> a, Map.Entry<String, Long> b) { return Long.compare(b.getValue(), a.getValue()); }
        });
        long total = 0;
        StringBuilder top = new StringBuilder();
        int n = 0;
        for (Map.Entry<String, Long> x : list) {
            total += x.getValue();
            if (n < 8 && x.getValue() >= 60_000) {
                String label = x.getKey();
                try { ApplicationInfo ai = pm.getApplicationInfo(x.getKey(), 0); label = pm.getApplicationLabel(ai).toString(); } catch (Exception ignored) {}
                top.append(label.replace("|", " ")).append('|').append(x.getValue()).append('\n');
                n++;
            }
        }
        new Store(c).put("screen.total", total).put("screen.top", top.toString()).put("screen.time", end);
    }

    // ── пульс (Health Connect, Android 14+) ─────────────────────
    static void heart(Context c) {
        if (Build.VERSION.SDK_INT < 34 || !Kx.granted(c, Kinds.HEART)) return;
        try { HeartRate.read(c); } catch (Throwable ignored) {}
    }

    // ── фото ────────────────────────────────────────────────────
    static void memories(Context c, boolean force) {
        Store s = new Store(c);
        if (!Kx.granted(c, Kinds.PHOTOS)) return;
        if (!force && Store.today().equals(s.str("mem.day", "")) && Img.exists(c, "mem.jpg")) return;
        Calendar now = Calendar.getInstance();
        for (int years = 1; years <= 8; years++) {
            for (int spread = 0; spread <= 1; spread++) {
                Calendar a = Store.midnight(now); a.add(Calendar.YEAR, -years); a.add(Calendar.DAY_OF_YEAR, -spread * 3);
                Calendar b = (Calendar) a.clone(); b.add(Calendar.DAY_OF_YEAR, 1 + spread * 6);
                List<long[]> found = query(c, MediaStore.Images.Media.DATE_TAKEN + ">=? AND " + MediaStore.Images.Media.DATE_TAKEN + "<?",
                        new String[]{String.valueOf(a.getTimeInMillis()), String.valueOf(b.getTimeInMillis())}, 200);
                if (!found.isEmpty()) {
                    long[] pick = found.get(new Random(Store.epochDay()).nextInt(found.size()));
                    Uri u = ContentUris.withAppendedId(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, pick[0]);
                    if (Img.copyScaled(c, u, "mem.jpg", 900)) {
                        s.put("mem.day", Store.today()).put("mem.taken", pick[1]).put("mem.uri", u.toString()).put("mem.years", years)
                                .put("mem.count", found.size());
                        return;
                    }
                }
            }
        }
        s.put("mem.day", Store.today()).put("mem.taken", 0L).remove("mem.uri");
        Img.file(c, "mem.jpg").delete();
    }

    static void randomPhoto(Context c, boolean force) {
        Store s = new Store(c);
        if (!Kx.granted(c, Kinds.PHOTOS)) return;
        long hour = System.currentTimeMillis() / 3_600_000L;
        if (!force && s.l("rnd.hour", -1) == hour && Img.exists(c, "rnd.jpg")) return;
        List<long[]> all = query(c, null, null, 5000);
        if (all.isEmpty()) return;
        long[] pick = all.get(new Random().nextInt(all.size()));
        Uri u = ContentUris.withAppendedId(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, pick[0]);
        if (Img.copyScaled(c, u, "rnd.jpg", 900))
            s.put("rnd.hour", hour).put("rnd.taken", pick[1]).put("rnd.uri", u.toString());
    }

    private static List<long[]> query(Context c, String sel, String[] args, int limit) {
        List<long[]> out = new ArrayList<>();
        try (Cursor cur = c.getContentResolver().query(MediaStore.Images.Media.EXTERNAL_CONTENT_URI,
                new String[]{MediaStore.Images.Media._ID, MediaStore.Images.Media.DATE_TAKEN}, sel, args,
                MediaStore.Images.Media.DATE_TAKEN + " DESC")) {
            while (cur != null && cur.moveToNext() && out.size() < limit) out.add(new long[]{cur.getLong(0), cur.getLong(1)});
        } catch (Exception ignored) {
        }
        return out;
    }

    private Sensors() {}
}
