import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { TopBar, AppTab } from './components/TopBar';
import { AssistantView } from './components/AssistantView';
import { CameraVisionView } from './components/CameraVisionView';
import { AutomationsView } from './components/AutomationsView';
import { MessagesAlertsView } from './components/MessagesAlertsView';
import { PluginsApkView } from './components/PluginsApkView';
import { FloatingRainbowBubble } from './components/FloatingRainbowBubble';
import {
  ActionLogEntry,
  AiBridgeConnectionState,
  AiRoutingMode,
  AlarmReminderItem,
  AppNotificationItem,
  AutomationRule,
  CloudEngineChoice,
  DeviceState,
  PluginItem,
  RecordedMacro,
  ScheduledWhatsAppMessage,
  SystemPermissionItem,
  UserProfileConfig,
  VaultEntry,
  WakeSessionState,
  WhatsAppAutoReplyRule,
} from './core/types';
import {
  INITIAL_ACTION_LOGS,
  INITIAL_ALARMS,
  INITIAL_AUTOMATION_RULES,
  INITIAL_BRIDGE_STATE,
  INITIAL_DEVICE_STATE,
  INITIAL_NOTIFICATIONS,
  INITIAL_PERMISSIONS,
  INITIAL_PLUGINS,
  INITIAL_RECORDED_MACROS,
  INITIAL_SCHEDULED_WHATSAPP,
  INITIAL_USER_PROFILE,
  INITIAL_VAULT_ENTRIES,
  INITIAL_WHATSAPP_AUTO_REPLIES,
} from './core/seedData';
import {
  activateWakeSession,
  advanceWakeCountdown,
  createInitialWakeState,
  matchWakeWord,
} from './core/wakeWord';
import { executeOfflineCommand } from './core/offlineCommandEngine';
import { buildScreenAccessibilityTree, evaluateScreenAutomations } from './core/automationEngine';
import { generateLocalWhatsAppReply } from './core/nonApiFeatures';
import { resolveStableBridgeRoute, runBridgeSelfTest } from './core/bridgeRouter';
import {
  GmailSummaryItem,
  fetchRecentGmailMessages,
  getCachedGoogleToken,
  initGoogleAuth,
  sendGmailMessage,
  signInWithGoogleWorkspace,
  signOutGoogleWorkspace,
} from './lib/googleAuth';

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function nowTimeStamp(): string {
  return new Date().toTimeString().slice(0, 8);
}

