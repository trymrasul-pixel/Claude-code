package kz.kestesi.widget;

import android.app.NotificationManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.media.MediaMetadata;
import android.media.session.MediaController;
import android.media.session.MediaSessionManager;
import android.media.session.PlaybackState;
import android.service.notification.NotificationListenerService;

import java.util.List;

/** «Сейчас играет»: видит активный плеер через доступ к уведомлениям и управляет им. */
public class MediaListener extends NotificationListenerService {

    private MediaController current;
    private MediaSessionManager.OnActiveSessionsChangedListener sessions;
    private final MediaController.Callback cb = new MediaController.Callback() {
        @Override public void onPlaybackStateChanged(PlaybackState state) { publish(); }
        @Override public void onMetadataChanged(MediaMetadata metadata) { publish(); }
        @Override public void onSessionDestroyed() { attach(null); }
    };

    static boolean granted(Context c) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        return nm != null && nm.isNotificationListenerAccessGranted(new ComponentName(c, MediaListener.class));
    }

    static MediaController controller(Context c) {
        try {
            MediaSessionManager m = c.getSystemService(MediaSessionManager.class);
            List<MediaController> list = m.getActiveSessions(new ComponentName(c, MediaListener.class));
            for (MediaController mc : list) {
                PlaybackState st = mc.getPlaybackState();
                if (st != null && st.getState() == PlaybackState.STATE_PLAYING) return mc;
            }
            return list.isEmpty() ? null : list.get(0);
        } catch (SecurityException e) {
            return null;
        }
    }

    static void control(Context c, String cmd) {
        MediaController mc = controller(c);
        if (mc == null) return;
        MediaController.TransportControls t = mc.getTransportControls();
        PlaybackState st = mc.getPlaybackState();
        boolean playing = st != null && st.getState() == PlaybackState.STATE_PLAYING;
        switch (cmd) {
            case "prev": t.skipToPrevious(); break;
            case "next": t.skipToNext(); break;
            default: if (playing) t.pause(); else t.play();
        }
    }

    @Override
    public void onListenerConnected() {
        MediaSessionManager m = getSystemService(MediaSessionManager.class);
        sessions = new MediaSessionManager.OnActiveSessionsChangedListener() {
            @Override public void onActiveSessionsChanged(List<MediaController> controllers) { attach(controller(MediaListener.this)); }
        };
        try { m.addOnActiveSessionsChangedListener(sessions, new ComponentName(this, MediaListener.class)); } catch (SecurityException ignored) {}
        attach(controller(this));
    }

    @Override
    public void onListenerDisconnected() {
        MediaSessionManager m = getSystemService(MediaSessionManager.class);
        if (sessions != null) m.removeOnActiveSessionsChangedListener(sessions);
        attach(null);
    }

    private void attach(MediaController mc) {
        if (current != null) current.unregisterCallback(cb);
        current = mc;
        if (mc != null) mc.registerCallback(cb);
        publish();
    }

    private void publish() {
        Store s = new Store(this);
        if (current == null) {
            s.put("music.title", "").put("music.playing", false);
        } else {
            MediaMetadata md = current.getMetadata();
            PlaybackState st = current.getPlaybackState();
            String title = md == null ? "" : str(md.getString(MediaMetadata.METADATA_KEY_TITLE));
            String artist = md == null ? "" : str(md.getString(MediaMetadata.METADATA_KEY_ARTIST));
            if (artist.isEmpty() && md != null) artist = str(md.getString(MediaMetadata.METADATA_KEY_ALBUM_ARTIST));
            String app = current.getPackageName();
            try { PackageManager pm = getPackageManager(); app = pm.getApplicationLabel(pm.getApplicationInfo(app, 0)).toString(); } catch (Exception ignored) {}
            String key = title + "|" + artist;
            if (md != null && !key.equals(s.str("music.key", ""))) {
                Bitmap art = md.getBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART);
                if (art == null) art = md.getBitmap(MediaMetadata.METADATA_KEY_ART);
                if (art != null) {
                    float k = Math.min(1f, 320f / Math.max(art.getWidth(), art.getHeight()));
                    Img.save(this, "music_art.jpg", Bitmap.createScaledBitmap(art, Math.max(1, Math.round(art.getWidth() * k)), Math.max(1, Math.round(art.getHeight() * k)), true), false);
                } else Img.file(this, "music_art.jpg").delete();
            }
            s.put("music.key", key).put("music.title", title).put("music.artist", artist).put("music.app", app)
                    .put("music.playing", st != null && st.getState() == PlaybackState.STATE_PLAYING);
        }
        Cards.updateAll(this);
    }

    private static String str(String s) { return s == null ? "" : s; }
}
