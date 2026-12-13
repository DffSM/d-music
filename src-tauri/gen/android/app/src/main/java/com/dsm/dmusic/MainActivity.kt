package com.dsm.dmusic

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.media.audiofx.Visualizer
import android.os.Build
import android.os.Bundle
import android.view.View
import android.view.ViewGroup
import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.activity.OnBackPressedCallback
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import java.lang.ref.WeakReference
import java.util.Locale
import kotlin.math.hypot
import kotlin.math.log10

class MainActivity : TauriActivity() {

    private var audioVisualizer: Visualizer? = null

    companion object {
        private const val REQ_PERMISSIONS = 1001
        private var webViewRef: WeakReference<WebView>? = null

        @Volatile
        var isFullScreenLyricsOpen: Boolean = false

        @Volatile
        var isPlaybackActive: Boolean = false

        fun dispatchMediaCommand(command: String) {
            val wv = webViewRef?.get() ?: return
            wv.post {
                wv.evaluateJavascript(
                    "window.__dmusicMediaAction && window.__dmusicMediaAction('$command');",
                    null
                )
            }
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        requestRequiredPermissions()

        onBackPressedDispatcher.addCallback(
            this,
            object : OnBackPressedCallback(true) {
                override fun handleOnBackPressed() {
                    val wv = webViewRef?.get() ?: findWebView(window.decorView)
                    if (isFullScreenLyricsOpen && wv != null) {
                        isFullScreenLyricsOpen = false
                        wv.evaluateJavascript(
                            "window.__dmusicCloseLyrics && window.__dmusicCloseLyrics();",
                            null
                        )
                    } else if (wv != null && wv.canGoBack()) {
                        wv.goBack()
                    } else {
                        moveTaskToBack(true)
                    }
                }
            }
        )
    }

    override fun onWebViewCreate(webView: WebView) {
        super.onWebViewCreate(webView)
        webViewRef = WeakReference(webView)
        webView.addJavascriptInterface(DMusicAndroidBridge(), "DMusicAndroid")
        initDMusicVisualizer()
    }

    override fun onResume() {
        super.onResume()
        initDMusicVisualizer()
        val wv = webViewRef?.get() ?: findWebView(window.decorView) ?: return
        wv.post {
            wv.evaluateJavascript("window.__dmusicInBackground = false;", null)
        }
    }

    override fun onPause() {
        super.onPause()
        handleBackgroundTransition()
    }

    override fun onStop() {
        super.onStop()
        handleBackgroundTransition()
    }

    override fun onDestroy() {
        try {
            audioVisualizer?.enabled = false
            audioVisualizer?.release()
        } catch (_: Exception) {
        }
        audioVisualizer = null
        super.onDestroy()
    }

    override fun onRequestPermissionsResult(
        requestCode: Int,
        permissions: Array<out String>,
        grantResults: IntArray
    ) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode == REQ_PERMISSIONS) {
            initDMusicVisualizer()
        }
    }

    private fun requestRequiredPermissions() {
        val missing = mutableListOf<String>()

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
            != PackageManager.PERMISSION_GRANTED
        ) {
            missing.add(Manifest.permission.POST_NOTIFICATIONS)
        }

        if (ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO)
            != PackageManager.PERMISSION_GRANTED
        ) {
            missing.add(Manifest.permission.RECORD_AUDIO)
        }

        if (missing.isNotEmpty()) {
            ActivityCompat.requestPermissions(this, missing.toTypedArray(), REQ_PERMISSIONS)
        }
    }

    private fun initDMusicVisualizer() {
        if (audioVisualizer != null) return
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO)
            != PackageManager.PERMISSION_GRANTED
        ) {
            return
        }
        if (webViewRef?.get() == null) {
            findWebView(window.decorView) ?: return
        }

        try {
            audioVisualizer = Visualizer(0).apply {
                captureSize = Visualizer.getCaptureSizeRange()[0]
                setDataCaptureListener(
                    object : Visualizer.OnDataCaptureListener {
                        override fun onWaveFormDataCapture(
                            visualizer: Visualizer?,
                            waveform: ByteArray?,
                            samplingRate: Int
                        ) {}

                        override fun onFftDataCapture(
                            visualizer: Visualizer?,
                            fft: ByteArray?,
                            samplingRate: Int
                        ) {
                            if (fft == null || fft.size < 32) return
                            val binRanges = arrayOf(1..2, 3..5, 6..10, 11..18, 19..30)
                            val bands = FloatArray(5) { idx ->
                                var sum = 0.0
                                var count = 0
                                for (k in binRanges[idx]) {
                                    if (k * 2 + 1 < fft.size) {
                                        val rfk = fft[k * 2].toDouble()
                                        val ifk = fft[k * 2 + 1].toDouble()
                                        sum += hypot(rfk, ifk)
                                        count++
                                    }
                                }
                                val avg = if (count > 0) sum / count else 0.0
                                val norm = if (avg > 1.0) (log10(avg) / 2.05).toFloat() else 0f
                                norm.coerceIn(0.15f, 1.0f)
                            }
                            val payload = bands.joinToString(",") {
                                String.format(Locale.US, "%.2f", it)
                            }
                            val wv = webViewRef?.get() ?: return
                            wv.post {
                                wv.evaluateJavascript(
                                    "window.__dmusicOnAudioSpectrum&&window.__dmusicOnAudioSpectrum([$payload])",
                                    null
                                )
                            }
                        }
                    },
                    Visualizer.getMaxCaptureRate() / 2,
                    false,
                    true
                )
                enabled = true
            }
        } catch (_: Exception) {
            audioVisualizer = null
        }
    }

    private fun handleBackgroundTransition() {
        val wv = webViewRef?.get() ?: findWebView(window.decorView) ?: return
        wv.post {
            try {
                wv.evaluateJavascript("window.__dmusicInBackground = true;", null)
                if (isPlaybackActive) {
                    wv.onResume()
                    wv.resumeTimers()
                }
            } catch (_: Exception) {
            }
        }
    }

    private fun findWebView(root: View?): WebView? {
        if (root is WebView) {
            webViewRef = WeakReference(root)
            return root
        }
        if (root is ViewGroup) {
            for (i in 0 until root.childCount) {
                val found = findWebView(root.getChildAt(i))
                if (found != null) return found
            }
        }
        return null
    }

    inner class DMusicAndroidBridge {
        @JavascriptInterface
        fun updatePlayback(title: String, artist: String, playing: Boolean) {
            updatePlaybackWithArt(title, artist, playing, "")
        }

        @JavascriptInterface
        fun updatePlaybackWithArt(title: String, artist: String, playing: Boolean, artwork: String) {
            isPlaybackActive = playing
            val intent = Intent(this@MainActivity, DMusicPlaybackService::class.java).apply {
                action = DMusicPlaybackService.ACTION_UPDATE
                putExtra(DMusicPlaybackService.EXTRA_TITLE, title)
                putExtra(DMusicPlaybackService.EXTRA_ARTIST, artist)
                putExtra(DMusicPlaybackService.EXTRA_PLAYING, playing)
                putExtra(DMusicPlaybackService.EXTRA_ARTWORK, artwork)
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                startForegroundService(intent)
            } else {
                startService(intent)
            }
        }

        @JavascriptInterface
        fun setLyricsOverlayOpen(open: Boolean) {
            isFullScreenLyricsOpen = open
        }
    }
}