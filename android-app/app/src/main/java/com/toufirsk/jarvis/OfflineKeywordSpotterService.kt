package com.toufirsk.jarvis

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Intent
import android.os.Build
import android.os.IBinder

/**
 * Foreground Microphone Service running lightweight offline keyword spotting
 * ("Hey Jarvis", "Hey Arvis", or custom "Hey Guy") independently of cloud LLMs.
 * Automatically notifies FloatingRainbowBubbleService when awake for 8 seconds.
 */
class OfflineKeywordSpotterService : Service() {

    companion object {
        const val CHANNEL_ID = "jarvis_offline_wake_channel"
        const val NOTIFICATION_ID = 1001
    }

    private lateinit var wakeWordEngine: WakeWordEngine
    private lateinit var actionRouter: OfflineActionRouter

    override fun onCreate() {
        super.onCreate()
        createNotificationChannel()
        actionRouter = OfflineActionRouter(this)
        wakeWordEngine = WakeWordEngine(
            onStateChanged = { phase, _ ->
                val bubbleIntent = Intent(this, FloatingRainbowBubbleService::class.java).apply {
                    putExtra("active", phase == WakeWordEngine.Phase.ACTIVE)
                }
                startService(bubbleIntent)
            },
            onCommandCaptured = { command ->
                val handled = actionRouter.handleCommand(command)
                if (!handled) {
                    // Fallback to native app bridge without blocking offline pipeline
                    AiAppBridgePlugin.sendToNativeAiApp(
                        this,
                        AiAppBridgePlugin.TargetApp.GEMINI,
                        command
                    )
                }
            }
        )
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val notification = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            Notification.Builder(this, CHANNEL_ID)
                .setContentTitle("Jarvis Offline Wake Listener")
                .setContentText("Listening locally for '${wakeWordEngine.customWakeWord}' (8s auto-standby)")
                .setSmallIcon(android.R.drawable.ic_btn_speak_now)
                .build()
        } else {
            @Suppress("DEPRECATION")
            Notification.Builder(this)
                .setContentTitle("Jarvis Offline Wake Listener")
                .setSmallIcon(android.R.drawable.ic_btn_speak_now)
                .build()
        }
        startForeground(NOTIFICATION_ID, notification)
        return START_STICKY
    }

    override fun onBind(intent: Intent?): IBinder? = null

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "Jarvis Offline Wake Listener",
                NotificationManager.IMPORTANCE_LOW
            )
            getSystemService(NotificationManager::class.java)?.createNotificationChannel(channel)
        }
    }
}
