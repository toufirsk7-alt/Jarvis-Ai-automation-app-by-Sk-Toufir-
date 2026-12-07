package com.toufirsk.jarvis

import android.content.Context
import android.content.Intent

/**
 * AI App Bridge Plugin Mode (No API Key Required).
 * Connects Jarvis directly to the user's installed Google Gemini, ChatGPT, or Claude app
 * on the device using Android Intents + Accessibility screen relay, or routes to Ollama Cloud v1.
 */
object AiAppBridgePlugin {

    enum class TargetApp(val packageName: String, val displayName: String) {
        GEMINI("com.google.android.apps.bard", "Google Gemini"),
        CHATGPT("com.openai.chatgpt", "ChatGPT"),
        CLAUDE("com.anthropic.claude", "Claude")
    }

    fun sendToNativeAiApp(context: Context, target: TargetApp, prompt: String): Boolean {
        val shareIntent = Intent(Intent.ACTION_SEND).apply {
            type = "text/plain"
            setPackage(target.packageName)
            putExtra(Intent.EXTRA_TEXT, prompt)
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }

        return try {
            context.startActivity(shareIntent)
            true
        } catch (_: Exception) {
            false
        }
    }
}
