package com.toufirsk.jarvis

import android.app.Service
import android.content.Intent
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.IBinder
import android.view.Gravity
import android.view.View
import android.view.WindowManager

/**
 * Displays a compact Floating Rainbow Bubble overlay over the user's current Android screen
 * when SYSTEM_ALERT_WINDOW is granted. Created by Sk Toufir.
 */
class FloatingRainbowBubbleService : Service() {

    private var windowManager: WindowManager? = null
    private var bubbleView: View? = null

    override fun onCreate() {
        super.onCreate()
        windowManager = getSystemService(WINDOW_SERVICE) as WindowManager

        val rainbowDrawable = GradientDrawable(
            GradientDrawable.Orientation.TR_BL,
            intArrayOf(
                Color.parseColor("#FF3B30"),
                Color.parseColor("#FF9500"),
                Color.parseColor("#FFCC00"),
                Color.parseColor("#34C759"),
                Color.parseColor("#007AFF"),
                Color.parseColor("#AF52DE")
            )
        ).apply {
            shape = GradientDrawable.OVAL
            setStroke(6, Color.WHITE)
        }

        bubbleView = View(this).apply {
            background = rainbowDrawable
            alpha = 0.94f
        }

        val overlayType = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
        } else {
            @Suppress("DEPRECATION")
            WindowManager.LayoutParams.TYPE_PHONE
        }

        val params = WindowManager.LayoutParams(
            132,
            132,
            overlayType,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.TOP or Gravity.END
            x = 32
            y = 260
        }

        windowManager?.addView(bubbleView, params)
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val isActive = intent?.getBooleanExtra("active", false) ?: false
        bubbleView?.scaleX = if (isActive) 1.15f else 0.92f
        bubbleView?.scaleY = if (isActive) 1.15f else 0.92f
        return START_STICKY
    }

    override fun onDestroy() {
        bubbleView?.let { windowManager?.removeView(it) }
        bubbleView = null
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null
}
