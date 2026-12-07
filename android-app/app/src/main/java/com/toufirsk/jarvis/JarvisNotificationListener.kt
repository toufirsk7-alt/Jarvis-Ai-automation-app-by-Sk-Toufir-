package com.toufirsk.jarvis

import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import java.util.concurrent.CopyOnWriteArrayList

/**
 * Reads WhatsApp, Phone, and System notifications with Notification Access permission
 * so Toufir Sk can listen to alerts hands-free even while offline.
 */
class JarvisNotificationListener : NotificationListenerService() {

    data class CapturedNotification(
        val packageName: String,
        val title: String,
        val text: String,
        val timestampMs: Long
    )

    companion object {
        val recentNotifications = CopyOnWriteArrayList<CapturedNotification>()
    }

    override fun onNotificationPosted(sbn: StatusBarNotification?) {
        val extras = sbn?.notification?.extras ?: return
        val pkg = sbn.packageName ?: return
        val title = extras.getCharSequence("android.title")?.toString().orEmpty()
        val text = extras.getCharSequence("android.text")?.toString().orEmpty()
        if (title.isBlank() && text.isBlank()) return

        recentNotifications.add(
            0,
            CapturedNotification(pkg, title, text, System.currentTimeMillis())
        )
        if (recentNotifications.size > 50) {
            recentNotifications.removeAt(recentNotifications.lastIndex)
        }
    }
}
