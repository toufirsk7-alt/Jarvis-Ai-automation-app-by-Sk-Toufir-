package com.toufirsk.jarvis

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/**
 * Restarts Jarvis background capabilities automatically after device reboot.
 */
class BootAutostartReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent?) {
        if (intent?.action == Intent.ACTION_BOOT_COMPLETED) {
            val launch = Intent(context, MainActivity::class.java).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            context.startActivity(launch)
        }
    }
}
