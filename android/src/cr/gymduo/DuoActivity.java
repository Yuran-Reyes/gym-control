package cr.gymduo;

import android.Manifest;
import android.app.Activity;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothManager;
import android.bluetooth.le.BluetoothLeScanner;
import android.bluetooth.le.ScanCallback;
import android.bluetooth.le.ScanRecord;
import android.bluetooth.le.ScanResult;
import android.bluetooth.le.ScanSettings;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.util.SparseArray;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import org.json.JSONObject;

public final class DuoActivity extends Activity {
    private static final String HOME = "https://yuran-reyes.github.io/gym-control/";
    private static final int SCAN_PERMISSION = 10;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable timeout = () -> finishScan(0, "timeout");
    private WebView web;
    private BluetoothLeScanner scanner;
    private ScanCallback callback;
    private String requestId;
    private boolean askingPermission;

    private static boolean trusted(Uri url) {
        return url != null && "https".equals(url.getScheme())
            && "yuran-reyes.github.io".equals(url.getEncodedAuthority())
            && ("/gym-control/".equals(url.getEncodedPath())
                || "/gym-control/index.html".equals(url.getEncodedPath()));
    }

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setUserAgentString(settings.getUserAgentString() + " GymControlDUOAndroid/1");
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                if (!request.isForMainFrame()) return "gymduo".equals(url.getScheme());
                if ("gymduo".equals(url.getScheme())) {
                    String id = url.getLastPathSegment();
                    if (trusted(Uri.parse(view.getUrl() == null ? "" : view.getUrl()))
                            && "scale".equals(url.getEncodedAuthority()) && id != null
                            && id.matches("[a-f0-9-]{36}")) {
                        if (("/start/" + id).equals(url.getEncodedPath()) && !askingPermission) {
                            stopScan();
                            requestId = id;
                            checkPermissions();
                        } else if (("/cancel/" + id).equals(url.getEncodedPath()) && id.equals(requestId)) {
                            requestId = null;
                            stopScan();
                        }
                    }
                    return true;
                }
                if (trusted(url)) return false;
                if ("https".equals(url.getScheme()) && request.hasGesture()) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, url)); }
                    catch (android.content.ActivityNotFoundException ignored) {}
                }
                return true;
            }
        });
        setContentView(web);
        web.loadUrl(HOME);
    }

    private boolean has(String permission) {
        return checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED;
    }

    private boolean canScan() {
        if (Build.VERSION.SDK_INT >= 31) {
            return has(Manifest.permission.BLUETOOTH_SCAN) && has(Manifest.permission.BLUETOOTH_CONNECT);
        }
        return has(Manifest.permission.ACCESS_FINE_LOCATION);
    }

    private void checkPermissions() {
        if (canScan()) {
            startScan();
            return;
        }
        askingPermission = true;
        String[] permissions = Build.VERSION.SDK_INT >= 31
            ? new String[]{Manifest.permission.BLUETOOTH_SCAN, Manifest.permission.BLUETOOTH_CONNECT}
            : new String[]{Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION};
        requestPermissions(permissions, SCAN_PERMISSION);
    }

    @Override public void onRequestPermissionsResult(int code, String[] names, int[] grants) {
        super.onRequestPermissionsResult(code, names, grants);
        if (code != SCAN_PERMISSION) return;
        askingPermission = false;
        if (requestId == null) return;
        if (canScan()) startScan();
        else finishScan(0, "permission");
    }

    private void startScan() {
        try {
            BluetoothManager manager = getSystemService(BluetoothManager.class);
            BluetoothAdapter adapter = manager == null ? null : manager.getAdapter();
            scanner = adapter == null ? null : adapter.getBluetoothLeScanner();
            if (scanner == null) {
                finishScan(0, adapter == null ? "unavailable" : "bluetooth");
                return;
            }
            callback = new ScanCallback() {
                @Override public void onScanFailed(int error) {
                    if (callback == this) finishScan(0, "unavailable");
                }

                @Override public void onScanResult(int type, ScanResult result) {
                    if (callback != this) return;
                    ScanRecord record = result.getScanRecord();
                    if (record == null || !"Yoda1".equals(record.getDeviceName())) return;
                    SparseArray<byte[]> data = record.getManufacturerSpecificData();
                    for (int i = 0; i < data.size(); i++) {
                        double kg = YodaWeight.stableKilograms(record.getDeviceName(), data.keyAt(i), data.valueAt(i));
                        if (kg > 0) {
                            finishScan(kg, "ok");
                            return;
                        }
                    }
                }
            };
            scanner.startScan(null, new ScanSettings.Builder().setScanMode(ScanSettings.SCAN_MODE_LOW_LATENCY).build(), callback);
            handler.postDelayed(timeout, 30000);
        } catch (SecurityException denied) {
            finishScan(0, "permission");
        } catch (IllegalStateException unavailable) {
            finishScan(0, "bluetooth");
        }
    }

    private void stopScan() {
        handler.removeCallbacks(timeout);
        ScanCallback active = callback;
        callback = null;
        if (scanner != null && active != null) {
            try { scanner.stopScan(active); }
            catch (SecurityException | IllegalStateException ignored) {}
        }
        scanner = null;
    }

    private void finishScan(double kg, String status) {
        stopScan();
        String id = requestId;
        requestId = null;
        if (id != null && web.getUrl() != null && trusted(Uri.parse(web.getUrl()))) {
            web.evaluateJavascript("window.receiveScaleReading?.(" + JSONObject.quote(id) + ","
                    + kg + "," + JSONObject.quote(status) + ")", null);
        }
    }

    @Override protected void onPause() {
        super.onPause();
        if (!askingPermission && requestId != null) finishScan(0, "paused");
    }

    @Override protected void onDestroy() {
        stopScan();
        web.destroy();
        super.onDestroy();
    }
}
