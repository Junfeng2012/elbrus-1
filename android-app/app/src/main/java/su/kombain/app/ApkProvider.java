package su.kombain.app;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.database.Cursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import java.io.File;
import java.io.FileNotFoundException;

public class ApkProvider extends ContentProvider {
    @Override public boolean onCreate() { return true; }
    @Override public Cursor query(Uri uri, String[] proj, String sel, String[] selArgs, String sort) { return null; }
    @Override public String getType(Uri uri) { return "application/vnd.android.package-archive"; }
    @Override public Uri insert(Uri uri, ContentValues values) { return null; }
    @Override public int delete(Uri uri, String sel, String[] selArgs) { return 0; }
    @Override public int update(Uri uri, ContentValues values, String sel, String[] selArgs) { return 0; }
    @Override public ParcelFileDescriptor openFile(Uri uri, String mode) throws FileNotFoundException {
        try {
            File apk = new File(getContext().getApplicationInfo().sourceDir);
            if (!apk.exists()) throw new FileNotFoundException("apk missing");
            return ParcelFileDescriptor.open(apk, ParcelFileDescriptor.MODE_READ_ONLY);
        } catch (FileNotFoundException e) { throw e; }
        catch (Throwable t) { throw new FileNotFoundException(String.valueOf(t)); }
    }
}
