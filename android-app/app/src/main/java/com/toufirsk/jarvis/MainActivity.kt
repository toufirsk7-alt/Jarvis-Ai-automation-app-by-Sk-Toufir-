package com.toufirsk.jarvis

import android.Manifest
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import androidx.core.app.ActivityCompat

/**
 * Main launcher screen for Toufir Sk's Jarvis AI Assistant APK.
 * Provides offline wake-word testing ("Hey Arvis"), one-tap system permission setup,
 * and direct AI App Bridge launching.
 */
class MainActivity : AppCompatActivity() {

    private lateinit var router: OfflineActionRouter
    private lateinit var statusView: TextView
    private lateinit var wakeEngine: WakeWordEngine

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        router = OfflineActionRouter(this)

        val scroll = ScrollView(this)
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(48, 64, 48, 64)
        }
        scroll.addView(root)

        val title = TextView(this).apply {
            text = "Jarvis AI Assistant · Toufir Sk"
            textSize = 20f
        }
        statusView = TextView(this).apply {
            text = "State: Standby (Say 'Hey Arvis' — 8s auto-standby)"
            setPadding(0, 16, 0, 24)
        }
        val input = EditText(this).apply {
            hint = "Enter command (e.g. Hey Arvis, volume up)"
        }

        wakeEngine = WakeWordEngine(
            onStateChanged = { phase, remaining ->
                runOnUiThread {
                    statusView.text = if (phase == WakeWordEngine.Phase.ACTIVE) {
                        "State: Active Listening (${remaining / 1000}s window)"
                    } else {
                        "State: Standby (No-Action Mode)"
                    }
                }
            },
            onCommandCaptured = { cmd ->
                val handled = router.handleCommand(cmd)
                if (!handled) {
                    AiAppBridgePlugin.sendToNativeAiApp(
                        this,
                        AiAppBridgePlugin.TargetApp.GEMINI,
                        cmd
                    )
                }
            }
        )

        val runBtn = Button(this).apply {
            text = "Run Voice / Offline Command"
            setOnClickListener {
                wakeEngine.onTranscriptReceived(input.text.toString())
            }
        }

        val accessBtn = Button(this).apply {
            text = "1. Grant Accessibility (YouTube Ad Skip & Screen Control)"
            setOnClickListener {
                startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS))
            }
        }

        val notifBtn = Button(this).apply {
            text = "2. Grant Notification Reader Access"
            setOnClickListener {
                startActivity(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS))
            }
        }

        val overlayBtn = Button(this).apply {
            text = "3. Grant Display Over Other Apps"
            setOnClickListener {
                startActivity(
                    Intent(
                        Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                        Uri.parse("package:$packageName")
                    )
                )
            }
        }

        val permsBtn = Button(this).apply {
            text = "4. Grant Mic, Camera & Call Permissions"
            setOnClickListener {
                val perms = mutableListOf(
                    Manifest.permission.RECORD_AUDIO,
                    Manifest.permission.CAMERA,
                    Manifest.permission.CALL_PHONE
                )
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                    perms.add(Manifest.permission.POST_NOTIFICATIONS)
                }
                ActivityCompat.requestPermissions(this@MainActivity, perms.toTypedArray(), 101)
            }
        }

        val writeSettingsBtn = Button(this).apply {
            text = "5. Grant Modify System Settings (WRITE_SETTINGS)"
            setOnClickListener {
                startActivity(
                    Intent(
                        Settings.ACTION_MANAGE_WRITE_SETTINGS,
                        Uri.parse("package:$packageName")
                    )
                )
            }
        }

        val deviceAdminBtn = Button(this).apply {
            text = "6. Activate Device Admin (Lock & Deep Integration)"
            setOnClickListener {
                startActivity(JarvisDeviceAdminReceiver.createActivationIntent(this@MainActivity))
            }
        }

        val testBridgeBtn = Button(this).apply {
            text = "Test Stable ChatGPT / Gemini App Bridge"
            setOnClickListener {
                val ok = AiAppBridgePlugin.sendToNativeAiApp(
                    this@MainActivity,
                    AiAppBridgePlugin.TargetApp.CHATGPT,
                    input.text.toString().ifBlank { "Hello from Jarvis Android Bridge" },
                    enableFailover = true
                )
                statusView.text = if (ok) "Bridge handoff succeeded" else "Bridge fallback launched"
            }
        }

        root.addView(title)
        root.addView(statusView)
        root.addView(input)
        root.addView(runBtn)
        root.addView(accessBtn)
        root.addView(notifBtn)
        root.addView(overlayBtn)
        root.addView(permsBtn)
        root.addView(writeSettingsBtn)
        root.addView(deviceAdminBtn)
        root.addView(testBridgeBtn)

        setContentView(scroll)
    }
}
