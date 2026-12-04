package kz.kestesi.widget;

import android.app.Activity;
import android.content.pm.PackageManager;
import android.graphics.drawable.GradientDrawable;
import android.media.MediaPlayer;
import android.media.MediaRecorder;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.Gravity;
import android.view.View;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;

import java.io.File;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/** Голосовые заметки: запись сразу по открытию (extra record) или прослушивание (extra play). */
public class VoiceNoteActivity extends Activity {

    private static final int BG = 0xFF101114, INK = 0xFFF2EFE8, DIM = 0x8CF2EFE8, REC = 0xFFE5484D;

    private MediaRecorder rec;
    private MediaPlayer player;
    private File file;
    private long started;
    private TextView title, time, hint;
    private View dot;
    private TextView main;
    private final Runnable tick = new Runnable() { @Override public void run() { update(); } };

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().setStatusBarColor(BG);
        getWindow().setNavigationBarColor(BG);
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(BG);
        LinearLayout col = new LinearLayout(this);
        col.setOrientation(LinearLayout.VERTICAL);
        col.setGravity(Gravity.CENTER_HORIZONTAL);
        title = Ui.kicker(this, "Голосовая заметка", DIM);
        col.addView(title);
        time = Ui.text(this, "0:00", 72, INK, "sans-serif-light");
        time.setFontFeatureSettings("tnum");
        col.addView(time, Ui.margins(this, 0, 18, 0, 0));
        hint = Ui.text(this, "", 14, DIM, "sans-serif");
        hint.setGravity(Gravity.CENTER);
        col.addView(hint, Ui.margins(this, 0, 10, 0, 40));

        FrameLayout btn = new FrameLayout(this);
        dot = new View(this);
        main = Ui.text(this, "", 15, INK, "sans-serif-medium");
        main.setGravity(Gravity.CENTER);
        btn.addView(dot, new FrameLayout.LayoutParams(Ui.dp(this, 84), Ui.dp(this, 84), Gravity.CENTER));
        btn.addView(main, new FrameLayout.LayoutParams(Ui.dp(this, 84), Ui.dp(this, 84), Gravity.CENTER));
        btn.setOnClickListener(new View.OnClickListener() { @Override public void onClick(View v) { press(); } });
        col.addView(btn, new LinearLayout.LayoutParams(Ui.dp(this, 96), Ui.dp(this, 96)));

        TextView close = Ui.kicker(this, "Закрыть", DIM);
        close.setPadding(Ui.dp(this, 20), Ui.dp(this, 20), Ui.dp(this, 20), Ui.dp(this, 20));
        close.setOnClickListener(new View.OnClickListener() { @Override public void onClick(View v) { finish(); } });
        col.addView(close, Ui.margins(this, 0, 30, 0, 0));
        root.addView(col, new FrameLayout.LayoutParams(-2, -2, Gravity.CENTER));
        setContentView(root);

        String play = getIntent().getStringExtra("play");
        if (play != null) {
            file = new File(KProd.voiceDir(this), new File(play).getName());
            title.setText("ЗАПИСЬ · " + new SimpleDateFormat("d MMM, HH:mm", new Locale("ru")).format(new Date(file.lastModified())).toUpperCase());
            startPlay();
        } else if (checkSelfPermission(android.Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
            startRec();
        } else {
            requestPermissions(new String[]{android.Manifest.permission.RECORD_AUDIO}, 1);
            paint(false, "Нужен доступ к микрофону");
        }
    }

    @Override
    public void onRequestPermissionsResult(int r, String[] p, int[] res) {
        if (res.length > 0 && res[0] == PackageManager.PERMISSION_GRANTED) startRec();
        else hint.setText("Без микрофона записать нельзя");
    }

