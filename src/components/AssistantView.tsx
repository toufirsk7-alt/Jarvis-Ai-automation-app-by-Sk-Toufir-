import React, { useState } from 'react';
import {
  Bluetooth,
  Flashlight,
  Lock,
  Mic,
  Moon,
  Pause,
  Phone,
  PhoneOff,
  Play,
  RotateCw,
  Send,
  Shield,
  SlidersHorizontal,
  SkipForward,
  Smartphone,
  Tv,
  Unlock,
  Upload,
  Volume2,
  VolumeX,
  Wifi,
} from 'lucide-react';
import {
  AccessibilityNode,
  ActionLogEntry,
  AiBridgeConnectionState,
  AiPersonalityPreset,
  AiRoutingMode,
  CloudEngineChoice,
  DeviceState,
  PluginItem,
  RingerMode,
  UserProfileConfig,
  VoiceLanguagePack,
  WakeSessionState,
} from '../core/types';

interface AssistantViewProps {
  device: DeviceState;
  profile: UserProfileConfig;
  onUpdateProfile: (patch: Partial<UserProfileConfig>) => void;
  wakeState: WakeSessionState;
  routingMode: AiRoutingMode;
  onChangeRoutingMode: (mode: AiRoutingMode) => void;
  cloudEngine: CloudEngineChoice;
  useUnifiedOllama: boolean;
  activePlugins: PluginItem[];
  screenNodes: AccessibilityNode[];
  actionLogs: ActionLogEntry[];
  ttsEnabled: boolean;
  onToggleTts: () => void;
  micContinuous: boolean;
  onToggleMicContinuous: () => void;
  lastSpokenReply: string;
  aiBusy: boolean;
  onSubmitVoiceText: (text: string) => void;
  onTriggerWakePhrase: () => void;
  onSpawnYouTubeAd: () => void;
  onToggleDeviceProp: (prop: 'wifi' | 'bluetooth' | 'flashlight' | 'dnd' | 'muted') => void;
  onUpdateDeviceSettings: (patch: Partial<DeviceState>, logLabel: string) => void;
  onLockScreenNow: () => void;
  bridgeState: AiBridgeConnectionState;
}

const PERSONALITY_TEMPLATES: Record<AiPersonalityPreset, string> = {
  tactical: 'Respond crisp, accurate, and ready for instant hands-free Android voice execution.',
  friendly: 'Warm, encouraging companion tone with clear step-by-step explanations.',
  bilingual: 'Blend natural Bengali, Hindi, and English seamlessly when assisting Sk Toufir.',
  architect: 'Deep technical clarity suited for an experienced Android & AI systems builder.',
  custom: '',
};

const LANGUAGE_LABELS: Record<VoiceLanguagePack, string> = {
  'en-IN': 'English (en-IN)',
  'bn-IN': 'Bengali (বাংলা)',
  'hi-IN': 'Hindi (हिन्दी)',
};