const PROFILE_STORAGE_KEY = 'jarvis_toufir_profile_v2';

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('assistant');
  const [device, setDevice] = useState<DeviceState>(INITIAL_DEVICE_STATE);
  const [profile, setProfile] = useState<UserProfileConfig>(() => {
    try {
      const saved = localStorage.getItem(PROFILE_STORAGE_KEY);
      if (saved) {
        return { ...INITIAL_USER_PROFILE, ...(JSON.parse(saved) as Partial<UserProfileConfig>) };
      }
    } catch {
      // Ignore storage errors
    }
    return INITIAL_USER_PROFILE;
  });

  const [wakeState, setWakeState] = useState<WakeSessionState>(createInitialWakeState);
  const [routingMode, setRoutingMode] = useState<AiRoutingMode>('offline');
  const [cloudEngine, setCloudEngine] = useState<CloudEngineChoice>('gemini');
  const [useUnifiedOllama, setUseUnifiedOllama] = useState(false);

  const [ollamaEndpoint, setOllamaEndpoint] = useState('https://ollama.example.com/v1');
  const [ollamaModel, setOllamaModel] = useState('llama3.3');
  const [customServerUrl, setCustomServerUrl] = useState('https://api.example.com/v1');
  const [customModel, setCustomModel] = useState('gpt-4o-mini');

  const [rules, setRules] = useState<AutomationRule[]>(INITIAL_AUTOMATION_RULES);
  const [scheduledWhatsApp, setScheduledWhatsApp] = useState<ScheduledWhatsAppMessage[]>(
    INITIAL_SCHEDULED_WHATSAPP
  );
  const [autoReplyRules, setAutoReplyRules] = useState<WhatsAppAutoReplyRule[]>(
    INITIAL_WHATSAPP_AUTO_REPLIES
  );
  const [notifications, setNotifications] = useState<AppNotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [alarms, setAlarms] = useState<AlarmReminderItem[]>(INITIAL_ALARMS);
  const [plugins, setPlugins] = useState<PluginItem[]>(INITIAL_PLUGINS);
  const [permissions, setPermissions] = useState<SystemPermissionItem[]>(INITIAL_PERMISSIONS);
  const [actionLogs, setActionLogs] = useState<ActionLogEntry[]>(INITIAL_ACTION_LOGS);
  const [vaultEntries, setVaultEntries] = useState<VaultEntry[]>(INITIAL_VAULT_ENTRIES);
  const [macros, setMacros] = useState<RecordedMacro[]>(INITIAL_RECORDED_MACROS);

  const [googleUserEmail, setGoogleUserEmail] = useState<string | null>(null);
  const [gmailMessages, setGmailMessages] = useState<GmailSummaryItem[]>([]);
  const [gmailLoading, setGmailLoading] = useState(false);
  const [gmailError, setGmailError] = useState('');

  const [bridgeState, setBridgeState] = useState<AiBridgeConnectionState>(INITIAL_BRIDGE_STATE);

  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [micContinuous, setMicContinuous] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [lastSpokenReply, setLastSpokenReply] = useState(
    'Standby ready for Toufir Sk. Say "Hey Guy" or "Hey Jarvis" to wake the Floating Rainbow Bubble.'
  );

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const screenNodes = useMemo(() => buildScreenAccessibilityTree(device), [device]);

  const updateProfile = useCallback((patch: Partial<UserProfileConfig>) => {
    setProfile((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore quota exceeded on large avatars
      }
      return next;
    });
  }, []);

  useEffect(() => {
    return initGoogleAuth(
      (user) => {
        setGoogleUserEmail(user.email || user.displayName || 'Connected Google User');
      },
      () => {
        setGoogleUserEmail(null);
      }
    );
  }, []);

  const speakOffline = useCallback(
    (text: string) => {
      setLastSpokenReply(text);
      if (!ttsEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) {
        return;
      }
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = profile.voiceLanguage;
        utterance.rate = profile.speechRate;
        utterance.pitch = profile.speechPitch;
        window.speechSynthesis.speak(utterance);
      } catch {
        // Ignore headless speech synthesis blocks
      }
    },
    [ttsEnabled, profile.voiceLanguage, profile.speechRate, profile.speechPitch]
  );

  const appendLog = useCallback(
    (
      source: ActionLogEntry['source'],
      command: string,
      outcome: string,
      offline: boolean
    ) => {
      setActionLogs((prev) => [
        {
          id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: nowTimeStamp(),
          source,
          command,
          outcome,
          offline,
        },
        ...prev.slice(0, 29),
      ]);
    },
    []
  );

  const handleGoogleSignIn = async () => {
    setGmailError('');
    try {
      const res = await signInWithGoogleWorkspace();
      if (res) {
        setGoogleUserEmail(res.user.email || res.user.displayName || 'Google Account');
        appendLog('gmail-workspace', 'Google Sign-In', `Signed in as ${res.user.email}`, false);
        setGmailLoading(true);
        const msgs = await fetchRecentGmailMessages(res.accessToken);
        setGmailMessages(msgs);
      }
    } catch (err: unknown) {
      setGmailError(err instanceof Error ? err.message : 'Google Sign-In cancelled or blocked.');
    } finally {
      setGmailLoading(false);
    }
  };

  const handleRefreshGmail = async () => {
    const token = getCachedGoogleToken();
    if (!token) {
      await handleGoogleSignIn();
      return;
    }
    setGmailLoading(true);
    setGmailError('');
    try {
      const msgs = await fetchRecentGmailMessages(token);
      setGmailMessages(msgs);
    } catch (err: unknown) {
      setGmailError(err instanceof Error ? err.message : 'Failed to refresh Gmail.');
    } finally {
      setGmailLoading(false);
    }
  };

  const handleSendGmailWithConfirm = async (to: string, subject: string, body: string) => {
    const token = getCachedGoogleToken();
    if (!token) {
      setGmailError('Please sign in with Google first.');
      return;
    }
    await sendGmailMessage(token, to, subject, body);
    appendLog('gmail-workspace', `Gmail -> ${to}`, `Sent "${subject}"`, false);
    speakOffline(`Email sent to ${to}.`);
  };

  // Strict 8-second idle countdown returning to Standby (No-Action Mode)
  useEffect(() => {
    if (wakeState.phase !== 'active') return;
    const timer = window.setInterval(() => {
      setWakeState((prev) => {
        const next = advanceWakeCountdown(prev, 200);
        if (prev.phase === 'active' && next.phase === 'standby') {
          setLastSpokenReply('8s silence elapsed — returned to Standby (no-action mode).');
        }
        return next;
      });
    }, 200);
    return () => window.clearInterval(timer);
  }, [wakeState.phase]);

  // Background Screen Automation Watcher (e.g., Auto YouTube Ad Skipper)
  useEffect(() => {
    const evalResult = evaluateScreenAutomations(device, screenNodes, rules);
    if (evalResult.triggeredRuleId && evalResult.actionSummary) {
      setDevice(evalResult.nextDevice);
      setRules((prev) =>
        prev.map((r) =>
          r.id === evalResult.triggeredRuleId
            ? { ...r, runCount: r.runCount + 1, lastRunAt: nowTimeStamp() }
            : r
        )
      );
      appendLog(
        'screen-automation',
        evalResult.triggeredRuleName || 'Screen Rule',
        evalResult.actionSummary,
        true
      );
      speakOffline(evalResult.actionSummary);
    }
  }, [device, screenNodes, rules, appendLog, speakOffline]);

  const handleVoiceOrTextCommand = useCallback(
    async (rawInput: string) => {
      const wakeMatch = matchWakeWord(rawInput, profile.customWakeWord);
      let commandToExecute = rawInput.trim();

      if (wakeMatch.matched) {
        setWakeState(activateWakeSession(wakeMatch.matchedPhrase || profile.customWakeWord));
        appendLog(
          'wake-word',
          wakeMatch.matchedPhrase || profile.customWakeWord,
          'Floating Rainbow Bubble awake (8.0s idle timeout)',
          true
        );

        if (!wakeMatch.strippedCommand) {
          speakOffline(`Yes ${profile.displayName}, listening for 8 seconds.`);
          return;
        }
        commandToExecute = wakeMatch.strippedCommand;
      } else if (wakeState.phase === 'active') {
        setWakeState(activateWakeSession(wakeState.lastHeardPhrase || profile.customWakeWord));
      }

      const offlineResult = executeOfflineCommand(commandToExecute, {
        device,
        screenNodes,
        notifications,
        alarms,
        voiceLanguage: profile.voiceLanguage,
      });

      if (offlineResult.handled) {
        setDevice(offlineResult.nextDevice);
        if (offlineResult.newAlarm) {
          setAlarms((prev) => [offlineResult.newAlarm!, ...prev]);
        }
        if (offlineResult.newVaultEntry) {
          setVaultEntries((prev) => [offlineResult.newVaultEntry!, ...prev]);
        }
        speakOffline(offlineResult.spokenReply);
        appendLog('offline-voice', commandToExecute, offlineResult.spokenReply, true);
        return;
      }

      if (routingMode === 'offline') {
        speakOffline(offlineResult.spokenReply);
        appendLog('offline-voice', commandToExecute, offlineResult.spokenReply, true);
        return;
      }

      if (routingMode === 'ai-app-bridge') {
        const plan = resolveStableBridgeRoute(commandToExecute, plugins, bridgeState);
        speakOffline(plan.outcomeMessage);
        appendLog('ai-bridge', `${plan.selectedBridge} Relay`, plan.outcomeMessage, false);
        return;
      }

      setAiBusy(true);
      try {
        const res = await fetch('/api/ai/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt: commandToExecute,
            activeApp: device.activeApp,
            activeBridge: plugins.find((p) => p.active)?.name || 'Cloud Engine',
            screenNodes,
            engine: cloudEngine,
            useUnifiedOllama,
            ollamaUrl: ollamaEndpoint,
            ollamaModel,
            customServerUrl,
            customModel,
            personalityPrompt: profile.customPersonalityPrompt,
            voiceLanguage: profile.voiceLanguage,
          }),
        });
        const data = (await res.json()) as { reply?: string; error?: string };
        if (!res.ok) {
          const errText = data.error || 'Cloud request failed.';
          speakOffline(errText);
          appendLog('ai-bridge', commandToExecute, errText, false);
        } else {
          const reply = data.reply || 'Completed.';
          speakOffline(reply);
          appendLog('ai-bridge', commandToExecute, reply, false);
        }
      } catch {
        speakOffline('Unable to reach server AI endpoint.');
      } finally {
        setAiBusy(false);
      }
    },
    [
      profile,
      wakeState,
      device,
      screenNodes,
      notifications,
      alarms,
      routingMode,
      plugins,
      bridgeState,
      cloudEngine,
      useUnifiedOllama,
      ollamaEndpoint,
      ollamaModel,
      customServerUrl,
      customModel,
      appendLog,
      speakOffline,
    ]
  );

  const toggleMicContinuous = useCallback(() => {
    if (micContinuous) {
      recognitionRef.current?.stop();
      setMicContinuous(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Rec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Rec) {
      setLastSpokenReply(
        `Browser SpeechRecognition unavailable here; use "Say ${profile.customWakeWord}" or type commands directly.`
      );
      return;
    }

    const recognition = new Rec();
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.lang = profile.voiceLanguage;
    recognition.onresult = (event) => {
      const lastIdx = event.results.length - 1;
      const transcript = event.results[lastIdx]?.[0]?.transcript;
      if (transcript) {
        void handleVoiceOrTextCommand(transcript);
      }
    };
    recognition.onerror = () => setMicContinuous(false);
    recognition.onend = () => setMicContinuous(false);
    recognition.start();
    recognitionRef.current = recognition;
    setMicContinuous(true);
  }, [micContinuous, profile.voiceLanguage, profile.customWakeWord, handleVoiceOrTextCommand]);

  const handleTriggerWakePhrase = () => {
    void handleVoiceOrTextCommand(profile.customWakeWord);
  };

  const handleToggleWakeFromHeader = () => {
    if (wakeState.phase === 'active') {
      setWakeState(createInitialWakeState());
      setLastSpokenReply('Returned to Standby (no-action mode).');
    } else {
      handleTriggerWakePhrase();
    }
  };

  const handleDraftWhatsAppText = async (topic: string): Promise<string> => {
    if (routingMode === 'cloud-server') {
      try {
        const res = await fetch('/api/ai/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt: `Draft a crisp WhatsApp message about: ${topic}`,
            engine: cloudEngine,
            useUnifiedOllama,
            ollamaUrl: ollamaEndpoint,
            ollamaModel,
            customServerUrl,
            customModel,
            personalityPrompt: profile.customPersonalityPrompt,
            voiceLanguage: profile.voiceLanguage,
          }),
        });
        const d = (await res.json()) as { reply?: string };
        if (res.ok && d.reply) return d.reply;
      } catch {
        // Fallback to local template
      }
    }
    if (profile.voiceLanguage === 'bn-IN') {
      return `হ্যালো, "${topic}" সম্পর্কে আপডেট দিচ্ছি — Sk Toufir।`;
    }
    if (profile.voiceLanguage === 'hi-IN') {
      return `नमस्ते, "${topic}" के बारे में अपडेट साझा कर रहा हूँ — Sk Toufir।`;
    }
    return `Hi, sharing a quick update regarding ${topic}. — Sk Toufir`;
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        wakeState={wakeState}
        customWakeWord={profile.customWakeWord}
        onToggleWakeListening={handleToggleWakeFromHeader}
      />

      <main className="mx-auto w-full max-w-[1380px] flex-1 px-4 py-6 sm:px-6">
        {activeTab === 'assistant' && (
          <AssistantView
            device={device}
            profile={profile}
            onUpdateProfile={updateProfile}
            wakeState={wakeState}
            routingMode={routingMode}
            onChangeRoutingMode={setRoutingMode}
            cloudEngine={cloudEngine}
            useUnifiedOllama={useUnifiedOllama}
            activePlugins={plugins}
            screenNodes={screenNodes}
            actionLogs={actionLogs}
            ttsEnabled={ttsEnabled}
            onToggleTts={() => setTtsEnabled((v) => !v)}
            micContinuous={micContinuous}
            onToggleMicContinuous={toggleMicContinuous}
            lastSpokenReply={lastSpokenReply}
            aiBusy={aiBusy}
            onSubmitVoiceText={(txt) => void handleVoiceOrTextCommand(txt)}
            onTriggerWakePhrase={handleTriggerWakePhrase}
            onSpawnYouTubeAd={() =>
              setDevice((d) => ({ ...d, activeApp: 'YouTube', youtubeAdVisible: true }))
            }
            onToggleDeviceProp={(prop) =>
              setDevice((d) => {
                const next = { ...d, [prop]: !d[prop] };
                speakOffline(`${prop} turned ${next[prop] ? 'on' : 'off'}.`);
                appendLog('offline-voice', `Toggle ${prop}`, `${prop} set to ${next[prop]}`, true);
                return next;
              })
            }
            onUpdateDeviceSettings={(patch, logLabel) => {
              setDevice((d) => ({ ...d, ...patch }));
              if (typeof patch.deviceAdminEnabled === 'boolean') {
                setPermissions((prev) =>
                  prev.map((perm) =>
                    perm.id === 'perm-device-admin'
                      ? { ...perm, granted: patch.deviceAdminEnabled! }
                      : perm
                  )
                );
              }
              appendLog('offline-voice', 'Modify System Settings', logLabel, true);
              speakOffline(logLabel);
            }}
            onLockScreenNow={() => void handleVoiceOrTextCommand('Lock screen')}
            bridgeState={bridgeState}
          />
        )}

        {activeTab === 'vision' && (
          <CameraVisionView
            routingMode={routingMode}
            useUnifiedOllama={useUnifiedOllama}
            ollamaEndpoint={ollamaEndpoint}
            onSpeak={speakOffline}
            onLogVision={(q, summary, offline) =>
              appendLog('gemini-vision', q, summary, offline)
            }
          />
        )}

        {activeTab === 'automations' && (
          <AutomationsView
            rules={rules}
            device={device}
            screenNodes={screenNodes}
            macros={macros}
            vaultEntries={vaultEntries}
            onToggleRule={(id) =>
              setRules((prev) =>
                prev.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r))
              )
            }
            onRunRule={(id) => {
              const found = rules.find((r) => r.id === id);
              if (!found) return;
              if (id === 'rule-yt-ad-skip') {
                setDevice((d) => ({ ...d, activeApp: 'YouTube', youtubeAdVisible: true }));
                return;
              }
              setRules((prev) =>
                prev.map((r) =>
                  r.id === id ? { ...r, runCount: r.runCount + 1, lastRunAt: nowTimeStamp() } : r
                )
              );
              appendLog('screen-automation', found.name, found.actionSummary, found.worksOffline);
              speakOffline(`Executed ${found.name}. ${found.actionSummary}`);
            }}
            onAddRule={(ruleInput) =>
              setRules((prev) => [
                {
                  ...ruleInput,
                  id: `rule-custom-${Date.now()}`,
                  runCount: 0,
                  lastRunAt: null,
                },
                ...prev,
              ])
            }
            onSpawnYouTubeAd={() =>
              setDevice((d) => ({ ...d, activeApp: 'YouTube', youtubeAdVisible: true }))
            }
            onRunMacro={(macroId) => {
              const macro = macros.find((m) => m.id === macroId);
              if (!macro) return;
              setMacros((prev) =>
                prev.map((m) => (m.id === macroId ? { ...m, lastRunAt: nowTimeStamp() } : m))
              );
              appendLog('non-api-tool', macro.name, `Executed ${macro.steps.length} steps offline`, true);
              speakOffline(`Ran macro ${macro.name}.`);
            }}
            onAddVaultEntry={(kind, title, amount) => {
              const entry: VaultEntry = {
                id: `vault-${Date.now()}`,
                kind,
                title,
                amount,
                createdAt: nowTimeStamp().slice(0, 5),
              };
              setVaultEntries((prev) => [entry, ...prev]);
              appendLog('non-api-tool', `Saved ${kind}`, title, true);
            }}
            onToggleFocusMode={() =>
              setDevice((d) => ({ ...d, focusMode: !d.focusMode, dnd: !d.focusMode }))
            }
            onToggleDrivingMode={() =>
              setDevice((d) => ({ ...d, drivingMode: !d.drivingMode }))
            }
            onBoostMemory={() => {
              setDevice((d) => ({ ...d, ramFreedMb: d.ramFreedMb + 185 }));
              appendLog('non-api-tool', 'RAM Watchdog Boost', 'Freed 185 MB background cache', true);
            }}
          />
        )}

        {activeTab === 'messages' && (
          <MessagesAlertsView
            scheduledMessages={scheduledWhatsApp}
            autoReplyRules={autoReplyRules}
            notifications={notifications}
            alarms={alarms}
            googleUserEmail={googleUserEmail}
            gmailMessages={gmailMessages}
            gmailLoading={gmailLoading}
            gmailError={gmailError}
            onGoogleSignIn={() => void handleGoogleSignIn()}
            onRefreshGmail={() => void handleRefreshGmail()}
            onSendGmailWithConfirm={handleSendGmailWithConfirm}
            onScheduleWhatsApp={(input) => {
              const newItem: ScheduledWhatsAppMessage = {
                ...input,
                id: `wa-${Date.now()}`,
                status: 'scheduled',
                createdAt: nowTimeStamp(),
              };
              setScheduledWhatsApp((prev) => [newItem, ...prev]);
              appendLog(
                'whatsapp-scheduler',
                `Schedule WhatsApp to ${input.recipient}`,
                `Queued for ${input.scheduledTime} (${input.repeat})`,
                false
              );
            }}
            onDispatchWhatsAppNow={(id) => {
              const msg = scheduledWhatsApp.find((m) => m.id === id);
              if (!msg) return;
              setScheduledWhatsApp((prev) =>
                prev.map((m) => (m.id === id ? { ...m, status: 'sent' } : m))
              );
              appendLog(
                'whatsapp-scheduler',
                `WhatsApp -> ${msg.recipient}`,
                `Dispatched: "${msg.message}"`,
                false
              );
              speakOffline(`WhatsApp message sent to ${msg.recipient}.`);
            }}
            onCancelWhatsApp={(id) =>
              setScheduledWhatsApp((prev) =>
                prev.map((m) => (m.id === id ? { ...m, status: 'cancelled' } : m))
              )
            }
            onAddAutoReplyRule={(rule) =>
              setAutoReplyRules((prev) => [
                { ...rule, id: `wareply-${Date.now()}`, enabled: true },
                ...prev,
              ])
            }
            onToggleAutoReplyRule={(id) =>
              setAutoReplyRules((prev) =>
                prev.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r))
              )
            }
            onTestWhatsAppAutoReply={(sender, text) => {
              const reply = generateLocalWhatsAppReply(
                text,
                sender,
                autoReplyRules,
                profile.voiceLanguage
              );
              appendLog('whatsapp-scheduler', `Auto-Reply -> ${sender}`, reply, true);
              speakOffline(`Auto-replied to ${sender}: ${reply}`);
            }}
            onDraftWhatsAppText={handleDraftWhatsAppText}
            onReadAllNotifications={() => {
              const unread = notifications.filter((n) => n.unread);
              if (unread.length === 0) {
                speakOffline('No unread notifications.');
                return;
              }
              const summary = unread.map((n) => `${n.appName} from ${n.sender}: ${n.body}`).join('. ');
              speakOffline(summary);
              appendLog('offline-voice', 'Read notifications', `Spoke ${unread.length} alerts via Offline TTS`, true);
            }}
            onMarkNotificationRead={(id) =>
              setNotifications((prev) =>
                prev.map((n) => (n.id === id ? { ...n, unread: false } : n))
              )
            }
            onSimulateIncomingWhatsApp={() => {
              const incoming: AppNotificationItem = {
                id: `notif-${Date.now()}`,
                appName: 'WhatsApp',
                sender: 'Rohan Das',
                title: 'WhatsApp · Rohan Das',
                body: 'Hey Toufir, can you send the GitHub APK release link?',
                timestamp: nowTimeStamp().slice(0, 5),
                unread: true,
              };
              setNotifications((prev) => [incoming, ...prev]);
              speakOffline(`New WhatsApp message from ${incoming.sender}: ${incoming.body}`);
            }}
            onAddAlarm={(input) =>
              setAlarms((prev) => [
                { ...input, id: `al-${Date.now()}`, enabled: true },
                ...prev,
              ])
            }
            onToggleAlarm={(id) =>
              setAlarms((prev) =>
                prev.map((a) => (a.id === id ? { ...a, enabled: !a.enabled } : a))
              )
            }
          />
        )}

        {activeTab === 'plugins' && (
          <PluginsApkView
            plugins={plugins}
            permissions={permissions}
            cloudEngine={cloudEngine}
            onChangeCloudEngine={(engine) => {
              setCloudEngine(engine);
              setRoutingMode('cloud-server');
            }}
            useUnifiedOllama={useUnifiedOllama}
            onToggleUnifiedOllama={() => {
              setUseUnifiedOllama((v) => !v);
              setRoutingMode('cloud-server');
            }}
            ollamaEndpoint={ollamaEndpoint}
            onChangeOllamaEndpoint={setOllamaEndpoint}
            ollamaModel={ollamaModel}
            onChangeOllamaModel={setOllamaModel}
            customServerUrl={customServerUrl}
            onChangeCustomServerUrl={setCustomServerUrl}
            customModel={customModel}
            onChangeCustomModel={setCustomModel}
            googleUserEmail={googleUserEmail}
            onGoogleSignIn={() => void handleGoogleSignIn()}
            onGoogleSignOut={() => void signOutGoogleWorkspace()}
            bridgeState={bridgeState}
            onUpdateBridgeState={(patch) => setBridgeState((prev) => ({ ...prev, ...patch }))}
            onQuickConnectBridge={(target, account) => {
              const resolvedAccount = (account || '').trim() || 'toufirsk7@gmail.com';
              const targetPluginId =
                target === 'chatgpt' ? 'plugin-chatgpt-bridge' : 'plugin-gemini-native';
              setBridgeState((prev) => ({
                ...prev,
                ...(target === 'chatgpt'
                  ? { chatGptConnected: true, chatGptAccount: resolvedAccount }
                  : { geminiConnected: true, geminiAccount: resolvedAccount }),
                lastTestedBridge: target,
                lastTestSummary: `${
                  target === 'chatgpt' ? 'ChatGPT' : 'Google Gemini'
                } bridge connected & activated for ${resolvedAccount}.`,
              }));
              setPlugins((prev) =>
                prev.map((p) =>
                  p.mode === 'app-bridge'
                    ? { ...p, installed: p.id === targetPluginId ? true : p.installed, active: p.id === targetPluginId }
                    : p
                )
              );
              setRoutingMode('ai-app-bridge');
              appendLog(
                'ai-bridge',
                `Connect ${target === 'chatgpt' ? 'ChatGPT' : 'Gemini'} Bridge`,
                `Linked ${resolvedAccount} in AI App Bridge mode`,
                false
              );
              speakOffline(
                `${target === 'chatgpt' ? 'ChatGPT' : 'Gemini'} bridge connected and active.`
              );
            }}
            onTestBridge={(target) => {
              const check = runBridgeSelfTest(target, bridgeState);
              setBridgeState((prev) => ({
                ...prev,
                lastTestedBridge: target,
                lastTestSummary: check.summary,
              }));
              appendLog('ai-bridge', `Verify ${target} bridge`, check.summary, false);
              speakOffline(check.summary);
            }}
            onTogglePluginInstall={(id) =>
              setPlugins((prev) =>
                prev.map((p) =>
                  p.id === id ? { ...p, installed: !p.installed, active: p.installed ? false : p.active } : p
                )
              )
            }
            onActivateBridgePlugin={(id) => {
              const target = plugins.find((p) => p.id === id);
              if (!target) return;
              setPlugins((prev) =>
                prev.map((p) => {
                  if (p.id === id) return { ...p, active: true };
                  if (target.mode === 'app-bridge' && p.mode === 'app-bridge') {
                    return { ...p, active: false };
                  }
                  return p;
                })
              );
              if (target.mode === 'app-bridge') {
                setRoutingMode('ai-app-bridge');
              }
            }}
            onTogglePermission={(id) => {
              setPermissions((prev) =>
                prev.map((perm) => (perm.id === id ? { ...perm, granted: !perm.granted } : perm))
              );
              if (id === 'perm-device-admin') {
                setDevice((d) => ({
                  ...d,
                  deviceAdminEnabled: !d.deviceAdminEnabled,
                  screenLocked: !d.deviceAdminEnabled ? d.screenLocked : false,
                }));
              }
            }}
          />
        )}
      </main>

      <FloatingRainbowBubble
        profile={profile}
        wakeState={wakeState}
        lastSpokenReply={lastSpokenReply}
        onWakeBubble={handleTriggerWakePhrase}
        onDismissBubblePanel={() => setWakeState(createInitialWakeState())}
        onRunCommand={(cmd) => void handleVoiceOrTextCommand(cmd)}
      />

      {/* Quiet Editorial Watermark Footer */}
      <footer className="border-t border-slate-200 bg-white px-4 py-3 text-center text-xs text-slate-500">
        Created by <strong className="font-semibold text-slate-800">Sk Toufir</strong> · Jarvis AI Assistant · Free Offline &amp; Open Bridge Edition
      </footer>
    </div>
  );
}
