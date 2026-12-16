package com.umrah.guide;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.JsResult;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.LinearLayout;
import android.widget.Toast;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;

public class MainActivity extends Activity {

    private static final String PREFS_NAME = "umrah_guide_prefs";
    private static final String KEY_STATE_BACKUP = "state_json";

    private WebView webView;
    private View statusSpacer;
    private View navSpacer;
    private LinearLayout rootLayout;

    private volatile boolean volumeKeyCounterEnabled = false;
    private long lastBackPressMs = 0L;

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        boolean savedDark = isSavedDarkMode();

        rootLayout = new LinearLayout(this);
        rootLayout.setOrientation(LinearLayout.VERTICAL);
        rootLayout.setLayoutParams(new ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT));
        rootLayout.setBackgroundColor(Color.parseColor(savedDark ? "#0B111B" : "#F6F7F9"));

        statusSpacer = new View(this);
        statusSpacer.setBackgroundColor(Color.parseColor(savedDark ? "#09111E" : "#132844"));
        statusSpacer.setLayoutParams(new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, 0));

        webView = new WebView(this);
        LinearLayout.LayoutParams webParams = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f);
        webView.setLayoutParams(webParams);
        webView.setBackgroundColor(Color.parseColor(savedDark ? "#0B111B" : "#F6F7F9"));
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);

        navSpacer = new View(this);
        navSpacer.setBackgroundColor(Color.parseColor(savedDark ? "#141E2F" : "#FFFFFF"));
        navSpacer.setLayoutParams(new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, 0));

        rootLayout.addView(statusSpacer);
        rootLayout.addView(webView);
        rootLayout.addView(navSpacer);
        setContentView(rootLayout);

        setupEdgeToEdgeInsets();
        applyNativeThemeColors(savedDark);
        setupWebView();
        setupBackNavigation();

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState);
        } else {
            webView.loadUrl("file:///android_asset/index.html");
        }
    }

    private void setupEdgeToEdgeInsets() {
        rootLayout.setOnApplyWindowInsetsListener((v, insets) -> {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                Insets bars = insets.getInsets(
                        WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                Insets ime = insets.getInsets(WindowInsets.Type.ime());

                ViewGroup.LayoutParams topLp = statusSpacer.getLayoutParams();
                topLp.height = bars.top;
                statusSpacer.setLayoutParams(topLp);

                int bottomInset = Math.max(bars.bottom, ime.bottom);
                ViewGroup.LayoutParams botLp = navSpacer.getLayoutParams();
                botLp.height = bottomInset;
                navSpacer.setLayoutParams(botLp);

                rootLayout.setPadding(bars.left, 0, bars.right, 0);
                return WindowInsets.CONSUMED;
            }
            return v.onApplyWindowInsets(insets);
        });
    }

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    private void setupWebView() {
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(true);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(true);
        settings.setTextZoom(100);
        settings.setMediaPlaybackRequiresUserGesture(true);

        webView.addJavascriptInterface(new AndroidBridge(), "AndroidBridge");

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (uri != null) {
                    String scheme = uri.getScheme();
                    if ("http".equalsIgnoreCase(scheme) || "https".equalsIgnoreCase(scheme)) {
                        launchExternalUrl(uri.toString());
                        return true;
                    }
                }
                return false;
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onJsConfirm(WebView view, String url, String message, JsResult result) {
                new AlertDialog.Builder(MainActivity.this)
                        .setTitle("تأكيد")
                        .setMessage(message)
                        .setPositiveButton("نعم", (dialog, which) -> result.confirm())
                        .setNegativeButton("إلغاء", (dialog, which) -> result.cancel())
                        .setOnCancelListener(dialog -> result.cancel())
                        .show();
                return true;
            }
        });
    }

    private void setupBackNavigation() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT,
                    new OnBackInvokedCallback() {
                        @Override
                        public void onBackInvoked() {
                            handleAppBack();
                        }
                    });
        }
    }

    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() {
        handleAppBack();
    }

    private void handleAppBack() {
        if (webView == null) {
            finish();
            return;
        }
        webView.evaluateJavascript(
                "(function(){ return (window.UmrahApp && window.UmrahApp.handleBackPress) ? window.UmrahApp.handleBackPress() : 'exit'; })()",
                value -> {
                    if (value != null && value.contains("handled")) {
                        return;
                    }
                    long now = System.currentTimeMillis();
                    if (now - lastBackPressMs < 2000) {
                        finish();
                    } else {
                        lastBackPressMs = now;
                        Toast.makeText(MainActivity.this, "اضغط رجوع مرة أخرى للخروج", Toast.LENGTH_SHORT).show();
                    }
                });
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent event) {
        if (volumeKeyCounterEnabled) {
            int code = event.getKeyCode();
            if (code == KeyEvent.KEYCODE_VOLUME_UP || code == KeyEvent.KEYCODE_VOLUME_DOWN) {
                if (event.getAction() == KeyEvent.ACTION_DOWN) {
                    final int delta = (code == KeyEvent.KEYCODE_VOLUME_UP) ? 1 : -1;
                    if (webView != null) {
                        webView.evaluateJavascript(
                                "if(window.UmrahApp && window.UmrahApp.handleVolumeKey){window.UmrahApp.handleVolumeKey(" + delta + ");}",
                                null);
                    }
                }
                return true;
            }
        }
        return super.dispatchKeyEvent(event);
    }

    private boolean isSavedDarkMode() {
        try {
            SharedPreferences prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
            String raw = prefs.getString(KEY_STATE_BACKUP, "");
            return raw != null && raw.contains("\"theme\":\"dark\"");
        } catch (Exception e) {
            return false;
        }
    }

    private void applyNativeThemeColors(boolean isDark) {
        int topColor = Color.parseColor(isDark ? "#09111E" : "#132844");
        int navColor = Color.parseColor(isDark ? "#141E2F" : "#FFFFFF");
        int bgColor = Color.parseColor(isDark ? "#0B111B" : "#F6F7F9");

        if (statusSpacer != null) statusSpacer.setBackgroundColor(topColor);
        if (navSpacer != null) navSpacer.setBackgroundColor(navColor);
        if (rootLayout != null) rootLayout.setBackgroundColor(bgColor);
        if (webView != null) webView.setBackgroundColor(bgColor);

        Window window = getWindow();
        if (window != null) {
            window.setStatusBarColor(topColor);
            window.setNavigationBarColor(navColor);

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                WindowInsetsController controller = window.getInsetsController();
                if (controller != null) {
                    // Status bar always dark emerald -> light icons (0)
                    controller.setSystemBarsAppearance(0, WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS);
                    // Navigation bar -> dark icons in light mode, light icons in dark mode
                    int navAppearance = isDark ? 0 : WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                    controller.setSystemBarsAppearance(navAppearance, WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS);
                }
            } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                View decor = window.getDecorView();
                int flags = decor.getSystemUiVisibility();
                flags &= ~View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
                if (isDark) {
                    flags &= ~View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
                } else {
                    flags |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
                }
                decor.setSystemUiVisibility(flags);
            }
        }
    }

    private void performVibration(String pattern) {
        Vibrator vibrator = null;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            VibratorManager vm = (VibratorManager) getSystemService(Context.VIBRATOR_MANAGER_SERVICE);
            if (vm != null) vibrator = vm.getDefaultVibrator();
        } else {
            vibrator = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
        }
        if (vibrator == null || !vibrator.hasVibrator()) return;

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            if ("complete".equals(pattern)) {
                long[] timings = new long[]{0, 55, 70, 120};
                int[] amps = new int[]{0, 190, 0, 255};
                vibrator.vibrate(VibrationEffect.createWaveform(timings, amps, -1));
            } else if ("step".equals(pattern)) {
                vibrator.vibrate(VibrationEffect.createOneShot(40, 170));
            } else {
                vibrator.vibrate(VibrationEffect.createOneShot(20, 130));
            }
        } else {
            @SuppressWarnings("deprecation")
            long duration = "complete".equals(pattern) ? 140 : ("step".equals(pattern) ? 40 : 20);
            vibrator.vibrate(duration);
        }
    }

    private void launchExternalUrl(String url) {
        if (url == null || (!url.startsWith("http://") && !url.startsWith("https://"))) {
            return;
        }
        try {
            Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(intent);
        } catch (Exception e) {
            Toast.makeText(this, "تعذّر فتح الرابط", Toast.LENGTH_SHORT).show();
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        if (webView != null) {
            webView.saveState(outState);
        }
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.destroy();
        }
        super.onDestroy();
    }

    public class AndroidBridge {

        @JavascriptInterface
        public boolean isAndroidApp() {
            return true;
        }

        @JavascriptInterface
        public void vibrate(String pattern) {
            runOnUiThread(() -> performVibration(pattern));
        }

        @JavascriptInterface
        public void setKeepScreenOn(boolean enabled) {
            runOnUiThread(() -> {
                if (enabled) {
                    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                } else {
                    getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                }
            });
        }

        @JavascriptInterface
        public void setThemeColors(boolean isDark) {
            runOnUiThread(() -> applyNativeThemeColors(isDark));
        }

        @JavascriptInterface
        public void openExternalUrl(String url) {
            runOnUiThread(() -> launchExternalUrl(url));
        }

        @JavascriptInterface
        public void setVolumeKeyCounterEnabled(boolean enabled) {
            volumeKeyCounterEnabled = enabled;
        }

        @JavascriptInterface
        public void saveBackupState(String json) {
            if (json == null) return;
            SharedPreferences prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
            prefs.edit().putString(KEY_STATE_BACKUP, json).apply();
        }

        @JavascriptInterface
        public String loadBackupState() {
            SharedPreferences prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
            return prefs.getString(KEY_STATE_BACKUP, "");
        }
    }
}