export const AssistantView: React.FC<AssistantViewProps> = ({
  device,
  profile,
  onUpdateProfile,
  wakeState,
  routingMode,
  onChangeRoutingMode,
  cloudEngine,
  useUnifiedOllama,
  activePlugins,
  screenNodes,
  actionLogs,
  ttsEnabled,
  onToggleTts,
  micContinuous,
  onToggleMicContinuous,
  lastSpokenReply,
  aiBusy,
  onSubmitVoiceText,
  onTriggerWakePhrase,
  onSpawnYouTubeAd,
  onToggleDeviceProp,
  onUpdateDeviceSettings,
  onLockScreenNow,
  bridgeState,
}) => {
  const [commandInput, setCommandInput] = useState('');
  const [showCustomPanel, setShowCustomPanel] = useState(false);

  const isWakeActive = wakeState.phase === 'active';
  const secondsLeft = (wakeState.remainingMs / 1000).toFixed(1);
  const progressPct = isWakeActive ? Math.min(100, (wakeState.remainingMs / 8000) * 100) : 0;

  const activeBridgePlugin = activePlugins.find((p) => p.mode === 'app-bridge' && p.active);

  const quickPresets =
    profile.voiceLanguage === 'bn-IN'
      ? [
          `${profile.customWakeWord}, youtube kholo aur gaan chalao`,
          'volume barao',
          'ad skip koro',
          'whatsapp kholo',
          'note that test Bengali voice pack',
          'Read WhatsApp',
        ]
      : profile.voiceLanguage === 'hi-IN'
      ? [
          `${profile.customWakeWord}, youtube kholo aur gaana chalao`,
          'volume badhao',
          'ad skip karo',
          'whatsapp kholo',
          'spent 120 on tea',
          'Read WhatsApp',
        ]
      : [
          `${profile.customWakeWord}, open YouTube and play a song`,
          'Hey Jarvis, volume up',
          'Call Mom',
          'Skip YouTube ad',
          'Read WhatsApp',
          'Driving mode on',
          'Spent 250 on lunch',
          'Set alarm 7:00 AM',
        ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commandInput.trim()) return;
    onSubmitVoiceText(commandInput.trim());
    setCommandInput('');
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateProfile({ customAvatarUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left 7 columns: Profile, Personality, 8s Wake-Word Engine, Commands, Action Log */}
      <div className="space-y-6 lg:col-span-7">
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex flex-col gap-3 border-b border-slate-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3 min-w-0">
              <div className="h-12 w-12 overflow-hidden rounded-full border border-slate-200 bg-slate-100 shrink-0">
                <img
                  src={profile.customAvatarUrl}
                  alt={`${profile.displayName} profile`}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="min-w-0">
                <h1 className="truncate text-lg font-bold tracking-tight text-slate-900">
                  {profile.displayName} · Jarvis Command Center
                </h1>
                <p className="text-xs text-slate-500">
                  Wake: &ldquo;{profile.customWakeWord}&rdquo; / &ldquo;Hey Jarvis&rdquo; · 8.0s timeout · {LANGUAGE_LABELS[profile.voiceLanguage]}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowCustomPanel((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  showCustomPanel
                    ? 'border-sky-300 bg-sky-50 text-sky-800'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Profile &amp; Voice</span>
              </button>
              <button
                type="button"
                onClick={onToggleTts}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  ttsEnabled
                    ? 'border-sky-200 bg-sky-50 text-sky-800'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {ttsEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                <span>TTS {ttsEnabled ? 'On' : 'Off'}</span>
              </button>
              <button
                type="button"
                onClick={onToggleMicContinuous}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  micContinuous
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Mic className="h-3.5 w-3.5" />
                <span>{micContinuous ? 'Mic Live' : 'Mic'}</span>
              </button>
            </div>
          </div>

          {/* Expandable Profile, Custom Wake Word, Voice Pack & AI Personality Drawer */}
          {showCustomPanel && (
            <div className="mt-5 space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-semibold text-slate-800">
                  Custom Profile, Wake Word, Voice Pack &amp; AI Personality
                </span>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100">
                  <Upload className="h-3.5 w-3.5" />
                  <span>Upload Profile Photo</span>
                  <input type="file" accept="image/*" onChange={handleAvatarUpload} className="sr-only" />
                </label>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label htmlFor="profile-name-input" className="block text-xs font-medium text-slate-700">
                    Display Name
                  </label>
                  <input
                    id="profile-name-input"
                    type="text"
                    value={profile.displayName}
                    onChange={(e) => onUpdateProfile({ displayName: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                  />
                </div>
                <div>
                  <label htmlFor="custom-wake-input" className="block text-xs font-medium text-slate-700">
                    Custom Wake Word
                  </label>
                  <input
                    id="custom-wake-input"
                    type="text"
                    value={profile.customWakeWord}
                    onChange={(e) => onUpdateProfile({ customWakeWord: e.target.value })}
                    placeholder="Hey Guy"
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                  />
                </div>
                <div>
                  <label htmlFor="voice-pack-select" className="block text-xs font-medium text-slate-700">
                    Offline Voice Language Pack
                  </label>
                  <select
                    id="voice-pack-select"
                    value={profile.voiceLanguage}
                    onChange={(e) =>
                      onUpdateProfile({ voiceLanguage: e.target.value as VoiceLanguagePack })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                  >
                    <option value="en-IN">English (en-IN / en-US)</option>
                    <option value="bn-IN">Bengali (বাংলা · bn-IN)</option>
                    <option value="hi-IN">Hindi (हिन्दी · hi-IN)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="personality-preset-select" className="block text-xs font-medium text-slate-700">
                    AI Personality Preset
                  </label>
                  <select
                    id="personality-preset-select"
                    value={profile.personalityPreset}
                    onChange={(e) => {
                      const preset = e.target.value as AiPersonalityPreset;
                      onUpdateProfile({
                        personalityPreset: preset,
                        customPersonalityPrompt:
                          preset === 'custom'
                            ? profile.customPersonalityPrompt
                            : PERSONALITY_TEMPLATES[preset],
                      });
                    }}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                  >
                    <option value="tactical">Tactical &amp; Crisp</option>
                    <option value="friendly">Friendly Companion</option>
                    <option value="bilingual">Bengali / Hindi / English Helper</option>
                    <option value="architect">Senior Systems Architect</option>
                    <option value="custom">Custom Directive</option>
                  </select>
                </div>

                <div className="flex items-end justify-between gap-3">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 pb-1.5">
                    <input
                      type="checkbox"
                      checked={profile.floatingBubbleEnabled}
                      onChange={(e) =>
                        onUpdateProfile({ floatingBubbleEnabled: e.target.checked })
                      }
                      className="rounded border-slate-300"
                    />
                    <span>Show Floating Rainbow Bubble Overlay</span>
                  </label>
                </div>
              </div>

              <div>
                <label htmlFor="personality-prompt-input" className="block text-xs font-medium text-slate-700">
                  Personality &amp; Behavior Prompt
                </label>
                <textarea
                  id="personality-prompt-input"
                  rows={2}
                  value={profile.customPersonalityPrompt}
                  onChange={(e) =>
                    onUpdateProfile({
                      personalityPreset: 'custom',
                      customPersonalityPrompt: e.target.value,
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                />
              </div>
            </div>
          )}

          {/* Voice Pack Quick Switch Strip + 8-Second Wake-Word State Panel */}
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-12 sm:items-center">
            <div className="sm:col-span-8">
              <div className="flex items-center justify-between text-xs font-medium">
                <span className="text-slate-700">
                  Voice Window State:{' '}
                  <strong className={isWakeActive ? 'text-sky-700' : 'text-slate-900'}>
                    {isWakeActive ? 'Active Listening (Rainbow Bubble Awake)' : 'Standby (No-Action Mode)'}
                  </strong>
                </span>
                <span className="font-mono tabular-nums text-slate-600">
                  {isWakeActive ? `${secondsLeft}s remaining` : 'Idle 0.0s'}
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full transition-all duration-150 ${
                    isWakeActive ? 'bg-sky-600' : 'bg-slate-300'
                  }`}
                  style={{ width: `${isWakeActive ? progressPct : 0}%` }}
                />
              </div>
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-medium text-slate-500">Voice Pack:</span>
                {(['en-IN', 'bn-IN', 'hi-IN'] as const).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => onUpdateProfile({ voiceLanguage: lang })}
                    className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                      profile.voiceLanguage === lang
                        ? 'bg-sky-600 text-white'
                        : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {LANGUAGE_LABELS[lang]}
                  </button>
                ))}
              </div>
            </div>

            <div className="sm:col-span-4 flex sm:justify-end">
              <button
                type="button"
                onClick={onTriggerWakePhrase}
                className="w-full sm:w-auto rounded-lg bg-sky-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-sky-700 transition-colors whitespace-nowrap shrink-0"
              >
                Say &ldquo;{profile.customWakeWord}&rdquo;
              </button>
            </div>
          </div>

          {/* Routing Mode Selector */}
          <div className="mt-5 border-t border-slate-100 pt-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-semibold text-slate-700">Execution Mode</span>
              <div className="inline-flex rounded-lg bg-slate-100 p-1" role="group" aria-label="Execution mode">
                {(
                  [
                    { id: 'offline', label: 'Offline Only (Zero AI)' },
                    { id: 'ai-app-bridge', label: 'AI App Bridge' },
                    { id: 'cloud-server', label: 'Cloud Server' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onChangeRoutingMode(m.id)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                      routingMode === m.id
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              {routingMode === 'offline' &&
                'Runs 100% locally without internet or API tokens: system toggles, YouTube + song play, calls, alarms, notes, and Bengali/Hindi/English TTS.'}
              {routingMode === 'ai-app-bridge' &&
                `Direct bridge active via ${activeBridgePlugin?.name || 'Google & Gmail Account Bridge'} (${
                  activeBridgePlugin?.id === 'plugin-chatgpt-bridge'
                    ? bridgeState.chatGptAccount
                    : bridgeState.geminiAccount
                })${bridgeState.autoFailover ? ' with auto-failover enabled' : ''} — zero API billing.`}
              {routingMode === 'cloud-server' &&
                `Active Cloud Engine: ${
                  useUnifiedOllama
                    ? 'Ollama Cloud v1 (Unified Everything Mode)'
                    : cloudEngine === 'ollama-cloud'
                    ? 'Ollama Cloud v1'
                    : cloudEngine === 'custom-server'
                    ? 'Custom LLM Server'
                    : 'Google Gemini'
                }. Offline phone commands still run instantaneously on-device.`}
            </p>
          </div>

          {/* Voice / Text Command Input */}
          <form onSubmit={handleSubmit} className="mt-5 flex gap-2">
            <label htmlFor="jarvis-command-input" className="sr-only">
              Speak or type a voice command
            </label>
            <input
              id="jarvis-command-input"
              type="text"
              value={commandInput}
              onChange={(e) => setCommandInput(e.target.value)}
              placeholder={`Try "${profile.customWakeWord}, open YouTube and play a song" or ask anything...`}
              className="flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none"
            />
            <button
              type="submit"
              disabled={aiBusy}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              <span>{aiBusy ? 'Running...' : 'Run'}</span>
            </button>
          </form>

          {/* Spoken / Active Output Box */}
          <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
            <div className="text-xs font-medium text-slate-500">Latest Assistant Output</div>
            <p className="mt-1 text-sm font-medium text-slate-900" data-testid="latest-reply">
              {lastSpokenReply}
            </p>
          </div>

          {/* Quick Offline Commands */}
          <div className="mt-4">
            <div className="mb-2 text-xs font-medium text-slate-500">One-Tap Voice Command Presets</div>
            <div className="flex flex-wrap gap-2">
              {quickPresets.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onSubmitVoiceText(preset)}
                  className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-sky-300 hover:bg-sky-50 hover:text-sky-800 transition-colors whitespace-nowrap"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Live Action Execution Log */}
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-base font-semibold text-slate-900">Recent Automation &amp; Voice History</h2>
            <span className="text-xs font-mono tabular-nums text-slate-500">{actionLogs.length} events</span>
          </div>
          <div className="mt-3 divide-y divide-slate-100">
            {actionLogs.slice(0, 6).map((log) => (
              <div key={log.id} className="flex items-start justify-between gap-4 py-2.5 text-xs">
                <div>
                  <div className="font-medium text-slate-900">{log.command}</div>
                  <div className="mt-0.5 text-slate-600">{log.outcome}</div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-mono tabular-nums text-slate-500">{log.timestamp}</div>
                  <div className="mt-0.5 text-slate-500">
                    {log.offline ? 'Offline' : 'Cloud/Bridge'} · {log.source}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Right 5 columns: Live Android Phone State & Accessibility Screen Simulator */}
      <div className="space-y-6 lg:col-span-5">
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2">
              <Smartphone className="h-4 w-4 text-sky-700" aria-hidden="true" />
              <h2 className="text-base font-semibold text-slate-900">Android System &amp; Screen State</h2>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-600">
              Battery {device.batteryPercent}% · {device.drivingMode ? 'Driving' : device.focusMode ? 'Focus' : 'Normal'}
            </span>
          </div>

          {/* Active Phone Screen Mockup */}
          <div className="relative mt-4 rounded-xl border border-slate-200 bg-slate-900 p-4 text-white">
            <div className="flex items-center justify-between text-xs text-slate-300 border-b border-slate-800 pb-2.5">
              <span className="font-semibold text-white">{device.activeApp}</span>
              <span className="font-mono tabular-nums">
                Vol {device.muted ? 'Mute' : `${device.volume}%`} · Bright {device.brightness}%
              </span>
            </div>

            {device.screenLocked ? (
              <div className="mt-3 flex flex-col items-center justify-center rounded-lg border border-slate-700 bg-slate-950/90 px-4 py-8 text-center">
                <Lock className="h-6 w-6 text-sky-400" />
                <div className="mt-2 text-sm font-semibold text-white">Device Locked via Device Admin</div>
                <p className="mt-1 text-xs text-slate-400">
                  Locked immediately using <code className="font-mono">DevicePolicyManager.lockNow()</code>.
                </p>
                <button
                  type="button"
                  onClick={() => onSubmitVoiceText('Unlock screen')}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-700"
                >
                  <Unlock className="h-3.5 w-3.5" />
                  <span>Unlock Screen</span>
                </button>
              </div>
            ) : device.activeApp === 'YouTube' ? (
              <div className="mt-3 space-y-3">
                <div className="relative rounded-lg bg-slate-800 p-4">
                  <div className="flex items-center gap-2 text-xs text-slate-300">
                    <Tv className="h-4 w-4 text-sky-400" />
                    <span className="truncate font-medium text-white">{device.activeYouTubeVideo}</span>
                  </div>
                  <div className="mt-2 text-xs text-slate-400 font-mono tabular-nums">
                    Ads auto-skipped today: <strong className="text-white" data-testid="ads-skipped-count">{device.adsSkippedCount}</strong>
                  </div>

                  {device.youtubeAdVisible ? (
                    <div className="mt-3 flex items-center justify-between rounded-md bg-amber-500/20 border border-amber-400/40 px-3 py-2">
                      <span className="text-xs font-medium text-amber-200">Sponsored Video Ad Playing</span>
                      <button
                        type="button"
                        onClick={() => onSubmitVoiceText('Skip YouTube ad')}
                        className="rounded bg-white px-2.5 py-1 text-xs font-semibold text-slate-900 hover:bg-slate-100"
                      >
                        Skip Ad
                      </button>
                    </div>
                  ) : (
                    <div className="mt-3 flex items-center justify-between rounded-md bg-slate-950/60 px-3 py-2">
                      <span className="text-xs text-slate-300">
                        {device.musicPlaying ? 'Playing stream uninterrupted' : 'Main video ready'}
                      </span>
                      <button
                        type="button"
                        onClick={onSpawnYouTubeAd}
                        className="rounded border border-slate-600 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-700"
                      >
                        Simulate Ad
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="mt-3 rounded-lg bg-slate-800 p-4 text-xs text-slate-200">
                <div className="font-semibold text-white">{device.activeApp} Foreground Window</div>
                <div className="mt-1 text-slate-400">
                  Scroll Y: <span className="font-mono tabular-nums">{device.screenScrollY}px</span> · Accessibility Tree Active
                </div>
              </div>
            )}

            {device.activeCall.status !== 'idle' && (
              <div className="mt-3 flex items-center justify-between rounded-lg bg-emerald-950/80 border border-emerald-700 px-3 py-2 text-xs">
                <div className="flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5 text-emerald-400" />
                  <span>
                    In Call: <strong>{device.activeCall.contact}</strong>
                    {device.activeCall.speakerOn ? ' · Speaker' : ''}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onSubmitVoiceText('End call')}
                  className="inline-flex items-center gap-1 rounded bg-red-600 px-2 py-1 text-xs font-semibold text-white hover:bg-red-700"
                >
                  <PhoneOff className="h-3 w-3" />
                  <span>End</span>
                </button>
              </div>
            )}

            <div className="mt-3 flex items-center justify-between rounded-lg bg-slate-800/80 px-3 py-2 text-xs">
              <div className="min-w-0">
                <div className="truncate font-medium text-white">{device.currentTrack}</div>
                <div className="truncate text-slate-400">{device.currentArtist}</div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  aria-label={device.musicPlaying ? 'Pause music' : 'Play music'}
                  onClick={() => onSubmitVoiceText(device.musicPlaying ? 'Pause music' : 'Play music')}
                  className="rounded-md bg-slate-700 p-1.5 text-white hover:bg-slate-600"
                >
                  {device.musicPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                </button>
                <button
                  type="button"
                  aria-label="Next track"
                  onClick={() => onSubmitVoiceText('Next track')}
                  className="rounded-md bg-slate-700 p-1.5 text-white hover:bg-slate-600"
                >
                  <SkipForward className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Hardware System Controls */}
          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <button
              type="button"
              onClick={() => onToggleDeviceProp('wifi')}
              className={`flex flex-col items-start gap-1 rounded-lg border p-3 text-left text-xs transition-colors ${
                device.wifi
                  ? 'border-sky-200 bg-sky-50 text-sky-900'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Wifi className="h-4 w-4" />
              <span className="font-semibold">Wi-Fi</span>
              <span className="text-[11px]">{device.wifi ? 'Connected' : 'Off'}</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleDeviceProp('bluetooth')}
              className={`flex flex-col items-start gap-1 rounded-lg border p-3 text-left text-xs transition-colors ${
                device.bluetooth
                  ? 'border-sky-200 bg-sky-50 text-sky-900'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Bluetooth className="h-4 w-4" />
              <span className="font-semibold">Bluetooth</span>
              <span className="text-[11px]">{device.bluetooth ? 'Ready' : 'Off'}</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleDeviceProp('flashlight')}
              className={`flex flex-col items-start gap-1 rounded-lg border p-3 text-left text-xs transition-colors ${
                device.flashlight
                  ? 'border-amber-300 bg-amber-50 text-amber-900'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Flashlight className="h-4 w-4" />
              <span className="font-semibold">Torch</span>
              <span className="text-[11px]">{device.flashlight ? 'On' : 'Off'}</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleDeviceProp('dnd')}
              className={`flex flex-col items-start gap-1 rounded-lg border p-3 text-left text-xs transition-colors ${
                device.dnd
                  ? 'border-slate-900 bg-slate-900 text-white'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Moon className="h-4 w-4" />
              <span className="font-semibold">DND</span>
              <span className="text-[11px]">{device.dnd ? 'Silent' : 'Off'}</span>
            </button>
          </div>

          {/* Modify System Settings & Device Admin Deep Control */}
          <div className="mt-5 border-t border-slate-100 pt-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-800">Modify System Settings &amp; Device Admin</span>
              <span className="font-mono tabular-nums text-slate-500">
                {device.deviceAdminEnabled ? 'Admin Active' : 'Admin Off'} · {device.screenTimeoutSeconds}s sleep
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="sys-brightness-slider" className="font-medium text-slate-700">
                    Brightness ({device.brightness}%)
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateDeviceSettings(
                        { autoBrightness: !device.autoBrightness },
                        `Auto-brightness ${!device.autoBrightness ? 'on' : 'off'}`
                      )
                    }
                    className={`rounded px-2 py-0.5 text-[11px] font-medium ${
                      device.autoBrightness
                        ? 'bg-sky-600 text-white'
                        : 'border border-slate-300 bg-white text-slate-600'
                    }`}
                  >
                    Auto: {device.autoBrightness ? 'On' : 'Off'}
                  </button>
                </div>
                <input
                  id="sys-brightness-slider"
                  type="range"
                  min={5}
                  max={100}
                  value={device.brightness}
                  onChange={(e) =>
                    onUpdateDeviceSettings(
                      { brightness: Number(e.target.value), autoBrightness: false },
                      `Brightness set to ${e.target.value}%`
                    )
                  }
                  className="mt-2 w-full accent-sky-600"
                />
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="sys-timeout-select" className="text-xs font-medium text-slate-700">
                    Screen Timeout
                  </label>
                  <select
                    id="sys-timeout-select"
                    value={device.screenTimeoutSeconds}
                    onChange={(e) =>
                      onUpdateDeviceSettings(
                        { screenTimeoutSeconds: Number(e.target.value) as 30 | 60 | 120 | 300 },
                        `Screen timeout set to ${e.target.value}s`
                      )
                    }
                    className="rounded border border-slate-300 bg-white px-2 py-1 text-xs font-mono text-slate-800"
                  >
                    <option value={30}>30 sec</option>
                    <option value={60}>1 min</option>
                    <option value={120}>2 min</option>
                    <option value={300}>5 min</option>
                  </select>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="sys-ringer-select" className="text-xs font-medium text-slate-700">
                    Ringer Mode
                  </label>
                  <select
                    id="sys-ringer-select"
                    value={device.ringerMode}
                    onChange={(e) => {
                      const mode = e.target.value as RingerMode;
                      onUpdateDeviceSettings(
                        { ringerMode: mode, dnd: mode === 'silent' },
                        `Ringer mode set to ${mode}`
                      );
                    }}
                    className="rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800"
                  >
                    <option value="normal">Normal</option>
                    <option value="vibrate">Vibrate</option>
                    <option value="silent">Silent</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onUpdateDeviceSettings(
                    { autoRotate: !device.autoRotate },
                    `Auto-rotate ${!device.autoRotate ? 'enabled' : 'locked'}`
                  )
                }
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium ${
                  device.autoRotate
                    ? 'border-sky-200 bg-sky-50 text-sky-900'
                    : 'border-slate-200 bg-white text-slate-600'
                }`}
              >
                <RotateCw className="h-3.5 w-3.5" />
                <span>Auto-Rotate: {device.autoRotate ? 'On' : 'Locked'}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onUpdateDeviceSettings(
                    {
                      deviceAdminEnabled: !device.deviceAdminEnabled,
                      screenLocked: !device.deviceAdminEnabled ? device.screenLocked : false,
                    },
                    `Device Admin ${!device.deviceAdminEnabled ? 'activated' : 'deactivated'}`
                  )
                }
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium ${
                  device.deviceAdminEnabled
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                    : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                <Shield className="h-3.5 w-3.5" />
                <span>Device Admin: {device.deviceAdminEnabled ? 'Active' : 'Off'}</span>
              </button>

              <button
                type="button"
                onClick={onLockScreenNow}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <Lock className="h-3.5 w-3.5" />
                <span>Lock Screen</span>
              </button>
            </div>
          </div>

          {/* Live Accessibility Nodes Readout */}
          <div className="mt-5 border-t border-slate-100 pt-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700">Live Accessibility UI Nodes</span>
              <span className="font-mono tabular-nums text-slate-500">{screenNodes.length} nodes</span>
            </div>
            <div className="mt-2 space-y-1.5">
              {screenNodes.map((node) => (
                <div
                  key={node.id}
                  className="flex items-center justify-between rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs"
                >
                  <div className="min-w-0 truncate">
                    <span className="font-mono text-sky-700">{node.role}</span>
                    <span className="mx-1.5 text-slate-400">·</span>
                    <span className="font-medium text-slate-900">{node.label}</span>
                  </div>
                  <span className="ml-2 font-mono text-[11px] text-slate-500 shrink-0">
                    {node.bounds}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
