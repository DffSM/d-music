package com.dsm.dmusic

import android.annotation.SuppressLint
import android.webkit.WebView

class MainActivity : TauriActivity() {
    @SuppressLint("SetJavaScriptEnabled")
    override fun onWebViewCreate(webView: WebView) {
        super.onWebViewCreate(webView)
        webView.addJavascriptInterface(Any(), "DMusicAndroid")
        webView.settings.apply {
            userAgentString = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
            mediaPlaybackRequiresUserGesture = false
            domStorageEnabled = true
            javaScriptEnabled = true
        }
    }
}