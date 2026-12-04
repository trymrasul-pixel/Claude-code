package kz.kestesi.widget;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.hardware.display.DisplayManager;
import android.hardware.display.VirtualDisplay;
import android.media.MediaRecorder;
import android.media.projection.MediaProjection;
import android.media.projection.MediaProjectionManager;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.ParcelFileDescriptor;
import android.provider.MediaStore;
import android.util.DisplayMetrics;
import android.view.WindowManager;
import android.widget.Toast;

import java.io.File;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/** Запись экрана (видео, без звука) в «Фильмы/Сабақ». Остановка — из уведомления или с виджета. */
public class RecordService extends Service {

    static final String START = "kz.kestesi.widget.REC_START", STOP = "kz.kestesi.widget.REC_STOP";
    private static final int NOTE = 77;

    private MediaProjection projection;
    private VirtualDisplay display;
    private MediaRecorder recorder;
    private ParcelFileDescriptor pfd;
    private Uri videoUri;
    private File videoFile;

    @Override public IBinder onBind(Intent i) { return null; }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null || STOP.equals(intent.getAction())) { stop(); return START_NOT_STICKY; }
        if (!START.equals(intent.getAction()) || projection != null) return START_NOT_STICKY;
        Notification n = notification();
        if (Build.VERSION.SDK_INT >= 29) startForeground(NOTE, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION);
        else startForeground(NOTE, n);
        try {
            begin(intent.getIntExtra("code", 0), (Intent) intent.getParcelableExtra("data"));
        } catch (Exception e) {
            android.util.Log.w("Rec", "start", e);
            Toast.makeText(this, "Не удалось начать запись", Toast.LENGTH_LONG).show();
            cleanup(false);
        }
        return START_NOT_STICKY;
    }

    private void begin(int code, Intent data) throws Exception {
        MediaProjectionManager m = getSystemService(MediaProjectionManager.class);
        projection = m.getMediaProjection(code, data);
        if (projection == null) throw new IllegalStateException("no projection");
        projection.registerCallback(new MediaProjection.Callback() {
            @Override public void onStop() { stop(); }
        }, new Handler(Looper.getMainLooper()));

        DisplayMetrics dm = new DisplayMetrics();
        ((WindowManager) getSystemService(WINDOW_SERVICE)).getDefaultDisplay().getRealMetrics(dm);
        int w = dm.widthPixels, h = dm.heightPixels;
        float k = Math.min(1f, 1920f / Math.max(w, h));
        w = Math.round(w * k) / 16 * 16; h = Math.round(h * k) / 16 * 16;

        recorder = Build.VERSION.SDK_INT >= 31 ? new MediaRecorder(this) : new MediaRecorder();
        recorder.setVideoSource(MediaRecorder.VideoSource.SURFACE);
        recorder.setOutputFormat(MediaRecorder.OutputFormat.MPEG_4);
        recorder.setVideoEncoder(MediaRecorder.VideoEncoder.H264);
        recorder.setVideoSize(w, h);
        recorder.setVideoFrameRate(30);
        recorder.setVideoEncodingBitRate(8_000_000);
        String name = "Экран_" + new SimpleDateFormat("yyyy-MM-dd_HH-mm-ss", Locale.US).format(new Date()) + ".mp4";
        if (Build.VERSION.SDK_INT >= 29) {
            ContentValues v = new ContentValues();
            v.put(MediaStore.Video.Media.DISPLAY_NAME, name);
            v.put(MediaStore.Video.Media.MIME_TYPE, "video/mp4");
            v.put(MediaStore.Video.Media.RELATIVE_PATH, Environment.DIRECTORY_MOVIES + "/Сабақ");
            v.put(MediaStore.Video.Media.IS_PENDING, 1);
            videoUri = getContentResolver().insert(MediaStore.Video.Media.EXTERNAL_CONTENT_URI, v);
            pfd = getContentResolver().openFileDescriptor(videoUri, "w");
            recorder.setOutputFile(pfd.getFileDescriptor());
        } else {
            File dir = getExternalFilesDir(Environment.DIRECTORY_MOVIES);
            videoFile = new File(dir, name);
            recorder.setOutputFile(videoFile.getPath());
        }
        recorder.prepare();
        display = projection.createVirtualDisplay("sabak-rec", w, h, dm.densityDpi,
                DisplayManager.VIRTUAL_DISPLAY_FLAG_AUTO_MIRROR, recorder.getSurface(), null, null);
        recorder.start();
        new Store(this).put("rec.on", true).put("rec.start", System.currentTimeMillis());
        Cards.updateAll(this);
    }

    private Notification notification() {
        NotificationManager nm = getSystemService(NotificationManager.class);
        if (Build.VERSION.SDK_INT >= 26) nm.createNotificationChannel(new NotificationChannel("rec", "Запись экрана", NotificationManager.IMPORTANCE_LOW));
        PendingIntent stop = PendingIntent.getService(this, 1, new Intent(this, RecordService.class).setAction(STOP), PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, "rec") : new Notification.Builder(this);
        return b.setSmallIcon(R.drawable.i_videocam)
                .setContentTitle("Идёт запись экрана")
                .setContentText("Нажмите, чтобы остановить и сохранить")
                .setContentIntent(stop)
                .addAction(new Notification.Action.Builder(null, "Стоп", stop).build())
                .setOngoing(true)
                .setUsesChronometer(true)
                .setWhen(System.currentTimeMillis())
                .build();
    }

    private void stop() {
        if (projection == null && recorder == null) { cleanup(false); return; }
        cleanup(true);
    }

    private void cleanup(boolean keep) {
        boolean ok = keep;
        if (recorder != null) {
            try { recorder.stop(); } catch (Exception e) { ok = false; }
            recorder.release();
            recorder = null;
        }
        if (display != null) { display.release(); display = null; }
        if (projection != null) { MediaProjection p = projection; projection = null; try { p.stop(); } catch (Exception ignored) {} }
        try { if (pfd != null) pfd.close(); } catch (Exception ignored) {}
        pfd = null;
        if (videoUri != null) {
            if (ok) {
                ContentValues v = new ContentValues();
                v.put(MediaStore.Video.Media.IS_PENDING, 0);
                getContentResolver().update(videoUri, v, null, null);
            } else getContentResolver().delete(videoUri, null, null);
            videoUri = null;
        }
        if (!ok && videoFile != null) videoFile.delete();
        videoFile = null;
        if (ok) Toast.makeText(this, "Видео сохранено в «Фильмы»", Toast.LENGTH_LONG).show();
        new Store(this).put("rec.on", false);
        Cards.updateAll(this);
        if (Build.VERSION.SDK_INT >= 24) stopForeground(STOP_FOREGROUND_REMOVE); else stopForeground(true);
        stopSelf();
    }

    @Override
    public void onDestroy() {
        if (recorder != null || projection != null) cleanup(true);
        super.onDestroy();
    }
}
