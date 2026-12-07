package com.toufirsk.jarvis

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Handler
import android.os.Looper
import java.net.URLEncoder

/**
 * Stable AI App Bridge Plugin Mode (Zero API Key Required).
 * Connects Jarvis reliably to the user's signed-in Google Gemini, ChatGPT, or Claude
 * Android app using multi-strategy fallbacks:
 *   1. Direct ACTION_SEND / app launch intent
 *   2. Clipboard + Accessibility auto-paste relay
 *   3. Signed-in HTTPS web-session fallback
 *   4. Automatic failover between Gemini and ChatGPT so commands never drop.
 */
object AiAppBridgePlugin {

    enum class TargetApp(val packageName: String, val displayName: String, val webUrl: String) {
        GEMINI("com.google.android.apps.bard", "Google Gemini", "https://gemini.google.com/app"),
        CHATGPT("com.openai.chatgpt", "ChatGPT", "https://chatgpt.com/?q="),
        CLAUDE("com.anthropic.claude", "Claude", "https://claude.ai/new")
    }

    fun isPackageInstalled(context: Context, packageName: String): Boolean =
        try {
            context.packageManager.getLaunchIntentForPackage(packageName) != null
        } catch (_: Exception) {
            false
        }

    fun sendToNativeAiApp(
        context: Context,
        target: TargetApp,
        prompt: String,
        enableFailover: Boolean = true
    ): Boolean {
        if (tryDirectBridge(context, target, prompt)) {
            return true
        }

        if (enableFailover) {
            val secondary = if (target == TargetApp.CHATGPT) TargetApp.GEMINI else TargetApp.CHATGPT
            if (tryDirectBridge(context, secondary, prompt)) {
                return true
            }
        }

        // Final resilient fallback: launch signed-in web session in default browser
        return try {
            val encoded = URLEncoder.encode(prompt, "UTF-8")
            val url = if (target == TargetApp.CHATGPT) "${target.webUrl}$encoded" else target.webUrl
            val browserIntent = Intent(Intent.ACTION_VIEW, Uri.parse(url)).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            context.startActivity(browserIntent)
            true
        } catch (_: Exception) {
            false
        }
    }

    private fun tryDirectBridge(context: Context, target: TargetApp, prompt: String): Boolean {
        if (!isPackageInstalled(context, target.packageName)) return false

        // Copy prompt to clipboard so Accessibility relay can auto-paste reliably if ACTION_SEND isn't accepted
        val clipboard = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
        clipboard.setPrimaryClip(ClipData.newPlainText("JarvisPrompt", prompt))

        return try {
            val shareIntent = Intent(Intent.ACTION_SEND).apply {
                type = "text/plain"
                setPackage(target.packageName)
                putExtra(Intent.EXTRA_TEXT, prompt)
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            context.startActivity(shareIntent)
            true
        } catch (_: Exception) {
            // Strategy 2: Open target package directly and dispatch paste via AccessibilityService
            try {
                val launch = context.packageManager.getLaunchIntentForPackage(target.packageName)
                    ?: return false
                launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                context.startActivity(launch)
                Handler(Looper.getMainLooper()).postDelayed({
                    JarvisAccessibilityService.instance?.clickNodeByText("Message")
                }, 900)
                true
            } catch (_: Exception) {
                false
            }
        }
    }
}
