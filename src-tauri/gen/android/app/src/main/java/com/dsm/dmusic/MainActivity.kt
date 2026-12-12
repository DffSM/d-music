package com.dsm.dmusic

import android.Manifest
import android.annotation.SuppressLint
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.graphics.drawable.ColorDrawable
import android.os.Build
import android.os.Bundle
import android.view.View
import android.webkit.CookieManager
import android.webkit.JavascriptInterface
import android.webkit.WebSettings
import android.webkit.WebView
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat

class MainActivity : TauriActivity() {
    private var activeWebView: WebView? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        // Latar gelap permanen agar tidak muncul kilatan putih saat ganti lagu
        val darkBg = Color.parseColor("#030303")
        window.setBackgroundDrawable(ColorDrawable(darkBg))
        window.decorView.setBackgroundColor(darkBg)

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED
            ) {
                ActivityCompat.requestPermissions(
                    this,
                    arrayOf(Manifest.permission.POST_NOTIFICATIONS),
                    101
                )
            }
        }

        DMusicPlaybackService.onMediaAction = { action ->
            runOnUiThread {
                val js = when (action) {
                    "prev" -> "document.querySelector('.previous-button, #previous-button')?.click();"
                    "next" -> "document.querySelector('.next-button, #next-button')?.click();"
                    "play_pause" -> """
                        (function(){
                            const v = document.querySelector('video');
                            if (v) {
                                if (v.paused) { window.__dmusicUserPaused = false; v.play(); }
                                else { window.__dmusicUserPaused = true; v.pause(); }
                            }
                        })();
                    """.trimIndent()
                    else -> ""
                }
                if (js.isNotEmpty()) {
                    activeWebView?.evaluateJavascript(js, null)
                }
            }
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onWebViewCreate(webView: WebView) {
        super.onWebViewCreate(webView)
        activeWebView = webView

        val darkBg = Color.parseColor("#030303")
        webView.setBackgroundColor(darkBg)
        (webView.parent as? View)?.setBackgroundColor(darkBg)

        webView.addJavascriptInterface(DMusicBridge(), "DMusicAndroid")

        val cookieManager = CookieManager.getInstance()
        cookieManager.setAcceptCookie(true)
        cookieManager.setAcceptThirdPartyCookies(webView, true)

        try {
            val featureClass = Class.forName("androidx.webkit.WebViewFeature")
            val isSupported = featureClass.getMethod("isFeatureSupported", String::class.java)
            if (isSupported.invoke(null, "REQUESTED_WITH_HEADER_ALLOW_LIST") as Boolean) {
                val compatClass = Class.forName("androidx.webkit.WebSettingsCompat")
                val setAllowList = compatClass.getMethod(
                    "setRequestedWithHeaderOriginAllowList",
                    WebSettings::class.java,
                    Set::class.java
                )
                setAllowList.invoke(null, webView.settings, emptySet<String>())
            }
        } catch (_: Exception) {}

        webView.settings.apply {
            userAgentString = "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0"
            mediaPlaybackRequiresUserGesture = false
            domStorageEnabled = true
            javaScriptEnabled = true
        }
    }

    override fun onPause() {
        super.onPause()
        if (DMusicPlaybackService.isPlaying) {
            activeWebView?.onResume()
            activeWebView?.resumeTimers()
        }
    }

    inner class DMusicBridge {
        @JavascriptInterface
        fun updatePlayback(title: String, artist: String, isPlaying: Boolean) {
            val serviceIntent = Intent(this@MainActivity, DMusicPlaybackService::class.java).apply {
                action = DMusicPlaybackService.ACTION_UPDATE
                putExtra("title", title)
                putExtra("artist", artist)
                putExtra("isPlaying", isPlaying)
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                startForegroundService(serviceIntent)
            } else {
                startService(serviceIntent)
            }
        }
    }
}