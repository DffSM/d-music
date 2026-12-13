package com.dsm.dmusic

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.os.Build
import android.os.IBinder
import android.os.PowerManager
import android.support.v4.media.MediaMetadataCompat
import android.support.v4.media.session.MediaSessionCompat
import android.support.v4.media.session.PlaybackStateCompat
import androidx.core.app.NotificationCompat
import androidx.media.app.NotificationCompat.MediaStyle
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Executors

class DMusicPlaybackService : Service() {

    companion object {
        const val CHANNEL_ID = "dmusic_playback_channel"
        const val NOTIF_ID = 1001

        const val ACTION_UPDATE = "com.dsm.dmusic.ACTION_UPDATE"
        const val ACTION_PREV = "com.dsm.dmusic.ACTION_PREV"
        const val ACTION_PLAY = "com.dsm.dmusic.ACTION_PLAY"
        const val ACTION_PAUSE = "com.dsm.dmusic.ACTION_PAUSE"
        const val ACTION_TOGGLE = "com.dsm.dmusic.ACTION_TOGGLE"
        const val ACTION_NEXT = "com.dsm.dmusic.ACTION_NEXT"

        const val EXTRA_TITLE = "title"
        const val EXTRA_ARTIST = "artist"
        const val EXTRA_PLAYING = "playing"
        const val EXTRA_ARTWORK = "artwork"
    }

    private lateinit var mediaSession: MediaSessionCompat
    private var wakeLock: PowerManager.WakeLock? = null
    private val imageExecutor = Executors.newSingleThreadExecutor()

    private var currentTitle = "D-Music"
    private var currentArtist = "YouTube Music"
    private var isPlaying = false
    private var currentArtworkUrl = ""
    private var cachedArtworkUrl = ""
    private var cachedBitmap: Bitmap? = null

    override fun onCreate() {
        super.onCreate()
        createNotificationChannel()

        val pm = getSystemService(Context.POWER_SERVICE) as PowerManager
        wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "DMusic::PlaybackWakeLock").apply {
            setReferenceCounted(false)
        }

