package su.kombain.app;

import android.annotation.SuppressLint;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.provider.MediaStore;
import android.util.Base64;
import java.io.ByteArrayOutputStream;
import android.Manifest;
import android.app.Activity;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.ContentValues;
import android.content.ContentResolver;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageInfo;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageInstaller;
import android.os.Build;
import android.os.Environment;
import android.media.MediaScannerConnection;
import android.media.projection.MediaProjection;
import android.media.projection.MediaProjectionManager;
import android.hardware.display.DisplayManager;
import android.hardware.display.VirtualDisplay;
import android.media.Image;
import android.media.ImageReader;
import android.os.HandlerThread;
import java.nio.ByteBuffer;
import android.provider.Settings;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import android.database.Cursor;
import android.provider.AlarmClock;
import android.provider.CalendarContract;
import android.content.pm.PackageManager;
import android.media.AudioFormat;
import android.media.AudioRecord;
import android.media.MediaRecorder;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.PermissionRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebStorage;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothDevice;
import android.bluetooth.BluetoothSocket;
import android.hardware.usb.UsbDevice;
import android.hardware.usb.UsbManager;
import org.json.JSONArray;
import java.util.Set;
import java.util.UUID;
import java.util.ArrayList;
import java.io.InputStream;
import org.json.JSONObject;
import org.vosk.Model;
import org.vosk.Recognizer;
import org.vosk.android.StorageService;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.TimeZone;
import java.util.Locale;
import java.util.Iterator;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * ЭЛЬБРУС-1 (ex КОМБАЙН-1) Android shell (v3.0): WebView + HTTP bridge + image picker for vision input.
 * One WebView + one HTTP bridge (streaming POST + plain GET for connection test). No TTS, no voice, no analytics, no ad SDK.
 * The whole UI lives in assets/index.html so Android and the web preview share one codebase.
 */
public class MainActivity extends Activity {

