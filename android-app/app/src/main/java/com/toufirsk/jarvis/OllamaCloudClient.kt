package com.toufirsk.jarvis

import org.json.JSONArray
import org.json.JSONObject
import java.io.OutputStreamWriter
import java.net.HttpURLConnection
import java.net.URL

/**
 * Unified Ollama Cloud v1 Client (OpenAI-compatible /v1/chat/completions)
 * for Sk Toufir's Jarvis Android APK. Can run as a single unified engine
 * alongside Gemini and Custom OpenAI-compatible servers.
 */
object OllamaCloudClient {

    fun sendChatCompletion(
        baseUrl: String,
        model: String,
        systemPrompt: String,
        userPrompt: String
    ): String {
        val cleanUrl = baseUrl.trimEnd('/') + "/chat/completions"
        val conn = (URL(cleanUrl).openConnection() as HttpURLConnection).apply {
            requestMethod = "POST"
            connectTimeout = 10_000
            readTimeout = 20_000
            doOutput = true
            setRequestProperty("Content-Type", "application/json")
        }

        val payload = JSONObject().apply {
            put("model", model)
            put(
                "messages",
                JSONArray()
                    .put(JSONObject().put("role", "system").put("content", systemPrompt))
                    .put(JSONObject().put("role", "user").put("content", userPrompt))
            )
        }

        OutputStreamWriter(conn.outputStream).use { it.write(payload.toString()) }
        val responseText = conn.inputStream.bufferedReader().readText()
        val parsed = JSONObject(responseText)
        return parsed.getJSONArray("choices")
            .getJSONObject(0)
            .getJSONObject("message")
            .getString("content")
    }
}
