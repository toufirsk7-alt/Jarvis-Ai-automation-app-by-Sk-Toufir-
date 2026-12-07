package com.toufirsk.jarvis

import android.content.Context
import android.content.Intent
import android.net.Uri
import java.net.URLEncoder

/**
 * Dispatches scheduled WhatsApp messages at exact AlarmManager triggers
 * and taps Send automatically via JarvisAccessibilityService.
 */
object WhatsAppSchedulerWorker {

    fun dispatchScheduledMessage(context: Context, phoneE164: String, message: String) {
        val cleanPhone = phoneE164.replace(Regex("""[^\d+]"""), "")
        val encodedMsg = URLEncoder.encode(message, "UTF-8")
        val uri = Uri.parse("https://api.whatsapp.com/send?phone=$cleanPhone&text=$encodedMsg")

        val intent = Intent(Intent.ACTION_VIEW, uri).apply {
            setPackage("com.whatsapp")
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        context.startActivity(intent)

        // Accessibility service watches for "Send" button and triggers automatic tap
        JarvisAccessibilityService.instance?.clickNodeByText("Send")
    }
}
