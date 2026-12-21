package su.kombain.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.content.Intent;
import android.os.Build;
import android.os.IBinder;

/** Keeps the process in foreground while MediaProjection captures the screen (required on Android 10+). */
public class ScreenShareService extends Service {
    private static final String CHANNEL_ID = "elbrus_screen_share";

    @Override
    public void onCreate() {
        super.onCreate();
        try {
            if (Build.VERSION.SDK_INT >= 26) {
                NotificationManager nm = getSystemService(NotificationManager.class);
                if (nm != null && nm.getNotificationChannel(CHANNEL_ID) == null) {
                    NotificationChannel ch = new NotificationChannel(CHANNEL_ID, "屏幕共享", NotificationManager.IMPORTANCE_LOW);
                    ch.setDescription("通话中共享屏幕时显示");
                    nm.createNotificationChannel(ch);
                }
            }
            Notification.Builder b = (Build.VERSION.SDK_INT >= 26)
                    ? new Notification.Builder(this, CHANNEL_ID)
                    : new Notification.Builder(this);
            b.setContentTitle("ЭЛЬБРУС-1 正在共享屏幕")
             .setContentText("AI 正在看着你的屏幕画面，回到应用可停止共享")
             .setSmallIcon(android.R.drawable.ic_menu_camera)
             .setOngoing(true);
            Notification n = b.build();
            if (Build.VERSION.SDK_INT >= 29) {
                try { startForeground(9521, n, 0); } catch (Throwable t) { startForeground(9521, n); }
            } else {
                startForeground(9521, n);
            }
        } catch (Throwable ignored) { }
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        return START_NOT_STICKY;
    }

    @Override
    public IBinder onBind(Intent intent) { return null; }
}