        mediaSession = MediaSessionCompat(this, "DMusicMediaSession").apply {
            setCallback(object : MediaSessionCompat.Callback() {
                override fun onPlay() {
                    MainActivity.dispatchMediaCommand("play")
                }

                override fun onPause() {
                    MainActivity.dispatchMediaCommand("pause")
                }

                override fun onStop() {
                    MainActivity.dispatchMediaCommand("pause")
                }

                override fun onSkipToNext() {
                    MainActivity.dispatchMediaCommand("next")
                }

                override fun onSkipToPrevious() {
                    MainActivity.dispatchMediaCommand("prev")
                }
            })
            isActive = true
        }
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_PREV -> MainActivity.dispatchMediaCommand("prev")
            ACTION_PLAY -> MainActivity.dispatchMediaCommand("play")
            ACTION_PAUSE -> MainActivity.dispatchMediaCommand("pause")
            ACTION_TOGGLE -> MainActivity.dispatchMediaCommand("toggle")
            ACTION_NEXT -> MainActivity.dispatchMediaCommand("next")
            ACTION_UPDATE -> {
                currentTitle = intent.getStringExtra(EXTRA_TITLE)?.takeIf { it.isNotBlank() } ?: "D-Music"
                currentArtist = intent.getStringExtra(EXTRA_ARTIST)?.takeIf { it.isNotBlank() } ?: "YouTube Music"
                isPlaying = intent.getBooleanExtra(EXTRA_PLAYING, false)
                MainActivity.isPlaybackActive = isPlaying
                updateWakeLock(isPlaying)

                val newArtwork = intent.getStringExtra(EXTRA_ARTWORK) ?: ""
                if (newArtwork.isNotBlank() && newArtwork != currentArtworkUrl) {
                    currentArtworkUrl = newArtwork
                    fetchArtworkAsync(newArtwork)
                }
                updateMediaSessionAndNotification()
            }
            else -> updateMediaSessionAndNotification()
        }
        return START_STICKY
    }

    private fun updateWakeLock(active: Boolean) {
        try {
            val wl = wakeLock ?: return
            if (active && !wl.isHeld) {
                wl.acquire(6 * 60 * 60 * 1000L)
            } else if (!active && wl.isHeld) {
                wl.release()
            }
        } catch (_: Exception) {
        }
    }

    private fun fetchArtworkAsync(urlStr: String) {
        imageExecutor.execute {
            try {
                val url = URL(urlStr)
                val conn = (url.openConnection() as HttpURLConnection).apply {
                    connectTimeout = 5000
                    readTimeout = 5000
                    doInput = true
                    connect()
                }
                conn.inputStream.use { stream ->
                    val bmp = BitmapFactory.decodeStream(stream)
                    if (bmp != null && urlStr == currentArtworkUrl) {
                        cachedArtworkUrl = urlStr
                        cachedBitmap = bmp
                        updateMediaSessionAndNotification()
                    }
                }
            } catch (_: Exception) {
            }
        }
    }

    private fun updateMediaSessionAndNotification() {
        val art = if (currentArtworkUrl == cachedArtworkUrl) cachedBitmap else null

        val metadataBuilder = MediaMetadataCompat.Builder()
            .putString(MediaMetadataCompat.METADATA_KEY_TITLE, currentTitle)
            .putString(MediaMetadataCompat.METADATA_KEY_ARTIST, currentArtist)
        if (art != null) {
            metadataBuilder.putBitmap(MediaMetadataCompat.METADATA_KEY_ALBUM_ART, art)
        }
        mediaSession.setMetadata(metadataBuilder.build())

        val state = if (isPlaying) {
            PlaybackStateCompat.STATE_PLAYING
        } else {
            PlaybackStateCompat.STATE_PAUSED
        }
        val playbackState = PlaybackStateCompat.Builder()
            .setActions(
                PlaybackStateCompat.ACTION_PLAY or
                    PlaybackStateCompat.ACTION_PAUSE or
                    PlaybackStateCompat.ACTION_PLAY_PAUSE or
                    PlaybackStateCompat.ACTION_STOP or
                    PlaybackStateCompat.ACTION_SKIP_TO_PREVIOUS or
                    PlaybackStateCompat.ACTION_SKIP_TO_NEXT
            )
            .setState(state, PlaybackStateCompat.PLAYBACK_POSITION_UNKNOWN, if (isPlaying) 1.0f else 0f)
            .build()
        mediaSession.setPlaybackState(playbackState)

        val notification = buildNotification(art)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(NOTIF_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK)
        } else {
            startForeground(NOTIF_ID, notification)
        }
    }

    private fun buildNotification(albumArt: Bitmap?): Notification {
        val openAppIntent = Intent(this, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        val contentPendingIntent = PendingIntent.getActivity(
            this,
            0,
            openAppIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val prevPendingIntent = serviceActionIntent(ACTION_PREV, 1)
        val toggleAction = if (isPlaying) ACTION_PAUSE else ACTION_PLAY
        val togglePendingIntent = serviceActionIntent(toggleAction, 2)
        val nextPendingIntent = serviceActionIntent(ACTION_NEXT, 3)

        val toggleIcon = if (isPlaying) {
            android.R.drawable.ic_media_pause
        } else {
            android.R.drawable.ic_media_play
        }
        val toggleLabel = if (isPlaying) "Pause" else "Play"

        val builder = NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle(currentTitle)
            .setContentText(currentArtist)
            .setContentIntent(contentPendingIntent)
            .setOnlyAlertOnce(true)
            .setOngoing(isPlaying)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .addAction(android.R.drawable.ic_media_previous, "Previous", prevPendingIntent)
            .addAction(toggleIcon, toggleLabel, togglePendingIntent)
            .addAction(android.R.drawable.ic_media_next, "Next", nextPendingIntent)
            .setStyle(
                MediaStyle()
                    .setMediaSession(mediaSession.sessionToken)
                    .setShowActionsInCompactView(0, 1, 2)
            )

        if (albumArt != null) {
            builder.setLargeIcon(albumArt)
        }

        return builder.build()
    }

    private fun serviceActionIntent(action: String, requestCode: Int): PendingIntent {
        val intent = Intent(this, DMusicPlaybackService::class.java).apply {
            this.action = action
        }
        return PendingIntent.getService(
            this,
            requestCode,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "D-Music Playback",
                NotificationManager.IMPORTANCE_LOW
            ).apply {
                description = "Kontrol pemutaran musik D-Music"
                setShowBadge(false)
            }
            val manager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            manager.createNotificationChannel(channel)
        }
    }

    override fun onDestroy() {
        updateWakeLock(false)
        mediaSession.release()
        imageExecutor.shutdownNow()
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null
}