package kz.kestesi.widget;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.database.Cursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;

import java.io.File;
import java.io.FileNotFoundException;

/**
 * Отдаёт картинки виджетов лаунчеру (только чтение). Провайдер закрыт: доступ выдаётся
 * только рабочему столу (grantUriPermission), чтобы чужие приложения не видели ваши фото.
 * Запись разрешена в один-единственный временный файл — для камеры в сканере.
 */
public class ImgProvider extends ContentProvider {
    static final String SCAN_TMP = "scan_tmp.jpg";

    @Override public boolean onCreate() { return true; }

    @Override
    public ParcelFileDescriptor openFile(Uri uri, String mode) throws FileNotFoundException {
        String name = uri.getLastPathSegment();
        if (name == null || name.contains("/") || name.contains("..")) throw new FileNotFoundException();
        File f = Img.file(getContext(), name);
        if (mode.contains("w")) {
            if (!SCAN_TMP.equals(name)) throw new FileNotFoundException("read only");
            return ParcelFileDescriptor.open(f, ParcelFileDescriptor.MODE_READ_WRITE
                    | ParcelFileDescriptor.MODE_CREATE | ParcelFileDescriptor.MODE_TRUNCATE);
        }
        if (!f.exists()) throw new FileNotFoundException(name);
        return ParcelFileDescriptor.open(f, ParcelFileDescriptor.MODE_READ_ONLY);
    }

    @Override public String getType(Uri uri) {
        String p = uri.getPath() == null ? "" : uri.getPath();
        return p.endsWith(".png") ? "image/png" : p.endsWith(".pdf") ? "application/pdf" : "image/jpeg";
    }
    @Override public Cursor query(Uri u, String[] p, String s, String[] a, String o) { return null; }
    @Override public Uri insert(Uri u, ContentValues v) { return null; }
    @Override public int delete(Uri u, String s, String[] a) { return 0; }
    @Override public int update(Uri u, ContentValues v, String s, String[] a) { return 0; }
}