    private WebView web;
    private NetBridge netBridge;
    private ValueCallback<Uri[]> filePathCallback;
    private static final int REQ_FILE = 4242;
    private static final int REQ_AUDIO = 4243;
    private static final int REQ_CAL = 4244;
    private static final int REQ_CAMERA = 4245;
    private static final int REQ_VOICE = 4246;
    private static final int REQ_SAVE_IMG = 4247;
    private static final int REQ_SAVE_TXT = 4248;
    private static final int REQ_LOC = 4249;
    private static final int REQ_HW = 4250;
    private static final int REQ_CAMERA_PERM = 4251;
    private static final int REQ_SCREEN = 4252;
    private MediaProjection mediaProjection;
    private VirtualDisplay screenVD;
    private ImageReader screenReader;
    private HandlerThread screenThread;
    private Handler screenHandler;
    private volatile boolean screenCapturing = false;
    private long screenLastFrameAt = 0;
    private int screenCapW = 0, screenCapH = 0, screenCapDensity = 0;
    private BluetoothSocket hwSocket = null;
    private OutputStream hwOut = null;
    private String hwAddr = "";
    private volatile String cameraTmpPath = null;
    private volatile boolean cameraBusy = false;
    private PermissionRequest pendingCamPerm = null;
    private volatile boolean pendingCaptureAfterPerm = false;
    private static final String INSTALL_ACTION = "su.kombain.app.INSTALL_RESULT";
    private volatile Model voskModel = null;
    private volatile Recognizer voskRecognizer = null;
    private volatile AudioRecord voskAudio = null;
    private volatile Thread voskThread = null;
    private volatile boolean voskRunning = false;
    private volatile boolean voskCancel = false;
    private volatile boolean voskWantListening = false;
    private volatile boolean voskUnpacking = false;
    private String pendingVoiceLang = "zh-CN";
    private final Object voskVoiceLock = new Object();
    private volatile String pendingSaveSrc = null;
    private volatile String pendingSaveName = null;
    private volatile boolean pendingLocRequest = false;
    private volatile String pendingTxtName = null;
    private volatile String pendingTxtContent = null;
    /* v0.02: 跳转音乐平台后，返回时读取用户复制的歌名/分享链接并回传配乐栏 */
    private volatile String pendingBgmBaseline = null;
    private volatile long pendingBgmAt = 0;
    private View fullscreenView;
    private FrameLayout fullscreenContainer;
    private WebChromeClient.CustomViewCallback fullscreenCallback;
    private String pendingCalTitle, pendingCalDesc, pendingCalLoc;
    private long pendingCalBegin, pendingCalEnd;
    private int pendingCalRemind = 10;
    private ExecutorService sysPool;
    /* v8.1 self-upgrade: download APK + PackageInstaller confirmation; declined install stays pending */
    private volatile String pendingInstallUrl = null;
    private volatile String pendingInstallPath = null;
    private volatile boolean waitingInstallPermission = false;
    private volatile long pendingInstallSize = 0;
    private boolean installReceiverRegistered = false;
    private final BroadcastReceiver installReceiver = new BroadcastReceiver() {
        @Override public void onReceive(Context context, Intent intent) {
            int status = intent.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
            String msg = intent.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE);
            if (status == PackageInstaller.STATUS_PENDING_USER_ACTION) {
                Intent confirm = null;
                try { confirm = intent.getParcelableExtra(Intent.EXTRA_INTENT); } catch (Throwable ignore) { }
                if (confirm != null) {
                    try { confirm.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); startActivity(confirm); emitUpdate("state", "awaiting_user"); }
                    catch (Throwable t) { emitUpdateStatus("failed", "无法弹出系统安装界面"); }
                } else emitUpdateStatus("failed", "安装确认界面不可用");
            } else if (status == PackageInstaller.STATUS_SUCCESS) {
                pendingInstallUrl = null; pendingInstallPath = null;
                emitUpdateStatus("success", "新版本已安装");
            } else if (status == PackageInstaller.STATUS_FAILURE_ABORTED) {
                emitUpdateStatus("declined", "你拒绝了安装，升级已搁置");
            } else if (status == PackageInstaller.STATUS_FAILURE_BLOCKED) {
                emitUpdateStatus("declined", "系统阻止了安装（可能被禁止未知来源），升级已搁置");
            } else {
                emitUpdateStatus("failed", msg == null ? ("install status " + status) : msg);
            }
        }
    };

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        sysPool = Executors.newSingleThreadExecutor();
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        hideSystemBars();

        web = new WebView(this);
        web.setBackgroundColor(0xFF10140F);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(true);
        s.setAllowContentAccess(false);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        s.setTextZoom(100);
        s.setSupportZoom(false);
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> cb, FileChooserParams params) {
                if (filePathCallback != null) { filePathCallback.onReceiveValue(null); }
                filePathCallback = cb;
                Intent i = new Intent(Intent.ACTION_GET_CONTENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                String mime = "image/*";
                try {
                    String[] acc = params == null ? null : params.getAcceptTypes();
                    if (acc != null && acc.length > 0 && acc[0] != null && !acc[0].trim().isEmpty()) {
                        String a = acc[0].toLowerCase(Locale.ROOT);
                        if (a.startsWith("image")) mime = "image/*";
                        else mime = "*/*";
                    }
                } catch (Throwable ignore) { mime = "image/*"; }
                i.setType(mime);
                try {
                    startActivityForResult(Intent.createChooser(i, "选择文件"), REQ_FILE);
                } catch (Exception e) {
                    filePathCallback = null;
                    return false;
                }
                return true;
            }

            /* v0.01: live camera preview inside WebView (getUserMedia) */
            @Override
            public void onPermissionRequest(final PermissionRequest request) {
                runOnUiThread(new Runnable() { public void run() {
                    if (request == null) return;
                    boolean wantsVideo = false;
                    try {
                        String[] res = request.getResources();
                        if (res != null) for (String r : res) if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(r)) wantsVideo = true;
                    } catch (Throwable ignore) { }
                    if (!wantsVideo) { try { request.deny(); } catch (Throwable ignore) { } return; }
                    if (hasPerm(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) {
                        try { request.grant(new String[]{ PermissionRequest.RESOURCE_VIDEO_CAPTURE }); } catch (Throwable ignore) { }
                    } else {
                        pendingCamPerm = request;
                        askPermissions(new String[]{ Manifest.permission.CAMERA }, REQ_CAMERA_PERM);
                    }
                } });
            }

            /* v6.7: HTML5 video real fullscreen support inside WebView */
            @Override
            public void onShowCustomView(View view, CustomViewCallback callback) {
                showFullscreenView(view, callback);
            }

            @Override
            public void onHideCustomView() {
                hideFullscreenView();
            }
        });
        web.setWebViewClient(new WebViewClient());
        netBridge = new NetBridge(); web.addJavascriptInterface(netBridge, "AndroidNet");
        web.addJavascriptInterface(new VoiceBridge(), "AndroidVoice");
        web.addJavascriptInterface(new SystemBridge(), "AndroidSys");
        web.addJavascriptInterface(new UpdateBridge(), "AndroidUpdate");
        web.addJavascriptInterface(new LocalLLMBridge(), "AndroidLLM");
        web.addJavascriptInterface(new CameraBridge(), "AndroidCamera");
        web.addJavascriptInterface(new LocationBridge(), "AndroidLoc");
        web.addJavascriptInterface(new HardwareBridge(), "AndroidHw");
        web.addJavascriptInterface(new ScreenBridge(), "AndroidScreen");
        web.addJavascriptInterface(new AutoSwipeBridge(), "AndroidAutoSwipe");
        setContentView(web);
        try {
            IntentFilter uf = new IntentFilter(INSTALL_ACTION);
            if (Build.VERSION.SDK_INT >= 33) registerReceiver(installReceiver, uf, Context.RECEIVER_NOT_EXPORTED);
            else registerReceiver(installReceiver, uf);
            installReceiverRegistered = true;
        } catch (Throwable ignore) { }
        try { web.clearCache(true); web.getSettings().setCacheMode(WebSettings.LOAD_NO_CACHE); } catch (Throwable ignore) { }
        web.loadUrl("file:///android_asset/index.html?v=579");
    }

    @Override
    protected void onResume() {
        super.onResume();
        try { if (netBridge != null) netBridge.handleMusicReturn(); } catch (Throwable ignore) { }
        if (waitingInstallPermission) {
            boolean can = true;
            if (Build.VERSION.SDK_INT >= 26) { try { can = getPackageManager().canRequestPackageInstalls(); } catch (Throwable ignore) { can = true; } }
            waitingInstallPermission = false;
            if (can) {
                if (pendingInstallUrl != null && pendingInstallPath == null) startUpdateDownload(pendingInstallUrl);
                else if (pendingInstallPath != null) startPackageInstaller(pendingInstallPath);
            } else {
                emitUpdateStatus("declined", "未允许安装未知应用，升级失败并已暂时搁置");
            }
        }
        if (web != null) {
            web.postDelayed(new Runnable() {
                @Override public void run() {
                    if (web != null) web.evaluateJavascript("window.__kombainOnEnter && window.__kombainOnEnter()", null);
                    if (web != null) web.evaluateJavascript("window.__elbrusAutoSwipeState && window.__elbrusAutoSwipeState()", null);
                }
            }, 350);
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode == REQ_FILE) {
            Uri[] result = null;
            if (resultCode == RESULT_OK && data != null && data.getData() != null) {
                result = new Uri[]{ data.getData() };
            }
            if (filePathCallback != null) {
                filePathCallback.onReceiveValue(result);
                filePathCallback = null;
            }
            return;
        }
        if (requestCode == REQ_SCREEN) {
            if (resultCode == RESULT_OK && data != null) {
                startScreenCapture(resultCode, data);
            } else {
                emitScreen("window.__kombainScreenError && window.__kombainScreenError('denied','');");
            }
            return;
        }
        if (requestCode == REQ_CAMERA) {
            Bitmap thumb = null;
            try { if (data != null && data.getExtras() != null) { Object o = data.getExtras().get("data"); if (o instanceof Bitmap) thumb = (Bitmap) o; } } catch (Throwable ignore) { }
            handleCameraResult(resultCode, thumb);
            return;
        }
        super.onActivityResult(requestCode, resultCode, data);
    }

    private void hideSystemBars() {
        View decor = getWindow().getDecorView();
        decor.setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                        | View.SYSTEM_UI_FLAG_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                        | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideSystemBars();
    }

    /* ---------- v6.7 video fullscreen (onShowCustomView swaps content view, restores on hide/back) ---------- */
    private void showFullscreenView(View view, WebChromeClient.CustomViewCallback cb) {
        if (fullscreenView != null) {
            try { cb.onCustomViewHidden(); } catch (Exception ignore) { }
            return;
        }
        fullscreenView = view;
        fullscreenCallback = cb;
        fullscreenContainer = new FrameLayout(this);
        fullscreenContainer.setBackgroundColor(0xFF000000);
        fullscreenContainer.addView(view, new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        setContentView(fullscreenContainer);
        hideSystemBars();
    }

    private void hideFullscreenView() {
        if (fullscreenView == null) return;
        try { fullscreenContainer.removeView(fullscreenView); } catch (Exception ignore) { }
        setContentView(web);
        fullscreenView = null;
        fullscreenContainer = null;
        WebChromeClient.CustomViewCallback cb = fullscreenCallback;
        fullscreenCallback = null;
        if (cb != null) { try { cb.onCustomViewHidden(); } catch (Exception ignore) { } }
        hideSystemBars();
    }

    @Override
    public void onBackPressed() {
        if (fullscreenView != null) { hideFullscreenView(); return; }
        super.onBackPressed();
    }

    /* ---------- v5.63 voice input: 内置离线 Vosk 中文模型 + AudioRecord，全程不依赖系统语音服务/网络 ---------- */
    private void emitVoice(String type, String text) {
        final String js = "window.__kombainVoice && window.__kombainVoice("
                + JSONObject.quote(type == null ? "" : type) + "," + JSONObject.quote(text == null ? "" : text) + ");";
        runOnUiThread(new Runnable() { public void run() { if (web != null) web.evaluateJavascript(js, null); } });
    }

    private boolean hasVoskModelFiles() {
        try {
            File d = new File(getFilesDir(), "vosk-model-cn");
            if (new File(d, "am/final.mdl").exists()) return true;
        } catch (Throwable ignore) {}
        try {
            String[] l = getAssets().list("model-cn");
            if (l != null && l.length > 0) {
                String[] am = getAssets().list("model-cn/am");
                if (am != null && am.length > 0) return true;
            }
        } catch (Throwable ignore) {}
        return false;
    }

    private void requestVoiceStart(String lang) {
        pendingVoiceLang = (lang == null || lang.isEmpty()) ? "zh-CN" : lang;
        if (hasPerm(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            askPermissions(new String[]{ Manifest.permission.RECORD_AUDIO }, REQ_AUDIO);
            return;
        }
        emitVoice("state", "loading");
        voskWantListening = true;
        if (voskModel != null) { startVoskCapture(); return; }
        synchronized (voskVoiceLock) {
            if (voskModel != null) { startVoskCapture(); return; }
            if (voskUnpacking) return;
            voskUnpacking = true;
            final File cachedDir = new File(getFilesDir(), "vosk-model-cn");
            if (new File(cachedDir, "am/final.mdl").exists()) {
                Thread lt = new Thread(new Runnable() { public void run() {
                    try {
                        final Model m = new Model(cachedDir.getAbsolutePath());
                        runOnUiThread(new Runnable() { public void run() {
                            synchronized (voskVoiceLock) {
                                voskModel = m; voskUnpacking = false;
                                if (voskWantListening) startVoskCapture();
                            }
                        }});
                    } catch (Throwable te) {
                        runOnUiThread(new Runnable() { public void run() {
                            synchronized (voskVoiceLock) { voskUnpacking = false; voskWantListening = false; }
                            emitVoice("error", "model");
                            emitVoice("state", "idle");
                        }});
                    }
                }}, "elbrus-vosk-load");
                lt.start();
                return;
            }
            try {
                StorageService.unpack(this, "model-cn", "vosk-model-cn",
                    new StorageService.Callback<Model>() {
                        @Override public void onComplete(final Model model) {
                            runOnUiThread(new Runnable() { public void run() {
                                synchronized (voskVoiceLock) {
                                    voskModel = model;
                                    voskUnpacking = false;
                                    if (voskWantListening) startVoskCapture();
                                }
                            }});
                        }
                    },
                    new StorageService.Callback<java.io.IOException>() {
                        @Override public void onComplete(final java.io.IOException e) {
                            runOnUiThread(new Runnable() { public void run() {
                                synchronized (voskVoiceLock) { voskUnpacking = false; voskWantListening = false; }
                                emitVoice("error", "model");
                                emitVoice("state", "idle");
                            }});
                        }
                    });
            } catch (Throwable t) {
                voskUnpacking = false; voskWantListening = false;
                emitVoice("error", "unavailable"); emitVoice("state", "idle");
            }
        }
    }

    private void startVoskCapture() {
        if (voskRunning) { emitVoice("state", "listening"); return; }
        if (voskModel == null) { emitVoice("error", "unavailable"); emitVoice("state", "idle"); return; }
        voskCancel = false;
        voskRunning = true;
        Thread t = new Thread(new Runnable() { public void run() { voskLoop(); } }, "elbrus-vosk");
        voskThread = t;
        t.start();
    }

    private String voskExtractText(String json) {
        if (json == null) return "";
        try {
            JSONObject o = new JSONObject(json);
            String t = o.optString("text", "");
            if (t == null || t.isEmpty()) t = o.optString("partial", "");
            return t == null ? "" : t.trim();
        } catch (Throwable t) { return ""; }
    }

    private double voskRms(byte[] buf, int n) {
        try {
            int samples = n / 2;
            if (samples <= 0) return 0;
            double sum = 0;
            for (int i = 0; i + 1 < n; i += 2) {
                int lo = buf[i] & 0xff;
                int hi = buf[i + 1];
                short v = (short) ((hi << 8) | lo);
                sum += (double) v * v;
            }
            return Math.sqrt(sum / samples);
        } catch (Throwable t) { return 0; }
    }

    private void voskLoop() {
        AudioRecord rec = null;
        Recognizer r = null;
        boolean cancelled = false;
        try {
            final int rate = 16000;
            int minBuf = AudioRecord.getMinBufferSize(rate, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT);
            int bufSize = Math.max(3200, minBuf > 0 ? minBuf * 2 : 6400);
            rec = new AudioRecord(MediaRecorder.AudioSource.VOICE_RECOGNITION, rate, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT, bufSize);
            if (rec.getState() != AudioRecord.STATE_INITIALIZED) {
                try { rec.release(); } catch (Throwable ignore) {}
                rec = new AudioRecord(MediaRecorder.AudioSource.MIC, rate, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT, bufSize);
            }
            if (rec.getState() != AudioRecord.STATE_INITIALIZED) {
                emitVoice("error", "audio");
                return;
            }
            r = new Recognizer(voskModel, rate);
            r.setWords(false);
            voskAudio = rec;
            voskRecognizer = r;
            byte[] buf = new byte[3200];
            rec.startRecording();
            emitVoice("state", "listening");
            long startAt = System.currentTimeMillis();
            long lastPartial = 0, lastLoud = startAt;
            boolean sawLoud = false;
            String committed = "";
            while (voskRunning && !voskCancel) {
                int n = rec.read(buf, 0, buf.length);
                if (n <= 0) { try { Thread.sleep(n < 0 ? 30 : 8); } catch (InterruptedException ignore) {} continue; }
                long now = System.currentTimeMillis();
                if (voskRms(buf, n) > 420.0) { lastLoud = now; sawLoud = true; }
                if (r.acceptWaveForm(buf, n)) {
                    String seg = voskExtractText(r.getResult());
                    if (!seg.isEmpty()) {
                        committed = (committed + " " + seg).trim();
                        emitVoice("partial", committed);
                    }
                } else if (now - lastPartial > 220) {
                    lastPartial = now;
                    String p = voskExtractText(r.getPartialResult());
                    if (!p.isEmpty()) emitVoice("partial", (committed + " " + p).trim());
                }
                if (sawLoud && now - lastLoud > 1800) break;
                if (now - startAt > 60000) break;
            }
            cancelled = voskCancel;
            if (!cancelled) {
                emitVoice("state", "processing");
                String tail = voskExtractText(r.getFinalResult());
                String finalTxt = (committed + " " + tail).trim();
                emitVoice("final", finalTxt);
            }
        } catch (Throwable t) {
            cancelled = voskCancel;
            if (!cancelled) emitVoice("error", "audio");
        } finally {
            try { if (rec != null) { try { if (rec.getRecordingState() == AudioRecord.RECORDSTATE_RECORDING) rec.stop(); } catch (Throwable ignore) {} rec.release(); } } catch (Throwable ignore) {}
            try { if (r != null) r.close(); } catch (Throwable ignore) {}
            synchronized (voskVoiceLock) {
                voskAudio = null;
                voskRecognizer = null;
                voskRunning = false;
                voskThread = null;
                voskCancel = false;
                voskWantListening = false;
            }
            if (cancelled) emitVoice("error", "cancelled");
            emitVoice("state", "idle");
        }
    }

    private void requestVoiceStop() {
        voskWantListening = false;
        if (!voskRunning) {
            emitVoice("state", "idle");
            return;
        }
        voskRunning = false;
    }

    private void requestVoiceCancel() {
        voskWantListening = false;
        voskCancel = true;
        voskRunning = false;
    }

    private void stopVoskQuiet() {
        try {
            voskWantListening = false;
            voskRunning = false;
            voskCancel = true;
            Thread t = voskThread;
            if (t != null && t != Thread.currentThread()) {
                try { t.join(700); } catch (InterruptedException ignore) {}
            }
        } catch (Throwable ignore) {}
        try { if (voskRecognizer != null) voskRecognizer.close(); } catch (Throwable ignore) {}
        try { if (voskAudio != null) { try { voskAudio.stop(); } catch (Throwable ignore) {} voskAudio.release(); } } catch (Throwable ignore) {}
        try { if (voskModel != null) voskModel.close(); } catch (Throwable ignore) {}
        voskAudio = null; voskRecognizer = null; voskModel = null; voskThread = null;
        voskRunning = false; voskCancel = false; voskWantListening = false;
    }

    private int hasPerm(String perm) {
        if (Build.VERSION.SDK_INT < 23) return PackageManager.PERMISSION_GRANTED; // Android 5.x grants manifest permissions at install time
        try { return checkSelfPermission(perm); } catch (Throwable t) { return PackageManager.PERMISSION_DENIED; }
    }

    private void askPermissions(String[] perms, int code) {
        if (Build.VERSION.SDK_INT >= 23) {
            try { requestPermissions(perms, code); } catch (Throwable ignore) { }
        } else {
            int[] granted = new int[perms.length];
            for (int i = 0; i < perms.length; i++) granted[i] = PackageManager.PERMISSION_GRANTED;
            try { onRequestPermissionsResult(code, perms, granted); } catch (Throwable ignore) { }
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQ_AUDIO) {
            if (grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED) requestVoiceStart(pendingVoiceLang);
            else emitVoice("error", "permission");
        } else if (requestCode == REQ_SAVE_IMG) {
            if (grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
                String src0 = pendingSaveSrc, name0 = pendingSaveName; pendingSaveSrc = null; pendingSaveName = null;
                if (src0 != null) saveImageInternal(src0, name0);
            } else {
                emitImageSaved(false, "需要存储权限才能保存图片到相册");
            }
        } else if (requestCode == REQ_SAVE_TXT) {
            if (grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
                String n0 = pendingTxtName, c0 = pendingTxtContent; pendingTxtName = null; pendingTxtContent = null;
                if (c0 != null) saveTextFileInternal(n0, c0);
            } else {
                emitFileSaved(false, "需要存储权限才能导出备份文件");
            }
        } else if (requestCode == REQ_LOC) {
            pendingLocRequest = false;
            boolean granted = grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED;
            if (granted) startNativeLocate(); else emitNativeLoc(false, 0, 0, 0, "permission-denied");
        } else if (requestCode == REQ_HW) {
            boolean all = grantResults.length > 0;
            for (int g : grantResults) { if (g != PackageManager.PERMISSION_GRANTED) { all = false; break; } }
            emitHwDevices(all);
        } else if (requestCode == REQ_CAL) {
            boolean granted = grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED;
            if (granted) {
                final String title = pendingCalTitle; final String desc = pendingCalDesc; final String loc = pendingCalLoc;
                final long begin = pendingCalBegin, end = pendingCalEnd; final int remind = pendingCalRemind;
                if (title != null && sysPool != null) {
                    sysPool.execute(new Runnable() { public void run() { doInsertCalendar(title, begin, end, desc, loc, remind); } });
                }
            } else {
                emitCalOnUi(false, "未授权日历权限");
                openCalendarEditor(pendingCalTitle, pendingCalBegin, pendingCalEnd, pendingCalDesc, pendingCalLoc);
            }
        } else if (requestCode == REQ_CAMERA_PERM) {
            boolean granted = grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED;
            if (pendingCamPerm != null) {
                PermissionRequest pr = pendingCamPerm; pendingCamPerm = null;
                try { if (granted) pr.grant(new String[]{ PermissionRequest.RESOURCE_VIDEO_CAPTURE }); else pr.deny(); } catch (Throwable ignore) { }
            }
            if (pendingCaptureAfterPerm) {
                pendingCaptureAfterPerm = false;
                if (granted) launchSystemCamera(); else emitCamera("error", "需要相机权限");
            }
        }
    }


    /* ---------- v5.69 接管滑动（方块光标 + 无障碍手势） ---------- */
    class AutoSwipeBridge {
        @JavascriptInterface
        public boolean isEnabled() {
            return AutoSwipeService.isServiceEnabled(MainActivity.this);
        }
        @JavascriptInterface
        public String start(final int ms) {
            if (!AutoSwipeService.isServiceEnabled(MainActivity.this)) return "not_enabled";
            runOnUiThread(new Runnable() { public void run() {
                try { AutoSwipeService.startAuto(ms); } catch (Throwable ignore) { }
            } });
            return "ok";
        }
        @JavascriptInterface
        public String stop() {
            runOnUiThread(new Runnable() { public void run() {
                try { AutoSwipeService.stopAuto(); } catch (Throwable ignore) { }
            } });
            return "ok";
        }
        @JavascriptInterface
        public boolean isRunning() {
            return AutoSwipeService.isServiceEnabled(MainActivity.this) && AutoSwipeService.wantAuto;
        }
        @JavascriptInterface
        public void openSettings() {
            runOnUiThread(new Runnable() { public void run() {
                try {
                    Intent i = new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS);
                    i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(i);
                } catch (Throwable ignore) { }
            } });
        }
    }

    /* ---------- v7.0 system relay: alarms, timers, calendar events ---------- */
    class SystemBridge {
        @JavascriptInterface
        public String setAlarm(final int hour, final int minute, final String label, final boolean skipUi) {
            try {
                final Intent i = new Intent(AlarmClock.ACTION_SET_ALARM);
                i.putExtra(AlarmClock.EXTRA_HOUR, hour);
                i.putExtra(AlarmClock.EXTRA_MINUTES, minute);
                i.putExtra(AlarmClock.EXTRA_MESSAGE, label == null ? "" : label);
                i.putExtra(AlarmClock.EXTRA_SKIP_UI, skipUi);
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                runOnUiThread(new Runnable() { public void run() { try { startActivity(i); } catch (Exception ignore) { } } });
                return "ok";
            } catch (Exception e) { return "err:" + e.getMessage(); }
        }

        @JavascriptInterface
        public String setTimer(final int seconds, final String label, final boolean skipUi) {
            try {
                final Intent i = new Intent(AlarmClock.ACTION_SET_TIMER);
                i.putExtra(AlarmClock.EXTRA_LENGTH, Math.max(1, seconds));
                i.putExtra(AlarmClock.EXTRA_MESSAGE, label == null ? "" : label);
                i.putExtra(AlarmClock.EXTRA_SKIP_UI, skipUi);
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                runOnUiThread(new Runnable() { public void run() { try { startActivity(i); } catch (Exception ignore) { } } });
                return "ok";
            } catch (Exception e) { return "err:" + e.getMessage(); }
        }

        @JavascriptInterface
        public String openClock() {
            try {
                final Intent i = new Intent(AlarmClock.ACTION_SHOW_ALARMS);
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                runOnUiThread(new Runnable() { public void run() { try { startActivity(i); } catch (Exception ignore) { } } });
                return "ok";
            } catch (Exception e) { return "err:" + e.getMessage(); }
        }

        @JavascriptInterface
        public String openCalendar() {
            try {
                final Intent i = new Intent(Intent.ACTION_MAIN);
                i.addCategory(Intent.CATEGORY_APP_CALENDAR);
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                runOnUiThread(new Runnable() { public void run() { try { startActivity(i); } catch (Exception ignore) { } } });
                return "ok";
            } catch (Exception e) { return "err:" + e.getMessage(); }
        }

        @JavascriptInterface
        public void saveImage(final String src, final String name) {
            if (src == null || src.trim().isEmpty()) { emitImageSaved(false, "没有可保存的图片"); return; }
            if (Build.VERSION.SDK_INT < 29 && hasPerm(Manifest.permission.WRITE_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED) {
                pendingSaveSrc = src; pendingSaveName = name;
                runOnUiThread(new Runnable() { public void run() {
                    try { askPermissions(new String[]{ Manifest.permission.WRITE_EXTERNAL_STORAGE }, REQ_SAVE_IMG); }
                    catch (Throwable t) { emitImageSaved(false, "无法申请存储权限"); }
                } });
                return;
            }
            saveImageInternal(src, name);
        }

        @JavascriptInterface
        public void saveBase64File(final String name, final String b64) {
            if (b64 == null || b64.trim().isEmpty()) { emitFileSaved(false, "没有可保存的文件内容"); return; }
            final String fname = (name == null || name.trim().isEmpty()) ? ("elbrus-" + System.currentTimeMillis() + ".bin") : name.trim();
            final byte[] data;
            try { data = Base64.decode(b64, Base64.DEFAULT); }
            catch (Throwable t) { emitFileSaved(false, "文件解码失败"); return; }
            if (sysPool == null) sysPool = Executors.newSingleThreadExecutor();
            sysPool.execute(new Runnable() { public void run() {
                boolean ok = false; String msg = "";
                try {
                    String safe = fname.replaceAll("[^a-zA-Z0-9_.\\-]", "_");
                    if (!safe.contains(".")) safe += ".bin";
                    String low = safe.toLowerCase(Locale.ROOT);
                    String mime = low.endsWith(".pdf") ? "application/pdf" : (low.endsWith(".png") ? "image/png" : "application/octet-stream");
                    if (Build.VERSION.SDK_INT >= 29) {
                        ContentValues v = new ContentValues();
                        v.put(MediaStore.Downloads.DISPLAY_NAME, safe);
                        v.put(MediaStore.Downloads.MIME_TYPE, mime);
                        v.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/ELBRUS");
                        v.put(MediaStore.Downloads.IS_PENDING, 1);
                        ContentResolver cr = getContentResolver();
                        Uri uri = cr.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                        if (uri == null) throw new Exception("无法创建下载文件");
                        OutputStream os = cr.openOutputStream(uri);
                        os.write(data); os.close();
                        ContentValues done = new ContentValues(); done.put(MediaStore.Downloads.IS_PENDING, 0);
                        cr.update(uri, done, null, null);
                    } else {
                        File dir = new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS), "ELBRUS");
                        if (!dir.exists()) dir.mkdirs();
                        File out = new File(dir, safe);
                        FileOutputStream fo = new FileOutputStream(out);
                        fo.write(data); fo.close();
                        try { MediaScannerConnection.scanFile(MainActivity.this, new String[]{ out.getAbsolutePath() }, new String[]{ mime }, null); } catch (Throwable ignore) { }
                    }
                    ok = true; msg = "已导出到下载目录：Download/ELBRUS/" + safe;
                } catch (Throwable t) {
                    ok = false; msg = "导出失败：" + (t.getMessage() == null ? t.getClass().getSimpleName() : t.getMessage());
                }
                emitFileSaved(ok, msg);
            } });
        }

        @JavascriptInterface
        public void saveTextFile(final String name, final String content) {
            if (content == null) { emitFileSaved(false, "没有可保存的内容"); return; }
            if (Build.VERSION.SDK_INT < 29 && hasPerm(Manifest.permission.WRITE_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED) {
                pendingTxtName = name; pendingTxtContent = content;
                runOnUiThread(new Runnable() { public void run() {
                    try { askPermissions(new String[]{ Manifest.permission.WRITE_EXTERNAL_STORAGE }, REQ_SAVE_TXT); }
                    catch (Throwable t) { emitFileSaved(false, "无法申请存储权限"); }
                } });
                return;
            }
            saveTextFileInternal(name, content);
        }

        @JavascriptInterface
        public boolean shareText(final String text, final String title) {
            if (text == null || text.trim().isEmpty()) return false;
            try {
                runOnUiThread(new Runnable() { public void run() {
                    try {
                        Intent i = new Intent(Intent.ACTION_SEND);
                        i.setType("text/plain");
                        i.putExtra(Intent.EXTRA_SUBJECT, title == null ? "ЭЛЬБРУС-1 对话" : title);
                        i.putExtra(Intent.EXTRA_TEXT, text);
                        Intent c = Intent.createChooser(i, "分享对话");
                        c.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        startActivity(c);
                    } catch (Throwable ignore) { }
                } });
                return true;
            } catch (Throwable t) { return false; }
        }

        @JavascriptInterface
        public String saveKbBackup(final String json) {
            try {
                File dir = new File(getFilesDir(), "ELBRUS_KB");
                if (!dir.exists()) dir.mkdirs();
                File out = new File(dir, "library.json");
                File tmp = new File(dir, "library.json.tmp");
                FileOutputStream fo = new FileOutputStream(tmp);
                fo.write((json == null ? "" : json).getBytes(StandardCharsets.UTF_8));
                fo.close();
                if (out.exists()) out.delete();
                if (!tmp.renameTo(out)) { FileOutputStream fo2 = new FileOutputStream(out); fo2.write((json == null ? "" : json).getBytes(StandardCharsets.UTF_8)); fo2.close(); try { tmp.delete(); } catch (Throwable ignore) { } }
                return out.getAbsolutePath();
            } catch (Throwable t) { return ""; }
        }

        @JavascriptInterface
        public boolean rotateKbBackup() {
            try {
                File dir = new File(getFilesDir(), "ELBRUS_KB");
                if (!dir.exists()) dir.mkdirs();
                File cur = new File(dir, "library.json");
                if (!cur.exists() || cur.length() == 0) return false;
                File b1 = new File(dir, "library-bak1.json");
                File b2 = new File(dir, "library-bak2.json");
                File b3 = new File(dir, "library-bak3.json");
                if (b2.exists()) { if (b3.exists()) b3.delete(); b2.renameTo(b3); }
                if (b1.exists()) { b1.renameTo(b2); }
                return cur.renameTo(b1);
            } catch (Throwable t) { return false; }
        }

        @JavascriptInterface
        public String loadKbBackup() {
            try {
                File in = new File(new File(getFilesDir(), "ELBRUS_KB"), "library.json");
                if (!in.exists()) return "";
                FileInputStream fi = new FileInputStream(in);
                ByteArrayOutputStream bo = new ByteArrayOutputStream();
                byte[] buf = new byte[8192]; int n;
                while ((n = fi.read(buf)) > 0) bo.write(buf, 0, n);
                fi.close();
                return new String(bo.toByteArray(), StandardCharsets.UTF_8);
            } catch (Throwable t) { return ""; }
        }

        @JavascriptInterface
        public boolean wipeAllData() {
            /* v11.03: 清除应用数据 → 真删除本机全部私有文件、缓存与 WebView 存储，重启即初始 v0.01 */
            try {
                File files = getFilesDir();
                File cache = getCacheDir();
                if (files != null) deleteChildren(files);
                if (cache != null) deleteChildren(cache);
                runOnUiThread(new Runnable() { public void run() {
                    try { WebStorage.getInstance().deleteAllData(); } catch (Throwable ignore) { }
                    try { android.webkit.CookieManager cm = android.webkit.CookieManager.getInstance(); if (cm != null) cm.removeAllCookies(null); } catch (Throwable ignore) { }
                } });
                return true;
            } catch (Throwable t) { return false; }
        }

        private void deleteChildren(File dir) {
            try {
                File[] list = dir.listFiles();
                if (list == null) return;
                for (File f : list) {
                    if (f == null) continue;
                    if (f.isDirectory()) { deleteChildren(f); try { f.delete(); } catch (Throwable ignore) { } }
                    else { try { f.delete(); } catch (Throwable ignore) { } }
                }
            } catch (Throwable ignore) { }
        }

        @JavascriptInterface
        public String saveResourceFolder(final String folderName, final String fileName, final String content) {
            return saveResourceFolderImpl(folderName, fileName, content);
        }

        @JavascriptInterface
        public String listResourceFolders() {
            return listResourceFoldersImpl();
        }

        @JavascriptInterface
        public String openResourceRoot() {
            return new File(getFilesDir(), "ELBRUS_RESOURCES").getAbsolutePath();
        }

        @JavascriptInterface
        public String saveSelfCode(final String folderName, final String code, final String meta) {
            return saveSelfCodeImpl(folderName, code, meta);
        }

        @JavascriptInterface
        public String saveSelfCodeBundle(final String folderName, final String filesJson, final String meta) {
            return saveSelfCodeBundleImpl(folderName, filesJson, meta);
        }

        @JavascriptInterface
        public String listSelfCodeFolders() {
            return listSelfCodeFoldersImpl();
        }

        @JavascriptInterface
        public String openSelfCodeRoot() {
            return new File(getFilesDir(), "ELBRUS_SELFCODE").getAbsolutePath();
        }

        @JavascriptInterface
        public void addCalendarEvent(final String title, final long beginMs, final long endMs, final String desc, final String loc, final int reminderMin) {
            if (hasPerm(Manifest.permission.READ_CALENDAR) != PackageManager.PERMISSION_GRANTED
                    || hasPerm(Manifest.permission.WRITE_CALENDAR) != PackageManager.PERMISSION_GRANTED) {
                pendingCalTitle = title; pendingCalBegin = beginMs; pendingCalEnd = endMs;
                pendingCalDesc = desc; pendingCalLoc = loc; pendingCalRemind = reminderMin;
                runOnUiThread(new Runnable() { public void run() {
                    try { askPermissions(new String[]{ Manifest.permission.READ_CALENDAR, Manifest.permission.WRITE_CALENDAR }, REQ_CAL); }
                    catch (Exception e) { emitCalOnUi(false, "权限请求失败"); }
                } });
                return;
            }
            if (sysPool == null) sysPool = Executors.newSingleThreadExecutor();
            sysPool.execute(new Runnable() { public void run() { doInsertCalendar(title, beginMs, endMs, desc, loc, reminderMin); } });
        }
    }

    private String safeResourcePart(final String raw, final String fallback) {
        String v = raw == null ? "" : raw.trim();
        v = v.replaceAll("[^A-Za-z0-9._-]+", "_").replaceAll("_+", "_").replaceAll("^_+|_+$", "");
        if (v.length() > 64) v = v.substring(0, 64);
        return v.isEmpty() ? fallback : v;
    }

    /* v10.52: 资源下载完成 -> 在应用私有目录 ELBRUS_RESOURCES 下真实新建一个英文命名文件夹 */
    private String saveResourceFolderImpl(final String folderName, final String fileName, final String content) {
        try {
            File root = new File(getFilesDir(), "ELBRUS_RESOURCES");
            File dir = new File(root, safeResourcePart(folderName, "RESOURCE_" + System.currentTimeMillis()));
            if (!dir.exists() && !dir.mkdirs()) return "{\"ok\":false,\"error\":\"mkdir failed\"}";
            File f = new File(dir, safeResourcePart(fileName, "resource.json"));
            byte[] bytes = (content == null ? "" : content).getBytes("UTF-8");
            FileOutputStream fo = new FileOutputStream(f);
            try { fo.write(bytes); fo.flush(); } finally { fo.close(); }
            JSONObject o = new JSONObject();
            o.put("ok", true);
            o.put("folder", dir.getName());
            o.put("path", dir.getAbsolutePath());
            o.put("fileName", f.getName());
            o.put("bytes", bytes.length);
            o.put("at", System.currentTimeMillis());
            return o.toString();
        } catch (Throwable t) {
            try { JSONObject o = new JSONObject(); o.put("ok", false); o.put("error", String.valueOf(t.getMessage())); return o.toString(); }
            catch (Throwable ignore) { return "{\"ok\":false}"; }
        }
    }

    /* v2.4: 自写代码通过编译与测试 -> 在应用私有目录 ELBRUS_SELFCODE 下真实新建代码文件夹，写入 code.js 与 meta.json */
    private String saveSelfCodeImpl(final String folderName, final String code, final String meta) {
        try {
            File root = new File(getFilesDir(), "ELBRUS_SELFCODE");
            File dir = new File(root, safeResourcePart(folderName, "CODE_" + System.currentTimeMillis()));
            if (!dir.exists() && !dir.mkdirs()) return "{\"ok\":false,\"error\":\"mkdir failed\"}";
            File f = new File(dir, "code.js");
            byte[] bytes = (code == null ? "" : code).getBytes("UTF-8");
            FileOutputStream fo = new FileOutputStream(f);
            try { fo.write(bytes); fo.flush(); } finally { fo.close(); }
            File mf = new File(dir, "meta.json");
            byte[] mb = (meta == null ? "{}" : meta).getBytes("UTF-8");
            FileOutputStream mo = new FileOutputStream(mf);
            try { mo.write(mb); mo.flush(); } finally { mo.close(); }
            JSONObject o = new JSONObject();
            o.put("ok", true);
            o.put("folder", dir.getName());
            o.put("path", f.getAbsolutePath());
            o.put("fileName", f.getName());
            o.put("bytes", bytes.length);
            o.put("at", System.currentTimeMillis());
            return o.toString();
        } catch (Throwable t) {
            try { JSONObject o = new JSONObject(); o.put("ok", false); o.put("error", String.valueOf(t.getMessage())); return o.toString(); }
            catch (Throwable ignore) { return "{\"ok\":false}"; }
        }
    }

    /* v5.16.0: AI 版本 +0.01 自主随机演化 -> 同一代码文件夹内写入多个 .js 代码文件 + meta.json */
    private String saveSelfCodeBundleImpl(final String folderName, final String filesJson, final String meta) {
        try {
            File root = new File(getFilesDir(), "ELBRUS_SELFCODE");
            File dir = new File(root, safeResourcePart(folderName, "CODE_EVO_" + System.currentTimeMillis()));
            if (!dir.exists() && !dir.mkdirs()) return "{\"ok\":false,\"error\":\"mkdir failed\"}";
            JSONArray arr = new JSONArray(filesJson == null ? "[]" : filesJson);
            JSONArray saved = new JSONArray();
            int count = 0;
            long total = 0;
            for (int i = 0; i < arr.length(); i++) {
                JSONObject it = arr.optJSONObject(i);
                if (it == null) continue;
                String rawName = it.optString("name", "module_" + (i + 1) + ".js");
                String safeName = safeResourcePart(rawName, "module_" + (i + 1) + ".js");
                if (!safeName.endsWith(".js")) safeName = safeName + ".js";
                String code = it.optString("code", "");
                File f = new File(dir, safeName);
                byte[] bytes = (code == null ? "" : code).getBytes("UTF-8");
                FileOutputStream fo = new FileOutputStream(f);
                try { fo.write(bytes); fo.flush(); } finally { fo.close(); }
                JSONObject sf = new JSONObject();
                sf.put("name", f.getName());
                sf.put("bytes", bytes.length);
                saved.put(sf);
                count++;
                total += bytes.length;
            }
            File mf = new File(dir, "meta.json");
            byte[] mb = (meta == null ? "{}" : meta).getBytes("UTF-8");
            FileOutputStream mo = new FileOutputStream(mf);
            try { mo.write(mb); mo.flush(); } finally { mo.close(); }
            JSONObject o = new JSONObject();
            o.put("ok", true);
            o.put("folder", dir.getName());
            o.put("path", dir.getAbsolutePath());
            o.put("dir", dir.getAbsolutePath());
            o.put("fileCount", count);
            o.put("bytes", total);
            o.put("files", saved);
            o.put("at", System.currentTimeMillis());
            return o.toString();
        } catch (Throwable t) {
            try { JSONObject o = new JSONObject(); o.put("ok", false); o.put("error", String.valueOf(t.getMessage())); return o.toString(); }
            catch (Throwable ignore) { return "{\"ok\":false}"; }
        }
    }

    private String listSelfCodeFoldersImpl() {
        JSONArray arr = new JSONArray();
        try {
            File root = new File(getFilesDir(), "ELBRUS_SELFCODE");
            File[] dirs = root.listFiles();
            if (dirs != null) {
                java.util.Arrays.sort(dirs, new java.util.Comparator<File>() {
                    public int compare(File a, File b) { return Long.compare(b.lastModified(), a.lastModified()); }
                });
                for (File d : dirs) {
                    if (!d.isDirectory()) continue;
                    JSONObject o = new JSONObject();
                    o.put("folder", d.getName());
                    o.put("path", d.getAbsolutePath());
                    File cf = new File(d, "code.js");
                    File[] all = d.listFiles();
                    int jsCount = 0;
                    long jsBytes = 0;
                    if (all != null) {
                        for (File x : all) {
                            if (x.isFile() && x.getName().endsWith(".js")) { jsCount++; jsBytes += x.length(); }
                        }
                    }
                    if (jsCount == 0 && cf.exists()) { jsCount = 1; jsBytes = cf.length(); }
                    o.put("file", jsCount > 1 ? "multiple.js" : cf.getName());
                    o.put("fileCount", jsCount);
                    o.put("bytes", jsBytes);
                    o.put("at", d.lastModified());
                    arr.put(o);
                }
            }
        } catch (Throwable ignore) { }
        return arr.toString();
    }

    private String listResourceFoldersImpl() {
        JSONArray arr = new JSONArray();
        try {
            File root = new File(getFilesDir(), "ELBRUS_RESOURCES");
            File[] dirs = root.listFiles();
            if (dirs != null) {
                java.util.Arrays.sort(dirs, new java.util.Comparator<File>() {
                    public int compare(File a, File b) { return Long.compare(b.lastModified(), a.lastModified()); }
                });
                for (File d : dirs) {
                    if (!d.isDirectory()) continue;
                    JSONArray files = new JSONArray();
                    long total = 0;
                    File[] fs = d.listFiles();
                    if (fs != null) {
                        java.util.Arrays.sort(fs, new java.util.Comparator<File>() {
                            public int compare(File a, File b) { return a.getName().compareToIgnoreCase(b.getName()); }
                        });
                        for (File f : fs) {
                            if (!f.isFile()) continue;
                            JSONObject fo = new JSONObject();
                            fo.put("name", f.getName());
                            fo.put("bytes", f.length());
                            files.put(fo);
                            total += f.length();
                        }
                    }
                    JSONObject o = new JSONObject();
                    o.put("folder", d.getName());
                    o.put("path", d.getAbsolutePath());
                    o.put("files", files);
                    o.put("bytes", total);
                    o.put("at", d.lastModified());
                    arr.put(o);
                }
            }
        } catch (Throwable ignore) { }
        return arr.toString();
    }

    private void emitFileSaved(final boolean ok, final String msg) {
        final String js = "window.__elbrusFileSaved && window.__elbrusFileSaved(" + (ok ? "true" : "false") + "," + JSONObject.quote(msg == null ? "" : msg) + ");";
        runOnUiThread(new Runnable() { public void run() {
            try { Toast.makeText(getApplicationContext(), msg == null ? "" : msg, Toast.LENGTH_SHORT).show(); } catch (Throwable ignore) { }
            if (web != null) { try { web.evaluateJavascript(js, null); } catch (Throwable ignore) { } }
        } });
    }

    /* v10.29 备份文件导出：写入系统「下载/ELBRUS」目录 */
    private void saveTextFileInternal(final String name, final String content) {
        if (sysPool == null) sysPool = Executors.newSingleThreadExecutor();
        sysPool.execute(new Runnable() { public void run() {
            boolean ok = false; String msg = "";
            try {
                byte[] data = content.getBytes(StandardCharsets.UTF_8);
                String safe = (name == null || name.trim().isEmpty()) ? ("elbrus-" + System.currentTimeMillis() + ".txt") : name.trim().replaceAll("[^a-zA-Z0-9_.\\-]", "_");
                if (!safe.contains(".")) safe += ".txt";
                String lowName = safe.toLowerCase(Locale.ROOT);
                String mime = lowName.endsWith(".json") ? "application/json" : (lowName.endsWith(".html") || lowName.endsWith(".htm")) ? "text/html" : lowName.endsWith(".md") ? "text/markdown" : "text/plain";
                if (Build.VERSION.SDK_INT >= 29) {
                    ContentValues v = new ContentValues();
                    v.put(MediaStore.Downloads.DISPLAY_NAME, safe);
                    v.put(MediaStore.Downloads.MIME_TYPE, mime);
                    v.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/ELBRUS");
                    v.put(MediaStore.Downloads.IS_PENDING, 1);
                    ContentResolver cr = getContentResolver();
                    Uri uri = cr.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                    if (uri == null) throw new Exception("无法创建下载文件");
                    OutputStream os = cr.openOutputStream(uri);
                    os.write(data); os.close();
                    ContentValues done = new ContentValues(); done.put(MediaStore.Downloads.IS_PENDING, 0);
                    cr.update(uri, done, null, null);
                } else {
                    File dir = new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS), "ELBRUS");
                    if (!dir.exists()) dir.mkdirs();
                    File out = new File(dir, safe);
                    FileOutputStream fo = new FileOutputStream(out);
                    fo.write(data); fo.close();
                    try { MediaScannerConnection.scanFile(MainActivity.this, new String[]{ out.getAbsolutePath() }, new String[]{ mime }, null); } catch (Throwable ignore) { }
                }
                ok = true; msg = "已导出到下载目录：Download/ELBRUS/" + safe;
            } catch (Throwable t) {
                ok = false; msg = "导出失败：" + (t.getMessage() == null ? t.getClass().getSimpleName() : t.getMessage());
            }
            emitFileSaved(ok, msg);
        } });
    }

    private void emitImageSaved(final boolean ok, final String msg) {
        final String js = "window.__elbrusImageSaved && window.__elbrusImageSaved(" + (ok ? "true" : "false") + "," + JSONObject.quote(msg == null ? "" : msg) + ");";
        runOnUiThread(new Runnable() { public void run() {
            try { Toast.makeText(getApplicationContext(), msg == null ? "" : msg, Toast.LENGTH_SHORT).show(); } catch (Throwable ignore) { }
            if (web != null) { try { web.evaluateJavascript(js, null); } catch (Throwable ignore) { } }
        } });
    }

    /* v10.28 生成/搜索图片保存到系统相册：支持 data:image、http(s)、file:// 来源 */
    private void saveImageInternal(final String src, final String name) {
        if (sysPool == null) sysPool = Executors.newSingleThreadExecutor();
        sysPool.execute(new Runnable() { public void run() {
            boolean ok = false; String msg = "";
            try {
                byte[] data; String mime = "image/jpeg";
                if (src.startsWith("data:")) {
                    int c = src.indexOf(',');
                    if (c < 0) throw new Exception("图片数据格式错误");
                    String head = src.substring(0, c);
                    int sc = head.indexOf(';');
                    if (sc > 5) mime = head.substring(5, sc).toLowerCase(Locale.ROOT);
                    data = Base64.decode(src.substring(c + 1), Base64.DEFAULT);
                } else if (src.startsWith("http://") || src.startsWith("https://")) {
                    HttpURLConnection conn = (HttpURLConnection) new URL(src).openConnection();
                    conn.setConnectTimeout(15000); conn.setReadTimeout(30000);
                    conn.setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android)");
                    int code = conn.getResponseCode();
                    if (code != 200) throw new Exception("图片下载失败 HTTP " + code);
                    String ct = conn.getContentType();
                    if (ct != null && ct.toLowerCase(Locale.ROOT).startsWith("image/")) mime = ct.split(";")[0].trim().toLowerCase(Locale.ROOT);
                    InputStream in = conn.getInputStream(); ByteArrayOutputStream bo = new ByteArrayOutputStream();
                    byte[] buf = new byte[8192]; int n; while ((n = in.read(buf)) > 0) bo.write(buf, 0, n);
                    in.close(); conn.disconnect(); data = bo.toByteArray();
                } else if (src.startsWith("file://")) {
                    File f = new File(Uri.parse(src).getPath());
                    FileInputStream fi = new FileInputStream(f); ByteArrayOutputStream bo = new ByteArrayOutputStream();
                    byte[] buf = new byte[8192]; int n; while ((n = fi.read(buf)) > 0) bo.write(buf, 0, n);
                    fi.close(); data = bo.toByteArray();
                    if (f.getName().toLowerCase(Locale.ROOT).endsWith(".png")) mime = "image/png";
                } else {
                    throw new Exception("不支持的图片地址");
                }
                if (data == null || data.length == 0) throw new Exception("图片内容为空");
                String safe = (name == null || name.trim().isEmpty()) ? ("elbrus-" + System.currentTimeMillis()) : name.trim().replaceAll("[^a-zA-Z0-9_\\-]", "_");
                if (!safe.toLowerCase(Locale.ROOT).matches(".*\\.(jpg|jpeg|png|webp|gif)$")) safe += mime.contains("png") ? ".png" : (mime.contains("webp") ? ".webp" : ".jpg");
                if (Build.VERSION.SDK_INT >= 29) {
                    ContentValues v = new ContentValues();
                    v.put(MediaStore.Images.Media.DISPLAY_NAME, safe);
                    v.put(MediaStore.Images.Media.MIME_TYPE, mime);
                    v.put(MediaStore.Images.Media.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/ELBRUS");
                    v.put(MediaStore.Images.Media.IS_PENDING, 1);
                    ContentResolver cr = getContentResolver();
                    Uri uri = cr.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);
                    if (uri == null) throw new Exception("无法创建相册文件");
                    OutputStream os = cr.openOutputStream(uri);
                    os.write(data); os.close();
                    ContentValues done = new ContentValues(); done.put(MediaStore.Images.Media.IS_PENDING, 0);
                    cr.update(uri, done, null, null);
                } else {
                    File dir = new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_PICTURES), "ELBRUS");
                    if (!dir.exists()) dir.mkdirs();
                    File out = new File(dir, safe);
                    FileOutputStream fo = new FileOutputStream(out);
                    fo.write(data); fo.close();
                    try { MediaScannerConnection.scanFile(MainActivity.this, new String[]{ out.getAbsolutePath() }, new String[]{ mime }, null); } catch (Throwable ignore) { }
                }
                ok = true; msg = "已保存到相册：Pictures/ELBRUS/" + safe;
            } catch (Throwable t) {
                ok = false; msg = "保存图片失败：" + (t.getMessage() == null ? t.getClass().getSimpleName() : t.getMessage());
            }
            emitImageSaved(ok, msg);
        } });
    }

    private void doInsertCalendar(final String title, final long beginMs, final long endMs, final String desc, final String loc, final int reminderMin) {
        try {
            long calId = -1;
            Cursor c = null;
            try {
                c = getContentResolver().query(CalendarContract.Calendars.CONTENT_URI,
                        new String[]{ CalendarContract.Calendars._ID, CalendarContract.Calendars.IS_PRIMARY, CalendarContract.Calendars.CALENDAR_ACCESS_LEVEL },
                        null, null, null);
                if (c != null) {
                    while (c.moveToNext()) {
                        int lvl = c.getInt(2);
                        long id = c.getLong(0);
                        if (lvl >= CalendarContract.Calendars.CAL_ACCESS_CONTRIBUTOR) {
                            calId = id;
                            if (c.getInt(1) == 1) break;
                        }
                    }
                }
            } catch (Exception ignore) { } finally { try { if (c != null) c.close(); } catch (Exception ignore) { } }
            if (calId < 0) {
                emitCalOnUi(false, "没有可写的系统日历账户");
                openCalendarEditor(title, beginMs, endMs, desc, loc);
                return;
            }
            ContentValues v = new ContentValues();
            v.put(CalendarContract.Events.CALENDAR_ID, calId);
            v.put(CalendarContract.Events.TITLE, title == null ? "日程" : title);
            v.put(CalendarContract.Events.DESCRIPTION, desc == null ? "" : desc);
            v.put(CalendarContract.Events.EVENT_LOCATION, loc == null ? "" : loc);
            v.put(CalendarContract.Events.DTSTART, beginMs);
            v.put(CalendarContract.Events.DTEND, endMs);
            v.put(CalendarContract.Events.EVENT_TIMEZONE, TimeZone.getDefault().getID());
            v.put(CalendarContract.Events.HAS_ALARM, 1);
            Uri uri = getContentResolver().insert(CalendarContract.Events.CONTENT_URI, v);
            if (uri == null) {
                emitCalOnUi(false, "写入系统日历失败");
                openCalendarEditor(title, beginMs, endMs, desc, loc);
                return;
            }
            long eid = -1;
            try { eid = Long.parseLong(uri.getLastPathSegment()); } catch (Exception ignore) { }
            if (eid > 0) {
                try {
                    ContentValues rv = new ContentValues();
                    rv.put(CalendarContract.Reminders.EVENT_ID, eid);
                    rv.put(CalendarContract.Reminders.MINUTES, Math.max(0, reminderMin));
                    rv.put(CalendarContract.Reminders.METHOD, CalendarContract.Reminders.METHOD_ALERT);
                    getContentResolver().insert(CalendarContract.Reminders.CONTENT_URI, rv);
                } catch (Exception ignore) { }
            }
            emitCalOnUi(true, "inserted id=" + eid);
        } catch (Exception e) {
            emitCalOnUi(false, String.valueOf(e.getMessage()));
            openCalendarEditor(title, beginMs, endMs, desc, loc);
        }
    }

    private void openCalendarEditor(final String title, final long beginMs, final long endMs, final String desc, final String loc) {
        runOnUiThread(new Runnable() { public void run() {
            try {
                Intent i = new Intent(Intent.ACTION_INSERT);
                i.setData(CalendarContract.Events.CONTENT_URI);
                i.putExtra(CalendarContract.Events.TITLE, title == null ? "日程" : title);
                i.putExtra(CalendarContract.Events.DESCRIPTION, desc == null ? "" : desc);
                i.putExtra(CalendarContract.Events.EVENT_LOCATION, loc == null ? "" : loc);
                i.putExtra(CalendarContract.EXTRA_EVENT_BEGIN_TIME, beginMs);
                i.putExtra(CalendarContract.EXTRA_EVENT_END_TIME, endMs);
                i.putExtra(CalendarContract.Events.HAS_ALARM, 1);
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(i);
            } catch (Exception ignore) { }
        } });
    }

    private void emitCalOnUi(final boolean ok, final String msg) {
        runOnUiThread(new Runnable() { public void run() {
            if (web != null) {
                try {
                    web.evaluateJavascript("window.__elbrusCalResult && window.__elbrusCalResult(" + (ok ? "true" : "false") + "," + JSONObject.quote(msg == null ? "" : msg) + ")", null);
                } catch (Exception ignore) { }
            }
        } });
    }

    private void flushWebState() {
        if (web == null) return;
        try { web.evaluateJavascript("window.__elbrusFlushState && window.__elbrusFlushState()", null); } catch (Throwable ignore) { }
    }

    @Override
    protected void onPause() {
        /* v10.53: 不再在 onPause 中断语音识别（权限弹窗/系统语音界面会触发 onPause）；只保存对话与左栏日志 */
        flushWebState();
        super.onPause();
    }

    @Override
    protected void onStop() {
        flushWebState();
        super.onStop();
    }

    /* ---------- v8.1 self-upgrade bridge: check manifest -> download APK -> system install confirmation ---------- */
    private void emitUpdate(String type, String payloadJsonOrText) {
        String raw = payloadJsonOrText == null ? "" : payloadJsonOrText;
        String js = "window.__elbrusUpdate && window.__elbrusUpdate(" + JSONObject.quote(type) + "," + JSONObject.quote(raw) + ");";
        runOnUiThread(new Runnable() { public void run() { if (web != null) { try { web.evaluateJavascript(js, null); } catch (Throwable ignore) { } } } });
    }
    private void emitUpdateStatus(String state, String msg) {
        try {
            JSONObject o = new JSONObject(); o.put("state", state); o.put("msg", msg == null ? "" : msg);
            emitUpdate("status", o.toString());
        } catch (Throwable t) { emitUpdate("status", "{\"state\":\"failed\",\"msg\":\"json\"}"); }
    }

    class UpdateBridge {
        @JavascriptInterface
        public String getVersion() {
            try {
                return getPackageManager().getPackageInfo(getPackageName(), 0).versionName + "|" + getPackageManager().getPackageInfo(getPackageName(), 0).versionCode;
            } catch (Throwable t) { return "?|0"; }
        }
        @JavascriptInterface
        public void check(final String url) {
            new Thread(new Runnable() { public void run() {
                HttpURLConnection c = null;
                try {
                    c = (HttpURLConnection) new URL(url).openConnection();
                    c.setConnectTimeout(12000); c.setReadTimeout(15000);
                    c.setRequestProperty("Accept", "application/json");
                    c.setRequestProperty("User-Agent", "Elbrus1-Updater/" + getVersion());
                    int code = c.getResponseCode();
                    if (code < 200 || code >= 300) { emitUpdateStatus("check-failed", "HTTP " + code); return; }
                    InputStream in = c.getInputStream();
                    BufferedReader br = new BufferedReader(new InputStreamReader(in, StandardCharsets.UTF_8));
                    StringBuilder sb = new StringBuilder(); String line;
                    while ((line = br.readLine()) != null && sb.length() < 200000) sb.append(line).append('\n');
                    br.close();
                    JSONObject o = new JSONObject(sb.toString());
                    emitUpdate("check", o.toString());
                } catch (Throwable t) {
                    emitUpdateStatus("check-failed", String.valueOf(t.getMessage()));
                } finally { if (c != null) try { c.disconnect(); } catch (Throwable ignore) { } }
            } }).start();
        }
        @JavascriptInterface
        public void install(final String url) {
            runOnUiThread(new Runnable() { public void run() {
                pendingInstallUrl = url;
                if (Build.VERSION.SDK_INT >= 26) {
                    boolean can = false;
                    try { can = getPackageManager().canRequestPackageInstalls(); } catch (Throwable ignore) { can = false; }
                    if (!can) {
                        waitingInstallPermission = true;
                        emitUpdate("state", "permission");
                        try {
                            Intent i = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName()));
                            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                            startActivity(i);
                        } catch (Throwable t) { waitingInstallPermission = false; emitUpdateStatus("failed", "无法打开安装权限设置"); }
                        return;
                    }
                }
                startUpdateDownload(url);
            } });
        }
        @JavascriptInterface
        public void installPending() {
            runOnUiThread(new Runnable() { public void run() {
                if (pendingInstallPath != null) startPackageInstaller(pendingInstallPath);
                else if (pendingInstallUrl != null) install(pendingInstallUrl);
                else emitUpdateStatus("failed", "没有已下载的更新包");
            } });
        }
        @JavascriptInterface
        public void discardPending() {
            pendingInstallUrl = null; pendingInstallPath = null; pendingInstallSize = 0;
            emitUpdateStatus("discarded", "已丢弃待安装更新");
        }
        @JavascriptInterface
        public String getApkSize() { return String.valueOf(pendingInstallSize); }
        @JavascriptInterface
        public boolean hasDownloadedApk() {
            if (pendingInstallPath == null) return false;
            try { File f = new File(pendingInstallPath); return f.exists() && f.length() > 100000; } catch (Throwable t) { return false; }
        }
        @JavascriptInterface
        public String getSelfApkInfo() {
            try {
                JSONObject o = new JSONObject();
                o.put("versionName", getVersion());
                ApplicationInfo ai = getApplicationInfo();
                File apk = new File(ai.sourceDir);
                o.put("apkPath", apk.getAbsolutePath());
                o.put("size", apk.length());
                o.put("name", "ELBRUS-1-v" + getVersion() + "-self.apk");
                o.put("provider", "content://su.kombain.app.apkshare/elbrus.apk");
                return o.toString();
            } catch (Throwable t) { return "{\"name\":\"ELBRUS-1.apk\",\"size\":0}"; }
        }
        @JavascriptInterface
        public String selfDiag() {
            JSONObject o = new JSONObject();
            try {
                o.put("version", getVersion());
                boolean canInstall = true;
                if (Build.VERSION.SDK_INT >= 26) { try { canInstall = getPackageManager().canRequestPackageInstalls(); } catch (Throwable t) { canInstall = false; } }
                o.put("canInstall", canInstall);
                boolean rec = hasPerm(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED;
                boolean cal = hasPerm(Manifest.permission.READ_CALENDAR) == PackageManager.PERMISSION_GRANTED && hasPerm(Manifest.permission.WRITE_CALENDAR) == PackageManager.PERMISSION_GRANTED;
                o.put("recordAudio", rec);
                o.put("calendar", cal);
                boolean localLib = false, localAsset = false;
                try { MainActivity.nativeInfo(); localLib = true; } catch (Throwable t) { localLib = false; }
                File lm = new File(new File(getFilesDir(), "elbrus-llm"), "model.gguf");
                boolean extracted = lm.exists() && lm.length() > 300000000L;
                boolean assetBundled = false;
                long modelAssetBytes = 0;
                try (android.content.res.AssetFileDescriptor afd = getAssets().openFd("elbrus-llm/qwen2.5-1.5b-instruct-q3_k_xl.gguf")) {
                    modelAssetBytes = afd.getLength(); assetBundled = modelAssetBytes > 300000000L;
                } catch (Throwable ignore) { }
                localAsset = assetBundled || extracted;
                o.put("localLib", localLib);
                o.put("localAsset", localAsset);
                o.put("modelExtracted", extracted);
                o.put("modelAssetBytes", modelAssetBytes);
                o.put("modelExtractedBytes", extracted ? lm.length() : 0);
                o.put("vosk", voskModel != null || hasVoskModelFiles());
                o.put("voskOffline", true);
                o.put("voskModel", "small-cn-0.22");
                File apk = new File(getApplicationInfo().sourceDir);
                o.put("selfApkReadable", apk.exists() && apk.length() > 100000);
                o.put("apkSize", apk.length());
                o.put("sdk", Build.VERSION.SDK_INT);
                // v10.50: real memory measurement (no hardcoded estimates / no inflated labels)
                try {
                    android.os.Debug.MemoryInfo mi = new android.os.Debug.MemoryInfo();
                    android.os.Debug.getMemoryInfo(mi);
                    o.put("pssKB", mi.getTotalPss());
                } catch (Throwable ignore) { }
                try {
                    android.app.ActivityManager am = (android.app.ActivityManager) getSystemService(Context.ACTIVITY_SERVICE);
                    android.app.ActivityManager.MemoryInfo sys = new android.app.ActivityManager.MemoryInfo();
                    am.getMemoryInfo(sys);
                    o.put("sysTotalBytes", sys.totalMem);
                    o.put("sysAvailBytes", sys.availMem);
                    o.put("sysLowMemory", sys.lowMemory);
                } catch (Throwable ignore) { }
                try {
                    Runtime rt = Runtime.getRuntime();
                    o.put("heapUsedBytes", rt.totalMemory() - rt.freeMemory());
                    o.put("heapMaxBytes", rt.maxMemory());
                    o.put("nativeHeapBytes", android.os.Debug.getNativeHeapAllocatedSize());
                } catch (Throwable ignore) { }
            } catch (Throwable t) {
                try { o.put("error", String.valueOf(t.getMessage())); } catch (Throwable ignore) { }
            }
            return o.toString();
        }
        @JavascriptInterface
        public void openInstallPermissionSettings() {
            runOnUiThread(new Runnable() { public void run() {
                try {
                    Intent i = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName()));
                    i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(i);
                    emitUpdateStatus("permission-opened", "已打开“允许安装未知应用”设置，请开启后返回");
                } catch (Throwable t) { emitUpdateStatus("failed", "无法打开安装权限设置"); }
            } });
        }
        @JavascriptInterface
        public void shareSelfApk() {
            runOnUiThread(new Runnable() { public void run() {
                try {
                    Uri uri = Uri.parse("content://su.kombain.app.apkshare/elbrus.apk");
                    Intent it = new Intent(Intent.ACTION_SEND);
                    it.setType("application/vnd.android.package-archive");
                    it.putExtra(Intent.EXTRA_STREAM, uri);
                    it.putExtra(Intent.EXTRA_SUBJECT, "ЭЛЬБРУС-1 安装包 v" + getVersion());
                    it.putExtra(Intent.EXTRA_TITLE, "ELBRUS-1-v" + getVersion() + ".apk");
                    it.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    try { it.setClipData(ClipData.newUri(getContentResolver(), "ЭЛЬБРУС-1 APK", uri)); } catch (Throwable ignore) { }
                    Intent chooser = Intent.createChooser(it, "发送 ЭЛЬБРУС-1 安装包");
                    chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(chooser);
                    emitUpdateStatus("shared", "已打开系统分享面板");
                } catch (Throwable t) { emitUpdateStatus("share-failed", "无法打开分享面板：" + String.valueOf(t.getMessage())); }
            } });
        }
    }

    private void startUpdateDownload(final String url) {
        emitUpdate("state", "downloading");
        emitUpdate("progress", "0");
        new Thread(new Runnable() { public void run() {
            HttpURLConnection c = null; FileOutputStream fo = null; InputStream in = null;
            try {
                File out = new File(getCacheDir(), "elbrus-update.apk");
                if (out.exists()) out.delete();
                c = (HttpURLConnection) new URL(url).openConnection();
                c.setConnectTimeout(20000); c.setReadTimeout(60000);
                c.setInstanceFollowRedirects(true);
                c.setRequestProperty("User-Agent", "Elbrus1-Updater");
                int code = c.getResponseCode();
                if (code < 200 || code >= 300) { emitUpdateStatus("failed", "下载失败 HTTP " + code); return; }
                int total = c.getContentLength();
                in = c.getInputStream(); fo = new FileOutputStream(out);
                byte[] buf = new byte[65536]; long got = 0; int lastPct = -5; int n;
                while ((n = in.read(buf)) > 0) {
                    fo.write(buf, 0, n); got += n;
                    int pct = total > 0 ? (int) (got * 100 / total) : -1;
                    if (pct >= 0 && pct >= lastPct + 5) { lastPct = pct; emitUpdate("progress", String.valueOf(pct)); }
                }
                fo.flush(); fo.close(); fo = null; in.close(); in = null; c.disconnect(); c = null;
                if (got < 100000) { emitUpdateStatus("failed", "安装包不完整"); return; }
                FileInputStream vf = new FileInputStream(out); byte[] head = new byte[2]; int rn = vf.read(head); vf.close();
                if (rn < 2 || head[0] != 'P' || head[1] != 'K') { emitUpdateStatus("failed", "下载的不是有效 APK"); return; }
                pendingInstallPath = out.getAbsolutePath();
                pendingInstallSize = got;
                emitUpdate("state", "downloaded:" + got);
                emitUpdate("progress", "100");
            } catch (Throwable t) {
                emitUpdateStatus("failed", String.valueOf(t.getMessage()));
            } finally {
                try { if (fo != null) fo.close(); } catch (Throwable ignore) { }
                try { if (in != null) in.close(); } catch (Throwable ignore) { }
                if (c != null) try { c.disconnect(); } catch (Throwable ignore) { }
            }
        } }).start();
    }

    private void startPackageInstaller(String path) {
        try {
            File apk = new File(path);
            if (!apk.exists() || apk.length() < 100000) { emitUpdateStatus("failed", "安装包文件不见了"); return; }
            PackageInstaller pi = getPackageManager().getPackageInstaller();
            PackageInstaller.SessionParams params = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
            try { params.setSize(apk.length()); } catch (Throwable ignore) { }
            int sid = pi.createSession(params);
            PackageInstaller.Session session = pi.openSession(sid);
            FileInputStream fis = new FileInputStream(apk);
            java.io.OutputStream os = session.openWrite("elbrus-update.apk", 0, apk.length());
            byte[] buf = new byte[65536]; int n; long total = 0;
            while ((n = fis.read(buf)) > 0) { os.write(buf, 0, n); total += n; }
            os.flush(); session.fsync(os); os.close(); fis.close();
            Intent it = new Intent(INSTALL_ACTION).setPackage(getPackageName());
            int flags = PendingIntent.FLAG_UPDATE_CURRENT;
            if (Build.VERSION.SDK_INT >= 31) flags |= PendingIntent.FLAG_MUTABLE;
            PendingIntent pend = PendingIntent.getBroadcast(this, 4250, it, flags);
            emitUpdate("state", "confirming");
            session.commit(pend.getIntentSender());
        } catch (Throwable t) {
            emitUpdateStatus("failed", String.valueOf(t.getMessage()));
        }
    }

    /* ---------- v9.6 拍照直发：系统相机 -> 缓存 content:// -> 压缩 base64 -> JS ---------- */
    class CameraBridge {
        @JavascriptInterface
        public boolean available() {
            try {
                return getPackageManager().hasSystemFeature(PackageManager.FEATURE_CAMERA_ANY)
                        || getPackageManager().hasSystemFeature(PackageManager.FEATURE_CAMERA);
            } catch (Throwable t) { return false; }
        }
        @JavascriptInterface
        public void capture() {
            runOnUiThread(new Runnable() { public void run() {
                if (cameraBusy) { emitCamera("error", "相机正忙"); return; }
                if (hasPerm(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
                    pendingCaptureAfterPerm = true;
                    askPermissions(new String[]{ Manifest.permission.CAMERA }, REQ_CAMERA_PERM);
                    return;
                }
                launchSystemCamera();
            } });
        }
    }
    private void launchSystemCamera() {
        try {
            Intent probe = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
            if (probe.resolveActivity(getPackageManager()) == null) { emitCamera("error", "设备没有可用相机应用"); return; }
            File dir = new File(getCacheDir(), "camera");
            if (!dir.exists()) dir.mkdirs();
            File[] old = dir.listFiles();
            if (old != null) { for (File f : old) { try { f.delete(); } catch (Throwable ignore) { } } }
            String name = "shot_" + System.currentTimeMillis() + ".jpg";
            File out = new File(dir, name);
            cameraTmpPath = out.getAbsolutePath();
            Uri uri = Uri.parse("content://su.kombain.app.camerafile/" + name);
            Intent i = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
            i.putExtra(MediaStore.EXTRA_OUTPUT, uri);
            i.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
            try { i.setClipData(ClipData.newUri(getContentResolver(), "photo", uri)); } catch (Throwable ignore) { }
            cameraBusy = true;
            startActivityForResult(i, REQ_CAMERA);
        } catch (Throwable t) {
            cameraBusy = false;
            emitCamera("error", String.valueOf(t.getMessage()));
        }
    }
    private void emitCamera(String type, String payload) {
        final String js = "window.__elbrusCameraEvent && window.__elbrusCameraEvent(" + JSONObject.quote(type) + "," + JSONObject.quote(payload == null ? "" : payload) + ");";
        runOnUiThread(new Runnable() { public void run() {
            if (web != null) { try { web.evaluateJavascript(js, null); } catch (Throwable ignore) { } }
        } });
    }
    private void handleCameraResult(int resultCode, final Bitmap thumb) {
        cameraBusy = false;
        if (resultCode != RESULT_OK) {
            try { if (cameraTmpPath != null) new File(cameraTmpPath).delete(); } catch (Throwable ignore) { }
            emitCamera("cancel", "");
            return;
        }
        new Thread(new Runnable() { public void run() {
            try {
                Bitmap bm = null;
                File f = cameraTmpPath == null ? null : new File(cameraTmpPath);
                if (f != null && f.exists() && f.length() > 0) {
                    BitmapFactory.Options opts = new BitmapFactory.Options();
                    opts.inJustDecodeBounds = true;
                    BitmapFactory.decodeFile(f.getAbsolutePath(), opts);
                    int maxSide = 1024, sample = 1;
                    while (Math.max(opts.outWidth, opts.outHeight) / (sample * 2) >= maxSide) sample *= 2;
                    opts.inJustDecodeBounds = false;
                    opts.inSampleSize = sample;
                    bm = BitmapFactory.decodeFile(f.getAbsolutePath(), opts);
                }
                if (bm == null) bm = thumb;
                if (bm == null) { emitCamera("error", "相机没有返回照片"); return; }
                int w = bm.getWidth(), h = bm.getHeight();
                float k = Math.min(1f, (float) 1024 / Math.max(w, h));
                if (k < 1f) bm = Bitmap.createScaledBitmap(bm, Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)), true);
                ByteArrayOutputStream bos = new ByteArrayOutputStream();
                bm.compress(Bitmap.CompressFormat.JPEG, 86, bos);
                String dataUrl = "data:image/jpeg;base64," + Base64.encodeToString(bos.toByteArray(), Base64.NO_WRAP);
                emitCamera("ok", dataUrl);
            } catch (Throwable t) {
                emitCamera("error", String.valueOf(t.getMessage()));
            } finally {
                try { if (cameraTmpPath != null) new File(cameraTmpPath).delete(); } catch (Throwable ignore) { }
            }
        } }).start();
    }

    private void emitScreen(final String js) {
        runOnUiThread(new Runnable() { public void run() {
            if (web != null) { try { web.evaluateJavascript(js, null); } catch (Throwable ignore) { } }
        } });
    }
    private void startScreenCapture(final int resultCode, final Intent data) {
        runOnUiThread(new Runnable() { public void run() {
            try {
                stopScreenCapture();
                try {
                    Intent svc = new Intent(MainActivity.this, ScreenShareService.class);
                    if (Build.VERSION.SDK_INT >= 26) startForegroundService(svc); else startService(svc);
                } catch (Throwable ignore) { }
                MediaProjectionManager mpm = (MediaProjectionManager) getSystemService(Context.MEDIA_PROJECTION_SERVICE);
                if (mpm == null) { emitScreen("window.__kombainScreenError && window.__kombainScreenError('unsupported','no_service');"); return; }
                mediaProjection = mpm.getMediaProjection(resultCode, data);
                if (mediaProjection == null) { emitScreen("window.__kombainScreenError && window.__kombainScreenError('start','null_projection');"); return; }
                android.util.DisplayMetrics dm = getResources().getDisplayMetrics();
                int sw = Math.max(2, dm.widthPixels), sh = Math.max(2, dm.heightPixels);
                float k = Math.min(1f, 1280f / Math.max(sw, sh));
                screenCapW = Math.max(2, Math.round(sw * k)); screenCapH = Math.max(2, Math.round(sh * k)); screenCapDensity = dm.densityDpi;
                screenThread = new HandlerThread("elbrus-screen-cap");
                screenThread.start(); screenHandler = new Handler(screenThread.getLooper());
                screenReader = ImageReader.newInstance(screenCapW, screenCapH, android.graphics.PixelFormat.RGBA_8888, 2);
                screenCapturing = true; screenLastFrameAt = 0;
                screenReader.setOnImageAvailableListener(new ImageReader.OnImageAvailableListener() { public void onImageAvailable(ImageReader r) {
                    Image img = null;
                    try {
                        img = r.acquireLatestImage();
                        if (img == null) return;
                        long now = System.currentTimeMillis();
                        if (now - screenLastFrameAt < 450) return;
                        screenLastFrameAt = now;
                        Image.Plane plane = img.getPlanes()[0];
                        ByteBuffer buf = plane.getBuffer();
                        int pw = img.getWidth(), ph = img.getHeight(), rowStride = plane.getRowStride(), pixStride = plane.getPixelStride();
                        int pad = rowStride - pixStride * pw;
                        Bitmap bmp = Bitmap.createBitmap(pw + Math.max(0, pad / Math.max(1, pixStride)), ph, Bitmap.Config.ARGB_8888);
                        bmp.copyPixelsFromBuffer(buf);
                        if (pad > 0 || bmp.getWidth() != pw) { Bitmap crop = Bitmap.createBitmap(bmp, 0, 0, pw, ph); bmp.recycle(); bmp = crop; }
                        ByteArrayOutputStream bos = new ByteArrayOutputStream();
                        bmp.compress(Bitmap.CompressFormat.JPEG, 68, bos);
                        bmp.recycle();
                        String b64 = Base64.encodeToString(bos.toByteArray(), Base64.NO_WRAP);
                        String js = "window.__kombainScreenFrame && window.__kombainScreenFrame('data:image/jpeg;base64," + b64 + "');";
                        emitScreen(js);
                    } catch (Throwable t) {
                        // drop this frame; next frame will retry
                    } finally {
                        try { if (img != null) img.close(); } catch (Throwable ignore) { }
                    }
                } }, screenHandler);
                screenVD = mediaProjection.createVirtualDisplay("elbrus-screen", screenCapW, screenCapH, screenCapDensity,
                        DisplayManager.VIRTUAL_DISPLAY_FLAG_AUTO_MIRROR, screenReader.getSurface(), null, screenHandler);
                mediaProjection.registerCallback(new MediaProjection.Callback() {
                    @Override public void onStop() { stopScreenCapture(); emitScreen("window.__kombainScreenStopped && window.__kombainScreenStopped();"); }
                }, screenHandler);
            } catch (Throwable t) {
                stopScreenCapture();
                String msg = String.valueOf(t.getMessage()).replace("'", " ").replace("\n", " ");
                emitScreen("window.__kombainScreenError && window.__kombainScreenError('capture','" + msg + "');");
            }
        } });
    }
    private void stopScreenCapture() {
        screenCapturing = false;
        try { if (screenVD != null) screenVD.release(); } catch (Throwable ignore) { }
        screenVD = null;
        try { if (screenReader != null) screenReader.close(); } catch (Throwable ignore) { }
        screenReader = null;
        try { if (mediaProjection != null) mediaProjection.stop(); } catch (Throwable ignore) { }
        mediaProjection = null;
        try { if (screenThread != null) { screenThread.quitSafely(); screenThread.interrupt(); } } catch (Throwable ignore) { }
        screenThread = null; screenHandler = null;
        try { stopService(new Intent(MainActivity.this, ScreenShareService.class)); } catch (Throwable ignore) { }
    }
    class ScreenBridge {
        @JavascriptInterface
        public boolean available() { return Build.VERSION.SDK_INT >= 21; }
        @JavascriptInterface
        public String start() {
            try {
                runOnUiThread(new Runnable() { public void run() {
                    try {
                        MediaProjectionManager mpm = (MediaProjectionManager) getSystemService(Context.MEDIA_PROJECTION_SERVICE);
                        if (mpm == null) { emitScreen("window.__kombainScreenError && window.__kombainScreenError('unsupported','no_service');"); return; }
                        startActivityForResult(mpm.createScreenCaptureIntent(), REQ_SCREEN);
                    } catch (Throwable t) {
                        emitScreen("window.__kombainScreenError && window.__kombainScreenError('start','" + String.valueOf(t.getMessage()).replace("'", " ") + "');");
                    }
                } });
                return "requesting";
            } catch (Throwable t) { return "fail:" + String.valueOf(t.getMessage()); }
        }
        @JavascriptInterface
        public void stop() {
            runOnUiThread(new Runnable() { public void run() {
                stopScreenCapture();
                emitScreen("window.__kombainScreenStopped && window.__kombainScreenStopped();");
            } });
        }
    }

    class VoiceBridge {
        @JavascriptInterface
        public boolean isAvailable() { return hasVoskModelFiles(); }
        @JavascriptInterface
        public boolean offline() { return true; }
        @JavascriptInterface
        public String engine() { return "vosk-small-cn-0.22+bundled"; }
        @JavascriptInterface
        public void start(final String lang) {
            runOnUiThread(new Runnable() { public void run() { requestVoiceStart(lang); } });
        }
        @JavascriptInterface
        public void stop() {
            runOnUiThread(new Runnable() { public void run() { requestVoiceStop(); } });
        }
        @JavascriptInterface
        public void cancel() {
            runOnUiThread(new Runnable() { public void run() { requestVoiceCancel(); } });
        }
    }

    /**
     * Streaming HTTP bridge. The page runs from file://, so browser fetch would hit CORS and
     * WebView has no streaming fetch guarantees. All model calls go through HttpURLConnection
     * here: every SSE line is pushed back into the page as it arrives.
     */
    /* v10.47: native location bridge (GPS / network last-known + single update) */
    private void startNativeLocate() {
        try {
            boolean fine = hasPerm(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED;
            boolean coarse = hasPerm(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
            if (!fine && !coarse) {
                pendingLocRequest = true;
                askPermissions(new String[]{Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION}, REQ_LOC);
                return;
            }
            final LocationManager lm = (LocationManager) getSystemService(Context.LOCATION_SERVICE);
            if (lm == null) { emitNativeLoc(false, 0, 0, 0, "no-service"); return; }
            Location best = null;
            for (String p : new String[]{LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER, LocationManager.PASSIVE_PROVIDER}) {
                try {
                    Location l = lm.getLastKnownLocation(p);
                    if (l != null && (best == null || l.getTime() > best.getTime())) best = l;
                } catch (Throwable ignore) {}
            }
            if (best != null) { emitNativeLoc(true, best.getLatitude(), best.getLongitude(), best.getAccuracy(), best.getProvider()); return; }
            String provider = null;
            try {
                if (lm.isProviderEnabled(LocationManager.GPS_PROVIDER)) provider = LocationManager.GPS_PROVIDER;
                else if (lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER)) provider = LocationManager.NETWORK_PROVIDER;
            } catch (Throwable ignore) {}
            if (provider == null) { emitNativeLoc(false, 0, 0, 0, "no-provider"); return; }
            final boolean[] done = {false};
            final LocationListener listener = new LocationListener() {
                @Override public void onLocationChanged(Location l) {
                    if (done[0] || l == null) return; done[0] = true;
                    try { lm.removeUpdates(this); } catch (Throwable ignore) {}
                    emitNativeLoc(true, l.getLatitude(), l.getLongitude(), l.getAccuracy(), l.getProvider());
                }
                @Override public void onLocationChanged(java.util.List<Location> locations) {
                    if (locations != null && !locations.isEmpty()) onLocationChanged(locations.get(0));
                }
                @Override public void onStatusChanged(String provider, int status, Bundle extras) {}
                @Override public void onProviderEnabled(String provider) {}
                @Override public void onProviderDisabled(String provider) {}
            };
            try { lm.requestLocationUpdates(provider, 1000L, 0f, listener, Looper.getMainLooper()); }
            catch (Throwable t) { emitNativeLoc(false, 0, 0, 0, "request-failed"); return; }
            new Handler(Looper.getMainLooper()).postDelayed(new Runnable() {
                @Override public void run() {
                    if (!done[0]) {
                        done[0] = true;
                        try { lm.removeUpdates(listener); } catch (Throwable ignore) {}
                        emitNativeLoc(false, 0, 0, 0, "timeout");
                    }
                }
            }, 9000L);
        } catch (Throwable t) { emitNativeLoc(false, 0, 0, 0, "error"); }
    }
    private void emitNativeLoc(final boolean ok, final double lat, final double lon, final float acc, final String provider) {
        runOnUiThread(new Runnable() { @Override public void run() {
            if (web == null) return;
            String pr = provider == null ? "" : provider.replace("'", "").replace("\\", "");
            String js = "window.__onNativeLoc && window.__onNativeLoc(" + (ok ? "true" : "false") + "," + lat + "," + lon + "," + acc + ",'" + pr + "')";
            try { web.evaluateJavascript(js, null); } catch (Throwable ignore) {}
        }});
    }
    class LocationBridge {
        @JavascriptInterface
        public void locate() {
            runOnUiThread(new Runnable() { public void run() { startNativeLocate(); } });
        }
    }

    /* v10.48: hardware console gate — enumerate real Bluetooth/USB devices, verify SPP handshake, send text commands */
    private void hwRequestScan() {
        try {
            if (Build.VERSION.SDK_INT >= 31) {
                boolean scanOk = hasPerm("android.permission.BLUETOOTH_SCAN") == PackageManager.PERMISSION_GRANTED;
                boolean connOk = hasPerm("android.permission.BLUETOOTH_CONNECT") == PackageManager.PERMISSION_GRANTED;
                if (!scanOk || !connOk) {
                    askPermissions(new String[]{"android.permission.BLUETOOTH_SCAN", "android.permission.BLUETOOTH_CONNECT"}, REQ_HW);
                    return;
                }
            } else {
                if (hasPerm(Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED) {
                    askPermissions(new String[]{Manifest.permission.ACCESS_FINE_LOCATION}, REQ_HW);
                    return;
                }
            }
        } catch (Throwable ignore) {}
        emitHwDevices(true);
    }
    private void emitHwDevices(boolean granted) {
        JSONArray arr = new JSONArray();
        if (granted) {
            try {
                BluetoothAdapter ad = BluetoothAdapter.getDefaultAdapter();
                if (ad != null) {
                    boolean can = true;
                    if (Build.VERSION.SDK_INT >= 31) {
                        can = hasPerm("android.permission.BLUETOOTH_CONNECT") == PackageManager.PERMISSION_GRANTED;
                    }
                    if (can) {
                        Set<BluetoothDevice> bonded = ad.getBondedDevices();
                        if (bonded != null) {
                            for (BluetoothDevice d : bonded) {
                                String nm = "";
                                try { nm = d.getName(); } catch (Throwable ignore) {}
                                if (nm == null || nm.trim().isEmpty()) nm = "蓝牙设备";
                                try {
                                    JSONObject o = new JSONObject();
                                    o.put("id", d.getAddress());
                                    o.put("name", nm);
                                    o.put("kind", "bt");
                                    o.put("transport", "蓝牙串口 SPP");
                                    arr.put(o);
                                } catch (Throwable ignore) {}
                            }
                        }
                    }
                }
            } catch (Throwable ignore) {}
            try {
                UsbManager um = (UsbManager) getSystemService(Context.USB_SERVICE);
                if (um != null) {
                    for (Map.Entry<String, UsbDevice> e : um.getDeviceList().entrySet()) {
                        UsbDevice ud = e.getValue();
                        String nm = "";
                        try { nm = ud.getProductName(); } catch (Throwable ignore) {}
                        if (nm == null || nm.trim().isEmpty()) nm = "USB 设备";
                        try {
                            JSONObject o = new JSONObject();
                            o.put("id", "usb:" + ud.getDeviceId());
                            o.put("name", nm + String.format(" [%04X:%04X]", ud.getVendorId(), ud.getProductId()));
                            o.put("kind", "usb");
                            o.put("transport", "USB / OTG");
                            arr.put(o);
                        } catch (Throwable ignore) {}
                    }
                }
            } catch (Throwable ignore) {}
        }
        final String js = "window.__onHwDevices && window.__onHwDevices(" + JSONObject.quote(arr.toString()) + ");";
        runOnUiThread(new Runnable() { @Override public void run() {
            if (web == null) return;
            try { web.evaluateJavascript(js, null); } catch (Throwable ignore) {}
        }});
    }
    private void emitHwVerified(final boolean ok, final String msg) {
        runOnUiThread(new Runnable() { @Override public void run() {
            if (web == null) return;
            String m = msg == null ? "" : msg;
            String js = "window.__onHwVerified && window.__onHwVerified(" + (ok ? "true" : "false") + "," + JSONObject.quote(m) + ")";
            try { web.evaluateJavascript(js, null); } catch (Throwable ignore) {}
        }});
    }
    private void emitHwResult(final boolean ok, final String msg) {
        runOnUiThread(new Runnable() { @Override public void run() {
            if (web == null) return;
            String m = msg == null ? "" : msg;
            String js = "window.__onHwResult && window.__onHwResult(" + (ok ? "true" : "false") + "," + JSONObject.quote(m) + ")";
            try { web.evaluateJavascript(js, null); } catch (Throwable ignore) {}
        }});
    }
    private void emitHwData(final String line) {
        runOnUiThread(new Runnable() { @Override public void run() {
            if (web == null) return;
            String l = line == null ? "" : line;
            String js = "window.__onHwData && window.__onHwData(" + JSONObject.quote(l) + ")";
            try { web.evaluateJavascript(js, null); } catch (Throwable ignore) {}
        }});
    }
    private synchronized void hwCloseSocket() {
        try { if (hwOut != null) hwOut.close(); } catch (Throwable ignore) {}
        try { if (hwSocket != null) hwSocket.close(); } catch (Throwable ignore) {}
        hwOut = null; hwSocket = null; hwAddr = "";
    }
    private void hwStartReader(final BluetoothSocket sock) {
        new Thread(new Runnable() { public void run() {
            try {
                InputStream in = sock.getInputStream();
                byte[] buf = new byte[512];
                StringBuilder line = new StringBuilder();
                int n;
                while ((n = in.read(buf)) > 0) {
                    for (int i = 0; i < n; i++) {
                        char c = (char) (buf[i] & 0xFF);
                        if (c == '\n' || c == '\r') {
                            if (line.length() > 0) { emitHwData(line.toString()); line.setLength(0); }
                        } else if (line.length() < 600) {
                            line.append(c);
                        }
                    }
                }
            } catch (Throwable ignore) {}
        }}).start();
    }
    private void hwVerify(final String id) {
        if (id == null || id.trim().isEmpty()) { emitHwVerified(false, "设备地址为空"); return; }
        if (id.startsWith("usb:")) { emitHwVerified(true, "USB 实体设备在线"); return; }
        final String addr = id.trim();
        new Thread(new Runnable() { public void run() {
            try {
                BluetoothAdapter ad = BluetoothAdapter.getDefaultAdapter();
                if (ad == null) { emitHwVerified(false, "本机没有蓝牙适配器"); return; }
                try { ad.cancelDiscovery(); } catch (Throwable ignore) {}
                BluetoothDevice dev = ad.getRemoteDevice(addr);
                BluetoothSocket sock = dev.createRfcommSocketToServiceRecord(UUID.fromString("00001101-0000-1000-8000-00805F9B34FB"));
                sock.connect();
                synchronized (MainActivity.this) {
                    hwCloseSocket();
                    hwSocket = sock;
                    hwOut = sock.getOutputStream();
                    hwAddr = addr;
                }
                hwStartReader(sock);
                emitHwVerified(true, "SPP 串口握手成功");
            } catch (Throwable t) {
                hwCloseSocket();
                emitHwVerified(false, "无法建立串口握手，确认设备已上电、已配对并在范围内");
            }
        }}).start();
    }
    private void hwSend(final String id, final String text) {
        if (text == null) return;
        if (id != null && id.startsWith("usb:")) { emitHwResult(false, "USB 串口发送尚未适配该设备协议"); return; }
        final String payload = text + "\n";
        new Thread(new Runnable() { public void run() {
            try {
                OutputStream out;
                synchronized (MainActivity.this) {
                    if (hwOut == null || !hwAddr.equals(id == null ? "" : id.trim())) { emitHwResult(false, "串口未连接，请重新验证设备"); return; }
                    out = hwOut;
                }
                out.write(payload.getBytes(StandardCharsets.UTF_8));
                out.flush();
                emitHwResult(true, "已发送：" + text);
            } catch (Throwable t) {
                emitHwResult(false, "发送失败：" + String.valueOf(t.getMessage()));
            }
        }}).start();
    }
    private void hwDisconnect() {
        synchronized (MainActivity.this) { hwCloseSocket(); }
        emitHwResult(true, "已断开设备");
    }
    class HardwareBridge {
        @JavascriptInterface
        public void scan() {
            runOnUiThread(new Runnable() { public void run() { hwRequestScan(); } });
        }
        @JavascriptInterface
        public void verify(final String id) {
            runOnUiThread(new Runnable() { public void run() { hwVerify(id); } });
        }
        @JavascriptInterface
        public void send(final String id, final String text) {
            runOnUiThread(new Runnable() { public void run() { hwSend(id, text); } });
        }
        @JavascriptInterface
        public void disconnect() {
            runOnUiThread(new Runnable() { public void run() { hwDisconnect(); } });
        }
    }

    class NetBridge {
        private final Map<String, HttpURLConnection> conns = new ConcurrentHashMap<>();
        private final ExecutorService pool = Executors.newCachedThreadPool();

        /* v6.7: open any URL in the phone's default browser (Google / Bing / Baidu / image sources) */
        @JavascriptInterface
        public void openUrl(final String url) {
            runOnUiThread(new Runnable() {
                public void run() {
                    try {
                        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        startActivity(i);
                    } catch (Exception ignore) { }
                }
            });
        }

        private String readClipboardText() {
            try {
                ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                if (cm == null || !cm.hasPrimaryClip()) return "";
                ClipData cd = cm.getPrimaryClip();
                if (cd == null || cd.getItemCount() == 0) return "";
                CharSequence cs = cd.getItemAt(0).coerceToText(MainActivity.this);
                return cs == null ? "" : cs.toString().trim();
            } catch (Throwable ignore) { return ""; }
        }

        private void armBgmReturn() {
            try {
                pendingBgmBaseline = readClipboardText();
                pendingBgmAt = System.currentTimeMillis();
            } catch (Throwable ignore) { }
        }

        private void handleMusicReturn() {
            try {
                if (pendingBgmAt <= 0) return;
                if (System.currentTimeMillis() - pendingBgmAt > 600000L) { pendingBgmAt = 0; pendingBgmBaseline = null; return; }
                final String clip = readClipboardText();
                if (clip.isEmpty()) return;
                String base = pendingBgmBaseline == null ? "" : pendingBgmBaseline.trim();
                if (clip.equals(base)) return;   // 没有新复制内容；保持等待，直到用户复制歌名或链接
                pendingBgmAt = 0; pendingBgmBaseline = null;
                if (web != null) {
                    web.post(new Runnable() { public void run() {
                        if (web != null) web.evaluateJavascript("window.ineyBgmReturn && window.ineyBgmReturn(" + JSONObject.quote(clip) + ")", null);
                    }});
                }
            } catch (Throwable ignore) { }
        }

        /* v1.0.0: 配乐直连已安装的音乐平台 App；未安装时弹窗提示下载，不直接跳网页 */
        @JavascriptInterface
        public void openMusicApp(final String platform, final String keyword, final String url) {
            runOnUiThread(new Runnable() {
                public void run() {
                    String name = "音乐平台";
                    String[] pkgs = new String[0];
                    String dl = url;
                    if ("douyin".equals(platform)) { name = "抖音"; pkgs = new String[]{"com.ss.android.ugc.aweme", "com.ss.android.ugc.aweme.lite"}; dl = "https://www.douyin.com/downloadpage"; }
                    else if ("kuaishou".equals(platform)) { name = "快手"; pkgs = new String[]{"com.smile.gifmaker", "com.kuaishou.nebula"}; dl = "https://www.kuaishou.com/download"; }
                    else if ("qishui".equals(platform)) { name = "汽水音乐"; pkgs = new String[]{"com.luna.music"}; dl = "https://music.douyin.com/qishui/"; }
                    else if ("netease".equals(platform)) { name = "网易云音乐"; pkgs = new String[]{"com.netease.cloudmusic"}; dl = "https://music.163.com/#/download"; }
                    else if ("qqmusic".equals(platform)) { name = "QQ音乐"; pkgs = new String[]{"com.tencent.qqmusic"}; dl = "https://y.qq.com/download/index.html"; }
                    final String kw = keyword == null ? "" : keyword.trim();
                    try {
                        if (kw.length() > 0) {
                            ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                            if (cm != null) cm.setPrimaryClip(ClipData.newPlainText("ELBRUS BGM", kw));
                        }
                    } catch (Throwable ignore) { }
                    String installedPkg = null;
                    for (String pkg : pkgs) {
                        try {
                            getPackageManager().getPackageInfo(pkg, 0);
                            installedPkg = pkg;
                            break;
                        } catch (Throwable ignore) { }
                    }
                    if (installedPkg != null) {
                        boolean opened = false;
                        boolean deepOpened = false;
                        String[] deepLinks = null;
                        try {
                            if ("douyin".equals(platform)) {
                                deepLinks = new String[]{
                                    "snssdk1128://aweme/capture?refer=elbrus&enter_from=elbrus",
                                    "snssdk1128://record?refer=elbrus"
                                };
                            } else if ("kuaishou".equals(platform)) {
                                deepLinks = new String[]{
                                    "kwai://record?refer=elbrus"
                                };
                            }
                        } catch (Throwable ignore) { }
                        if (deepLinks != null) {
                            for (String link : deepLinks) {
                                try {
                                    Intent deep = new Intent(Intent.ACTION_VIEW, Uri.parse(link));
                                    deep.setPackage(installedPkg);
                                    deep.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                                    if (deep.resolveActivity(getPackageManager()) != null) {
                                        startActivity(deep);
                                        opened = true;
                                        deepOpened = true;
                                        break;
                                    }
                                } catch (Throwable ignore) { }
                            }
                        }
                        if (!opened) {
                            try {
                                Intent launch = getPackageManager().getLaunchIntentForPackage(installedPkg);
                                if (launch != null) {
                                    launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                                    startActivity(launch);
                                    opened = true;
                                }
                            } catch (Throwable ignore) { }
                        }
                        if (opened) {
                            armBgmReturn();
                            String tip;
                            if (deepOpened && "douyin".equals(platform)) {
                                tip = kw.length() > 0 ? "已打开抖音拍摄页，点顶部「选择音乐」；歌名已复制" : "已打开抖音拍摄页，点顶部「选择音乐」";
                            } else if (deepOpened && "kuaishou".equals(platform)) {
                                tip = kw.length() > 0 ? "已打开快手拍摄页；歌名已复制" : "已打开快手拍摄页";
                            } else {
                                tip = kw.length() > 0 ? ("已打开" + name + "，搜索词已复制") : ("已打开" + name);
                            }
                            Toast.makeText(MainActivity.this, tip, Toast.LENGTH_LONG).show();
                            return;
                        }
                    }
                    final String finalName = name;
                    final String finalDl = dl;
                    try {
                        new android.app.AlertDialog.Builder(MainActivity.this)
                            .setTitle("未安装" + finalName)
                            .setMessage("手机里没有检测到" + finalName + "。要前往官方页面下载吗？")
                            .setPositiveButton("去下载", (d, w) -> {
                                try {
                                    Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(finalDl));
                                    i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                                    startActivity(i);
                                } catch (Throwable ignore) { }
                            })
                            .setNegativeButton("取消", null)
                            .show();
                    } catch (Throwable ignore) { }
                }
            });
        }

        @JavascriptInterface
        public void postStream(final String url, final String headersJson, final String bodyJson, final String reqId) {
            pool.execute(() -> {
                HttpURLConnection c = null;
                try {
                    c = (HttpURLConnection) new URL(url).openConnection();
                    c.setRequestMethod("POST");
                    c.setConnectTimeout(20000);
                    c.setReadTimeout(180000);
                    c.setDoOutput(true);
                    c.setUseCaches(false);
                    c.setRequestProperty("Content-Type", "application/json; charset=utf-8");
                    c.setRequestProperty("Accept", "text/event-stream");
                    JSONObject hs = new JSONObject(headersJson == null ? "{}" : headersJson);
                    Iterator<String> keys = hs.keys();
                    while (keys.hasNext()) {
                        String k = keys.next();
                        c.setRequestProperty(k, hs.getString(k));
                    }
                    conns.put(reqId, c);
                    byte[] out = (bodyJson == null ? "" : bodyJson).getBytes(StandardCharsets.UTF_8);
                    try (OutputStream os = c.getOutputStream()) {
                        os.write(out);
                        os.flush();
                    }
                    int code = c.getResponseCode();
                    InputStream is = code >= 400 ? c.getErrorStream() : c.getInputStream();
                    if (is == null) {
                        emitEnd(reqId, code, "empty response");
                        return;
                    }
                    try (BufferedReader br = new BufferedReader(new InputStreamReader(is, StandardCharsets.UTF_8))) {
                        String line;
                        while ((line = br.readLine()) != null) {
                            if (!emitLine(reqId, line)) break;
                        }
                    }
                    emitEnd(reqId, code, "");
                } catch (Exception e) {
                    emitEnd(reqId, 0, e.getClass().getSimpleName() + ": " + String.valueOf(e.getMessage()));
                } finally {
                    conns.remove(reqId);
                    if (c != null) c.disconnect();
                }
            });
        }

        /** Non-streaming GET (connection test / model list). Keeps the page free of CORS limits. */
        @JavascriptInterface
        public void getText(final String url, final String headersJson, final String reqId) {
            pool.execute(() -> {
                HttpURLConnection c = null;
                try {
                    c = (HttpURLConnection) new URL(url).openConnection();
                    c.setRequestMethod("GET");
                    c.setConnectTimeout(12000);
                    c.setReadTimeout(20000);
                    c.setUseCaches(false);
                    JSONObject hs = new JSONObject(headersJson == null ? "{}" : headersJson);
                    boolean hasAccept = false, hasLang = false, hasUa = false;
                    java.util.ArrayList<String> hkeys = new java.util.ArrayList<>();
                    Iterator<String> keys = hs.keys();
                    while (keys.hasNext()) {
                        String k = keys.next(); hkeys.add(k);
                        String lk = k.toLowerCase();
                        if (lk.equals("accept")) hasAccept = true;
                        if (lk.equals("accept-language")) hasLang = true;
                        if (lk.equals("user-agent")) hasUa = true;
                    }
                    if (!hasUa) c.setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android 10) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36");
                    if (!hasAccept) c.setRequestProperty("Accept", "text/html,application/xhtml+xml,application/xml;q=0.9,application/json;q=0.8,*/*;q=0.7");
                    if (!hasLang) c.setRequestProperty("Accept-Language", "zh-CN,zh;q=0.9,en;q=0.8");
                    c.setRequestProperty("Accept-Charset", "UTF-8");
                    for (String k : hkeys) c.setRequestProperty(k, hs.getString(k));
                    int code = c.getResponseCode();
                    InputStream is = code >= 400 ? c.getErrorStream() : c.getInputStream();
                    StringBuilder sb = new StringBuilder();
                    if (is != null) {
                        try (BufferedReader br = new BufferedReader(new InputStreamReader(is, StandardCharsets.UTF_8))) {
                            String line;
                            while ((line = br.readLine()) != null && sb.length() < 900000) {
                                sb.append(line).append('\n');
                            }
                        }
                    }
                    emitGetEnd(reqId, code, sb.toString(), "");
                } catch (Exception e) {
                    emitGetEnd(reqId, 0, "", e.getClass().getSimpleName() + ": " + String.valueOf(e.getMessage()));
                } finally {
                    if (c != null) c.disconnect();
                }
            });
        }

        private void emitGetEnd(String reqId, int code, String body, String err) {
            final String js = "window.__kombainGetEnd && window.__kombainGetEnd("
                    + JSONObject.quote(reqId) + "," + code + "," + JSONObject.quote(body == null ? "" : body)
                    + "," + JSONObject.quote(err == null ? "" : err) + ");";
            runOnUiThread(() -> { if (web != null) web.evaluateJavascript(js, null); });
        }

        @JavascriptInterface
        public void abort(String reqId) {
            HttpURLConnection c = conns.remove(reqId);
            if (c != null) {
                try { c.disconnect(); } catch (Exception ignore) { }
            }
        }

        private boolean emitLine(String reqId, String line) {
            final String js = "window.__kombainNetLine && window.__kombainNetLine("
                    + JSONObject.quote(reqId) + "," + JSONObject.quote(line) + ");";
            runOnUiThread(() -> { if (web != null) web.evaluateJavascript(js, null); });
            return !Thread.currentThread().isInterrupted();
        }

        private void emitEnd(String reqId, int code, String err) {
            final String js = "window.__kombainNetEnd && window.__kombainNetEnd("
                    + JSONObject.quote(reqId) + "," + code + "," + JSONObject.quote(err == null ? "" : err) + ");";
            runOnUiThread(() -> { if (web != null) web.evaluateJavascript(js, null); });
        }
    }

    @Override
    protected void onDestroy() {
        stopScreenCapture();
        stopVoskQuiet();
        flushWebState();
        if (web != null) {
            web.destroy();
        }
        super.onDestroy();
    }

    /* ================= v8.7 内置离线大模型：llama.cpp + Qwen2.5-1.5B-Instruct Q3_K_XL ================= */
    static {
        try { System.loadLibrary("elbrus_llm"); } catch (Throwable ignored) { }
    }
    class LocalLLMBridge {
        private final Object modelLock = new Object();
        private String cachedPath = null;

        private boolean libReady() {
            try { nativeInfo(); return true; } catch (Throwable t) { return false; }
        }

        private File internalModelFile() { return new File(new File(getFilesDir(), "elbrus-llm"), "model.gguf"); }
        private boolean assetPresent() {
            File f = internalModelFile();
            if (f.exists() && f.length() > 300000000L) return true;
            InputStream in = null;
            try { in = getAssets().open("elbrus-llm/qwen2.5-1.5b-instruct-q3_k_xl.gguf"); return true; }
            catch (Throwable t) { return false; }
            finally { try { if (in != null) in.close(); } catch (Throwable ignored) { } }
        }

        private long modelAssetBytes() {
            try (android.content.res.AssetFileDescriptor afd = getAssets().openFd("elbrus-llm/qwen2.5-1.5b-instruct-q3_k_xl.gguf")) {
                return afd.getLength();
            } catch (Throwable t) { return 0L; }
        }

        @JavascriptInterface
        public String info() {
            try {
                org.json.JSONObject o = new org.json.JSONObject();
                o.put("name", "SELF-CORE local");
                o.put("file", "");
                o.put("bytes", modelAssetBytes());
                o.put("engine", "selfcore");
                o.put("ctx", 2048);
                o.put("lib", libReady());
                o.put("asset", assetPresent());
                return o.toString();
            } catch (Throwable t) {
                return "{\"name\":\"SELF-CORE local\",\"lib\":false,\"asset\":false}";
            }
        }

        @JavascriptInterface
        public boolean available() { return libReady() && assetPresent(); }

        private void emitEvent(final String type, final String data) {
            runOnUiThread(new Runnable() { public void run() {
                if (web == null) return;
                web.evaluateJavascript("window.__elbrusLocalLLMEvent && window.__elbrusLocalLLMEvent(" + JSONObject.quote(type) + "," + JSONObject.quote(data) + ")", null);
            }});
        }

        private File ensureLocalModel() throws Exception {
            synchronized (modelLock) {
                File out = internalModelFile();
                if (cachedPath != null) {
                    File cf = new File(cachedPath);
                    if (cf.exists() && cf.length() > 300000000L) return cf;
                }
                if (out.exists() && out.length() > 300000000L) { cachedPath = out.getAbsolutePath(); return out; }
                File dir = out.getParentFile();
                if (dir != null && !dir.exists()) dir.mkdirs();
                File tmp = new File(dir, "model.gguf.tmp");
                long total = modelAssetBytes();
                if (total <= 0) total = 936683264L;
                InputStream in = getAssets().open("elbrus-llm/qwen2.5-1.5b-instruct-q3_k_xl.gguf");
                FileOutputStream fos = new FileOutputStream(tmp);
                byte[] buf = new byte[1024 * 1024];
                long copied = 0; int lastTenth = -1; int n;
                emitEvent("copy", "0.0");
                while ((n = in.read(buf)) > 0) {
                    fos.write(buf, 0, n); copied += n;
                    int tenth = (int) Math.min(1000, copied * 1000 / total);
                    if (tenth != lastTenth) {
                        lastTenth = tenth;
                        emitEvent("copy", String.format(java.util.Locale.US, "%.1f", tenth / 10.0));
                    }
                }
                fos.flush(); fos.getFD().sync(); fos.close(); in.close();
                if (out.exists()) out.delete();
                if (!tmp.renameTo(out)) throw new Exception("模型解包重命名失败");
                cachedPath = out.getAbsolutePath();
                emitEvent("copy", "100.0");
                return out;
            }
        }

        private boolean tryDownloadUrl(String url, File out, File tmp) throws Exception {
            HttpURLConnection c = null; InputStream in = null; FileOutputStream fos = null;
            try {
                c = (HttpURLConnection) new URL(url).openConnection();
                c.setInstanceFollowRedirects(true);
                c.setConnectTimeout(20000);
                c.setReadTimeout(60000);
                c.setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android 10) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36");
                int code = c.getResponseCode();
                if (code >= 300 && code < 400) {
                    String loc = c.getHeaderField("Location");
                    if (loc != null && loc.startsWith("http")) { c.disconnect(); return tryDownloadUrl(loc, out, tmp); }
                }
                if (code != 200) throw new Exception("HTTP " + code);
                long total = c.getContentLengthLong();
                if (total > 0 && total < 300000000L) throw new Exception("模型文件过小（" + total + " bytes）");
                in = c.getInputStream();
                fos = new FileOutputStream(tmp);
                byte[] buf = new byte[1024 * 1024];
                long got = 0; int lastTenth = -1, n;
                emitEvent("download", "0.0");
                while ((n = in.read(buf)) > 0) {
                    fos.write(buf, 0, n); got += n;
                    if (total > 0) {
                        int tenth = (int) Math.min(1000, got * 1000 / total);
                        if (tenth != lastTenth) {
                            lastTenth = tenth;
                            if (tenth % 10 == 0 || tenth == 1000)
                                emitEvent("download", String.format(java.util.Locale.US, "%.1f", tenth / 10.0));
                        }
                    }
                }
                fos.flush(); try { fos.getFD().sync(); } catch (Throwable ignore) { } fos.close(); fos = null;
                in.close(); in = null;
                if (got < 300000000L) throw new Exception("下载不完整（" + got + " bytes）");
                FileInputStream chk = new FileInputStream(tmp);
                byte[] magic = new byte[4]; int rn = chk.read(magic); chk.close();
                if (rn < 4 || magic[0] != 'G' || magic[1] != 'G' || magic[2] != 'U' || magic[3] != 'F') throw new Exception("下载内容不是 GGUF 模型");
                if (out.exists()) out.delete();
                if (!tmp.renameTo(out)) throw new Exception("模型保存失败");
                return true;
            } finally {
                try { if (fos != null) fos.close(); } catch (Throwable ignore) { }
                try { if (in != null) in.close(); } catch (Throwable ignore) { }
                try { if (c != null) c.disconnect(); } catch (Throwable ignore) { }
            }
        }
        @JavascriptInterface
        public boolean modelDownloaded() {
            File f = internalModelFile();
            return f.exists() && f.length() > 300000000L;
        }
        @JavascriptInterface
        public void downloadModel(final String url) {
            new Thread(new Runnable() { public void run() {
                File out = internalModelFile(); File dir = out.getParentFile();
                if (dir != null && !dir.exists()) dir.mkdirs();
                File tmp = new File(dir, "model.gguf.tmp");
                try {
                    try { if (tmp.exists()) tmp.delete(); } catch (Throwable ignore) { }
                    String primary = (url == null ? "" : url.trim());
                    if (primary.isEmpty()) throw new Exception("下载地址为空");
                    try { tryDownloadUrl(primary, out, tmp); }
                    catch (Exception e1) {
                        if (primary.contains("huggingface.co")) {
                            emitEvent("download", "mirror");
                            String mirror = primary.replace("huggingface.co", "hf-mirror.com");
                            try { tryDownloadUrl(mirror, out, tmp); }
                            catch (Exception e2) { throw new Exception(e1.getMessage() + " / 镜像: " + e2.getMessage()); }
                        } else throw e1;
                    }
                    synchronized (modelLock) { cachedPath = out.getAbsolutePath(); }
                    emitEvent("download", "100.0");
                    emitEvent("model-done", String.valueOf(out.length()));
                } catch (Throwable t) {
                    try { if (tmp.exists()) tmp.delete(); } catch (Throwable ignore) { }
                    emitEvent("model-error", String.valueOf(t.getMessage() != null ? t.getMessage() : t.toString()));
                }
            } }).start();
        }

        @JavascriptInterface
        public void chat(final String prompt, final int maxTokens, final int reqId) {
            new Thread(new Runnable() { public void run() {
                String res; boolean ok = true;
                try {
                    if (!libReady()) throw new Exception("当前安装包不含本机架构的离线推理库（仅 arm64-v8a）");
                    File mf = ensureLocalModel();
                    emitEvent("state", "generating");
                    int threads = Math.max(2, Math.min(6, Runtime.getRuntime().availableProcessors() / 2));
                    res = nativeAsk(mf.getAbsolutePath(), prompt, maxTokens, 2048, threads);
                } catch (Throwable t) {
                    ok = false;
                    res = "本地离线模型出错：" + (t.getMessage() != null ? t.getMessage() : t.toString());
                }
                final String out = res; final boolean okf = ok;
                runOnUiThread(new Runnable() { public void run() {
                    if (web == null) return;
                    web.evaluateJavascript("window.__elbrusLocalLLM && window.__elbrusLocalLLM(" + reqId + "," + JSONObject.quote(out) + "," + (okf ? "true" : "false") + ")", null);
                }});
            }}).start();
        }
    }

    private static native String nativeAsk(String modelPath, String prompt, int maxTokens, int nCtx, int nThreads);
    private static native String nativeInfo();
}