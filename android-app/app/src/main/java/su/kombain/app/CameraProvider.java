package su.kombain.app;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.database.Cursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import java.io.File;
import java.io.FileNotFoundException;

public class CameraProvider extends ContentProvider {
    @Override public boolean onCreate() { return true; }
    @Override public Cursor query(Uri uri, String[] proj, String sel, String[] selArgs, String sort) { return null; }
    @Override public String getType(Uri uri) { return "image/jpeg"; }
    @Override public Uri insert(Uri uri, ContentValues values) { return null; }
    @Override public int delete(Uri uri, String sel, String[] selArgs) { return 0; }
    @Override public int update(Uri uri, ContentValues values, String sel, String[] selArgs) { return 0; }
    @Override public ParcelFileDescriptor openFile(Uri uri, String mode) throws FileNotFoundException {
        try {
            String name = uri.getLastPathSegment();
            if (name == null || !name.matches("[A-Za-z0-9_.-]+")) throw new FileNotFoundException("bad name");
            File dir = new File(getContext().getCacheDir(), "camera");
            if (!dir.exists()) dir.mkdirs();
            File f = new File(dir, name);
            if (mode != null && mode.contains("w")) {
                return ParcelFileDescriptor.open(f, ParcelFileDescriptor.MODE_CREATE | ParcelFileDescriptor.MODE_TRUNCATE | ParcelFileDescriptor.MODE_WRITE_ONLY);
            }
            if (!f.exists()) throw new FileNotFoundException("missing");
            return ParcelFileDescriptor.open(f, ParcelFileDescriptor.MODE_READ_ONLY);
        } catch (FileNotFoundException e) { throw e; }
        catch (Throwable t) { throw new FileNotFoundException(String.valueOf(t)); }
    }
}
