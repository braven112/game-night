package com.brandonshields.gamenight;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.AlertDialog;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;

/**
 * Game Night for Google TV: the website's /tv page, full screen.
 *
 * Phones are the controllers, so the remote only needs Back (leave) and OK (try
 * again when the network is down). The app adds a home-screen tile, a screen
 * that stays awake, and sound without a tap.
 */
public class MainActivity extends Activity {

    /** Lets the site tell the TV app from a browser. */
    private static final String UA_SUFFIX = " GameNightTV/" + BuildConfig.VERSION_NAME;
    private static final String HOME_HOST = Uri.parse(BuildConfig.START_URL).getHost();

    private FrameLayout root;
    private WebView webView;
    private View offlineView;
    private boolean pageFailed;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        root = new FrameLayout(this);
        root.setBackgroundColor(getColor(R.color.board));
        offlineView = buildOfflineView();
        offlineView.setVisibility(View.GONE);
        root.addView(offlineView, fill());
        setContentView(root);
        openGame();
    }

    @SuppressLint("SetJavaScriptEnabled")
    private void openGame() {
        webView = new WebView(this);
        webView.setBackgroundColor(getColor(R.color.board));
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(true);
        settings.setUserAgentString(settings.getUserAgentString() + UA_SUFFIX);
        webView.setWebViewClient(new GameClient());
        root.addView(webView, 0, fill());
        webView.loadUrl(BuildConfig.START_URL);
        webView.requestFocus();
    }

    private static FrameLayout.LayoutParams fill() {
        return new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT);
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) webView.onResume();
    }

    @Override
    protected void onPause() {
        if (webView != null) webView.onPause();
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            root.removeView(webView);
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent event) {
        if (pageFailed && event.getAction() == KeyEvent.ACTION_UP && isSelectKey(event.getKeyCode())) {
            pageFailed = false;
            offlineView.setVisibility(View.GONE);
            webView.loadUrl(BuildConfig.START_URL);
            webView.requestFocus();
            return true;
        }
        return super.dispatchKeyEvent(event);
    }

    /** One stray press of Back must not end family game night. */
    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        new AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert)
                .setTitle(R.string.exit_title)
                .setPositiveButton(R.string.exit_stay, null)
                .setNegativeButton(R.string.exit_leave, (dialog, which) -> finish())
                .show();
    }

    private static boolean isSelectKey(int code) {
        return code == KeyEvent.KEYCODE_DPAD_CENTER || code == KeyEvent.KEYCODE_ENTER
                || code == KeyEvent.KEYCODE_NUMPAD_ENTER || code == KeyEvent.KEYCODE_BUTTON_A;
    }

    private void showOffline() {
        pageFailed = true;
        offlineView.setVisibility(View.VISIBLE);
    }

    private View buildOfflineView() {
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setGravity(Gravity.CENTER);
        box.setBackgroundColor(getColor(R.color.board));
        int pad = (int) (48 * getResources().getDisplayMetrics().density);
        box.setPadding(pad, pad, pad, pad);
        box.addView(line(R.string.offline_title, 32, Color.WHITE));
        box.addView(line(R.string.offline_body, 20, 0xFFC9B3CF));
        return box;
    }

    private TextView line(int text, int size, int color) {
        TextView view = new TextView(this);
        view.setText(text);
        view.setTextSize(size);
        view.setTextColor(color);
        view.setGravity(Gravity.CENTER);
        view.setPadding(0, 0, 0, 24);
        return view;
    }

    private final class GameClient extends WebViewClient {
        /** The TV only ever shows the game's own site. */
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            return HOME_HOST == null || !HOME_HOST.equalsIgnoreCase(request.getUrl().getHost());
        }

        @Override
        public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
            if (request.isForMainFrame()) showOffline();
        }

        @Override
        public void onReceivedHttpError(WebView view, WebResourceRequest request, WebResourceResponse response) {
            if (request.isForMainFrame()) showOffline();
        }

        /** Low-memory TVs can kill the page's process; start it again instead of crashing. */
        @Override
        public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            root.removeView(view);
            view.destroy();
            openGame();
            return true;
        }
    }
}
