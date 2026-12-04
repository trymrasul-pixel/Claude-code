package kz.kestesi.widget;

import android.app.Activity;
import android.content.Intent;
import android.media.projection.MediaProjectionManager;
import android.os.Build;
import android.os.Bundle;
import android.widget.Toast;

/** Прозрачный экран: спрашивает разрешение на запись экрана и запускает RecordService. */
public class RecordActivity extends Activity {

    private static final int REQ = 1;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Kinds.NOTIF) != android.content.pm.PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Kinds.NOTIF}, 2);
        } else ask();
    }

    @Override
    public void onRequestPermissionsResult(int r, String[] p, int[] res) { ask(); }

    private void ask() {
        MediaProjectionManager m = getSystemService(MediaProjectionManager.class);
        try { startActivityForResult(m.createScreenCaptureIntent(), REQ); }
        catch (Exception e) { Toast.makeText(this, "Запись экрана недоступна", Toast.LENGTH_LONG).show(); finish(); }
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        if (req == REQ && res == RESULT_OK && data != null) {
            Intent i = new Intent(this, RecordService.class).setAction(RecordService.START)
                    .putExtra("code", res).putExtra("data", data);
            if (Build.VERSION.SDK_INT >= 26) startForegroundService(i); else startService(i);
            moveTaskToBack(true);
        }
        finish();
    }
}