    private void paint(boolean active, String h) {
        GradientDrawable g = new GradientDrawable();
        g.setShape(GradientDrawable.OVAL);
        boolean recording = rec != null;
        g.setColor(recording ? REC : active ? INK : 0x00000000);
        g.setStroke(Ui.dp(this, 2), recording ? REC : INK);
        dot.setBackground(g);
        main.setTextColor(active && !recording ? BG : INK);
        main.setText(recording ? "Стоп" : player != null ? (player.isPlaying() ? "Пауза" : "▶") : "Запись");
        if (h != null) hint.setText(h);
    }

    private void press() {
        if (rec != null) { stopRec(); return; }
        if (player != null) {
            if (player.isPlaying()) player.pause(); else player.start();
            paint(player.isPlaying(), null);
            update();
            return;
        }
        if (checkSelfPermission(android.Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) startRec();
        else requestPermissions(new String[]{android.Manifest.permission.RECORD_AUDIO}, 1);
    }

    private void startRec() {
        file = new File(KProd.voiceDir(this), new SimpleDateFormat("yyyyMMdd_HHmmss", Locale.US).format(new Date()) + ".m4a");
        try {
            rec = new MediaRecorder();
            rec.setAudioSource(MediaRecorder.AudioSource.MIC);
            rec.setOutputFormat(MediaRecorder.OutputFormat.MPEG_4);
            rec.setAudioEncoder(MediaRecorder.AudioEncoder.AAC);
            rec.setAudioEncodingBitRate(96000);
            rec.setAudioSamplingRate(44100);
            rec.setOutputFile(file.getPath());
            rec.prepare();
            rec.start();
            started = SystemClock.elapsedRealtime();
            paint(true, "Говорите. Нажмите «Стоп», чтобы сохранить");
            update();
        } catch (Exception e) {
            rec = null;
            file.delete();
            paint(false, "Микрофон занят другим приложением");
        }
    }

    private void stopRec() {
        long sec = (SystemClock.elapsedRealtime() - started) / 1000;
        try { rec.stop(); } catch (Exception e) { file.delete(); }
        rec.release();
        rec = null;
        if (file.exists()) {
            new Store(this).put("voice.len." + file.getName(), sec);
            Cards.updateAll(this);
            hint.setText("Сохранено");
        }
        finish();
    }

    private void startPlay() {
        try {
            player = new MediaPlayer();
            player.setDataSource(file.getPath());
            player.prepare();
            player.setOnCompletionListener(new MediaPlayer.OnCompletionListener() {
                @Override public void onCompletion(MediaPlayer mp) { paint(false, "Нажмите ▶, чтобы прослушать ещё раз"); update(); }
            });
            player.start();
            paint(true, "Долгое нажатие на кнопку — удалить запись");
            update();
            ((View) dot.getParent()).setOnLongClickListener(new View.OnLongClickListener() {
                @Override public boolean onLongClick(View v) {
                    player.release(); player = null;
                    file.delete();
                    new Store(VoiceNoteActivity.this).remove("voice.len." + file.getName());
                    Cards.updateAll(VoiceNoteActivity.this);
                    finish();
                    return true;
                }
            });
        } catch (Exception e) {
            player = null;
            paint(false, "Запись не найдена");
        }
    }

    private void update() {
        long ms;
        if (rec != null) ms = SystemClock.elapsedRealtime() - started;
        else if (player != null) ms = player.getCurrentPosition();
        else return;
        long s = ms / 1000;
        time.setText(String.format(Locale.US, "%d:%02d", s / 60, s % 60));
        time.removeCallbacks(tick);
        if (rec != null || (player != null && player.isPlaying())) time.postDelayed(tick, 250);
    }

    @Override
    protected void onDestroy() {
        if (rec != null) stopRecQuiet();
        if (player != null) { player.release(); player = null; }
        super.onDestroy();
    }

    /** Закрыли экран во время записи — сохраняем то, что успели. */
    private void stopRecQuiet() {
        long sec = (SystemClock.elapsedRealtime() - started) / 1000;
        try { rec.stop(); new Store(this).put("voice.len." + file.getName(), sec); } catch (Exception e) { file.delete(); }
        rec.release();
        rec = null;
        Cards.updateAll(this);
    }
}
