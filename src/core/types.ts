export type AiRoutingMode = 'offline' | 'ai-app-bridge' | 'cloud-server';

export type CloudEngineChoice = 'gemini' | 'ollama-cloud' | 'custom-server';

export type VoiceLanguagePack = 'en-IN' | 'bn-IN' | 'hi-IN';

export type AiPersonalityPreset =
  | 'tactical'
  | 'friendly'
  | 'bilingual'
  | 'architect'
  | 'custom';

export interface UserProfileConfig {
  displayName: string;
  customAvatarUrl: string;
  customWakeWord: string;
  personalityPreset: AiPersonalityPreset;
  customPersonalityPrompt: string;
  voiceLanguage: VoiceLanguagePack;
  speechRate: number;
  speechPitch: number;
  floatingBubbleEnabled: boolean;
}

export type WakePhase = 'standby' | 'active' | 'processing';

export interface WakeSessionState {
  phase: WakePhase;
  remainingMs: number;
  lastHeardPhrase: string | null;
  activatedAt: number | null;
}

export interface AccessibilityNode {
  id: string;
  packageName: string;
  role: 'button' | 'text' | 'video' | 'input' | 'toggle' | 'list-item';
  label: string;
  bounds: string;
  clickable: boolean;
  isAdControl?: boolean;
}

export type RingerMode = 'normal' | 'vibrate' | 'silent';

export type BridgeRelayStrategy = 'native-intent' | 'accessibility-paste' | 'web-session';

export interface AiBridgeConnectionState {
  geminiConnected: boolean;
  geminiAccount: string;
  geminiStrategy: BridgeRelayStrategy;
  chatGptConnected: boolean;
  chatGptAccount: string;
  chatGptStrategy: BridgeRelayStrategy;
  autoFailover: boolean;
  retryAttempts: number;
  lastTestedBridge: string | null;
  lastTestSummary: string | null;
}

export interface DeviceState {
  ownerName: string;
  activeApp: string;
  activeYouTubeVideo: string;
  volume: number;
  muted: boolean;
  brightness: number;
  autoBrightness: boolean;
  screenTimeoutSeconds: 30 | 60 | 120 | 300;
  autoRotate: boolean;
  ringerMode: RingerMode;
  deviceAdminEnabled: boolean;
  screenLocked: boolean;
  wifi: boolean;
  bluetooth: boolean;
  flashlight: boolean;
  dnd: boolean;
  focusMode: boolean;
  drivingMode: boolean;
  batteryPercent: number;
  ramFreedMb: number;
  musicPlaying: boolean;
  currentTrack: string;
  currentArtist: string;
  activeCall: {
    contact: string;
    status: 'idle' | 'ringing' | 'in-call';
    speakerOn: boolean;
  };
  youtubeAdVisible: boolean;
  adsSkippedCount: number;
  screenScrollY: number;
}

export interface AutomationRule {
  id: string;
  name: string;
  inspiration: 'ZeroTap' | 'MacroDroid' | 'Gemini Agent' | 'Manus 2.0 Pro' | 'System Core';
  triggerType: 'screen-node' | 'notification' | 'battery' | 'schedule' | 'voice' | 'system-event';
  triggerSummary: string;
  actionSummary: string;
  enabled: boolean;
  worksOffline: boolean;
  runCount: number;
  lastRunAt: string | null;
}

export interface ScheduledWhatsAppMessage {
  id: string;
  recipient: string;
  phone: string;
  message: string;
  scheduledTime: string;
  repeat: 'once' | 'daily' | 'weekdays';
  status: 'scheduled' | 'sent' | 'cancelled';
  createdAt: string;
}

export interface WhatsAppAutoReplyRule {
  id: string;
  keyword: string;
  replyText: string;
  useAiReply: boolean;
  enabled: boolean;
}

export interface AppNotificationItem {
  id: string;
  appName: 'WhatsApp' | 'Phone' | 'Messages' | 'Calendar' | 'System' | 'YouTube' | 'Gmail';
  sender: string;
  title: string;
  body: string;
  timestamp: string;
  unread: boolean;
}

export interface AlarmReminderItem {
  id: string;
  kind: 'alarm' | 'reminder';
  title: string;
  time: string;
  enabled: boolean;
}

export interface PluginItem {
  id: string;
  name: string;
  category: 'AI App Bridge' | 'Cloud Engine' | 'Screen Agent' | 'Offline Pack';
  mode: 'app-bridge' | 'cloud-v1' | 'local';
  provider: string;
  description: string;
  bridgeMethod: string;
  installed: boolean;
  active: boolean;
  freeTierLabel: string;
}

export interface SystemPermissionItem {
  id: string;
  androidPermission: string;
  label: string;
  purpose: string;
  granted: boolean;
  critical: boolean;
}

export interface ActionLogEntry {
  id: string;
  timestamp: string;
  source:
    | 'offline-voice'
    | 'wake-word'
    | 'screen-automation'
    | 'ai-bridge'
    | 'gemini-vision'
    | 'whatsapp-scheduler'
    | 'gmail-workspace'
    | 'non-api-tool';
  command: string;
  outcome: string;
  offline: boolean;
}

export interface VaultEntry {
  id: string;
  kind: 'note' | 'expense';
  title: string;
  amount?: number;
  createdAt: string;
}

export interface RecordedMacro {
  id: string;
  name: string;
  steps: string[];
  lastRunAt: string | null;
}

export interface ClipboardActionResult {
  kind: 'otp' | 'url' | 'phone' | 'text';
  extractedValue: string;
  suggestedAction: string;
}
