package com.marc.anonga;

import android.os.Bundle;
import android.webkit.WebView;

import androidx.core.content.ContextCompat;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(StorageAccessPlugin.class);
        super.onCreate(savedInstanceState);

        // Keep the WebView's own backdrop on the day/night paper colour used by
        // the native launch splash and the web launch curtain, so no white frame
        // shows between the two while the page is still loading.
        if (getBridge() != null) {
            WebView webView = getBridge().getWebView();
            if (webView != null) {
                webView.setBackgroundColor(ContextCompat.getColor(this, R.color.splash_background));
            }
        }
    }
}
