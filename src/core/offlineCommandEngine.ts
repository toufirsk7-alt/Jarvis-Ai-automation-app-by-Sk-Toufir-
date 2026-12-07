import {
  AccessibilityNode,
  AlarmReminderItem,
  AppNotificationItem,
  DeviceState,
  VaultEntry,
  VoiceLanguagePack,
} from './types';
import { parseVoiceVaultEntry } from './nonApiFeatures';

export interface OfflineExecutionContext {
  device: DeviceState;
  screenNodes: AccessibilityNode[];
  notifications: AppNotificationItem[];
  alarms: AlarmReminderItem[];
  voiceLanguage?: VoiceLanguagePack;
}

export interface OfflineExecutionResult {
  handled: boolean;
  nextDevice: DeviceState;
  newAlarm?: AlarmReminderItem;
  newVaultEntry?: VaultEntry;
  clickedNodeId?: string;
  spokenReply: string;
  actionType: string;
}

const APP_MAP: Record<string, string> = {
  whatsapp: 'WhatsApp',
  youtube: 'YouTube',
  camera: 'Camera',
  settings: 'Settings',
  spotify: 'Spotify',
  music: 'Spotify',
  maps: 'Google Maps',
  phone: 'Phone',
  dialer: 'Phone',
  clock: 'Clock',
  alarm: 'Clock',
  messages: 'Messages',
  chrome: 'Chrome',
  browser: 'Chrome',
  gmail: 'Gmail',
  gemini: 'Google Gemini',
  chatgpt: 'ChatGPT',
  claude: 'Claude',
};

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function localized(
  lang: VoiceLanguagePack | undefined,
  en: string,
  bn: string,
  hi: string
): string {
  if (lang === 'bn-IN') return bn;
  if (lang === 'hi-IN') return hi;
  return en;
}

/**
 * Deterministic offline voice & screen command engine (zero network, zero API required).
 * Supports English, Bengali, and Hindi voice packs, compound multi-step commands
 * (e.g., "open youtube and play a song"), calls, media, system toggles, and notes.
 */
export function executeOfflineCommand(
  rawCommand: string,
  ctx: OfflineExecutionContext
): OfflineExecutionResult {
  const cmd = rawCommand.trim().toLowerCase();
  const lang = ctx.voiceLanguage || 'en-IN';
  let nextDevice: DeviceState = {
    ...ctx.device,
    activeCall: { ...ctx.device.activeCall },
  };

  if (!cmd) {
    return {
      handled: false,
      nextDevice,
      spokenReply: localized(
        lang,
        'No command detected.',
        'কোনো নির্দেশ পাওয়া যায়নি।',
        'कोई कमांड नहीं मिला।'
      ),
      actionType: 'none',
    };
  }

  // 0. Compound Multi-Step Command: "open youtube and play <song>" / "youtube kholo aur gaana chalao"
  const ytPlayMatch =
    /(?:open|launch|start)\s+youtube\s+(?:and\s+)?(?:play|search|watch)\s+(.+)$/i.exec(cmd) ||
    /youtube\s+(?:kholo|khulo)\s+(?:aur|ebong|and)?\s*(?:gaana|gaan|song)?\s*(?:chalao|play)?\s*(.*)$/i.exec(cmd);
  if (ytPlayMatch) {
    const rawSong = (ytPlayMatch[1] || '').trim();
    const songTitle =
      !rawSong || /^(a\s+song|song|music|gaan|gaana)$/i.test(rawSong)
        ? 'Kesariya — Arijit Singh (Official Audio)'
        : rawSong.replace(/\b\w/g, (c) => c.toUpperCase());

    nextDevice.activeApp = 'YouTube';
    nextDevice.activeYouTubeVideo = songTitle;
    nextDevice.musicPlaying = true;
    nextDevice.currentTrack = songTitle;
    nextDevice.currentArtist = 'YouTube Music Stream';
    nextDevice.screenScrollY = 0;

    return {
      handled: true,
      nextDevice,
      spokenReply: localized(
        lang,
        `Opened YouTube and started playing ${songTitle}.`,
        `YouTube খুলে "${songTitle}" চালানো হচ্ছে।`,
        `यूट्यूब खोलकर "${songTitle}" चलाया जा रहा है।`
      ),
      actionType: 'compound-youtube-play',
    };
  }

  const spotifyPlayMatch =
    /(?:open|launch)\s+(?:spotify|music)\s+(?:and\s+)?play\s+(.+)$/i.exec(cmd);
  if (spotifyPlayMatch) {
    const song = spotifyPlayMatch[1].trim().replace(/\b\w/g, (c) => c.toUpperCase());
    nextDevice.activeApp = 'Spotify';
    nextDevice.musicPlaying = true;
    nextDevice.currentTrack = song;
    return {
      handled: true,
      nextDevice,
      spokenReply: localized(
        lang,
        `Opened Spotify and playing ${song}.`,
        `Spotify খুলে "${song}" চালানো হচ্ছে।`,
        `स्पॉटिफ़ाई खोलकर "${song}" चलाया जा रहा है।`
      ),
      actionType: 'compound-spotify-play',
    };
  }

  // 1. Offline Voice Note & Expense Vault
  const vaultEntry = parseVoiceVaultEntry(rawCommand, new Date().toTimeString().slice(0, 5));
  if (vaultEntry) {
    return {
      handled: true,
      nextDevice,
      newVaultEntry: vaultEntry,
      spokenReply:
        vaultEntry.kind === 'expense'
          ? localized(
              lang,
              `Saved offline expense: ${vaultEntry.amount} on ${vaultEntry.title}.`,
              `অফলাইন খরচ সেভ হয়েছে: ${vaultEntry.title} (${vaultEntry.amount})।`,
              `ऑफ़लाइन खर्च सहेजा गया: ${vaultEntry.title} (${vaultEntry.amount})।`
            )
          : localized(
              lang,
              `Saved offline note: ${vaultEntry.title}.`,
              `অফলাইন নোট সেভ হয়েছে: ${vaultEntry.title}।`,
              `ऑफ़लाइन नोट सहेजा गया: ${vaultEntry.title}।`
            ),
      actionType: 'vault-save',
    };
  }

  // 2. Focus Mode & Driving Hands-Free Mode
  if (/\bdriving\s*mode\s*(on|enable)\b/i.test(cmd)) {
    nextDevice.drivingMode = true;
    nextDevice.activeCall.speakerOn = true;
    return {
      handled: true,
      nextDevice,
      spokenReply: localized(
        lang,
        'Driving hands-free mode enabled with speakerphone auto-routing.',
        'ড্রাইভিং হ্যান্ডস-ফ্রি মোড চালু হয়েছে।',
        'ड्राइविंग हैंड्स-फ़्री मोड चालू हो गया है।'
      ),
      actionType: 'driving-mode',
    };
  }
  if (/\bdriving\s*mode\s*(off|disable)\b/i.test(cmd)) {
    nextDevice.drivingMode = false;
    return {
      handled: true,
      nextDevice,
      spokenReply: 'Driving mode disabled.',
      actionType: 'driving-mode',
    };
  }
  if (/\bfocus\s*mode\s*(on|enable)\b/i.test(cmd)) {
    nextDevice.focusMode = true;
    nextDevice.dnd = true;
    return {
      handled: true,
      nextDevice,
      spokenReply: 'Focus mode enabled with Do Not Disturb.',
      actionType: 'focus-mode',
    };
  }
  if (/\bfocus\s*mode\s*(off|disable)\b/i.test(cmd)) {
    nextDevice.focusMode = false;
    nextDevice.dnd = false;
    return {
      handled: true,
      nextDevice,
      spokenReply: 'Focus mode disabled.',
      actionType: 'focus-mode',
    };
  }

  // 3. Auto / Manual YouTube Ad Skip or accessibility node tap
  if (/(skip\s*(?:the\s*)?(?:youtube\s*)?ad|skip\s*ads?|ad\s*skip\s*k(?:o|a)ro)/i.test(cmd)) {
    const adNode = ctx.screenNodes.find(
      (n) => n.clickable && (n.isAdControl || /skip\s*ads?/i.test(n.label))
    );
    if (adNode || nextDevice.youtubeAdVisible) {
      nextDevice.youtubeAdVisible = false;
      nextDevice.adsSkippedCount += 1;
      return {
        handled: true,
        nextDevice,
        clickedNodeId: adNode?.id,
        spokenReply: localized(
          lang,
          'Skipped YouTube ad via Accessibility click.',
          'YouTube বিজ্ঞাপন স্কিপ করা হয়েছে।',
          'यूट्यूब विज्ञापन स्किप कर दिया गया है।'
        ),
        actionType: 'accessibility-skip-ad',
      };
    }
    return {
      handled: true,
      nextDevice,
      spokenReply: 'No active Skip Ad button is currently visible on screen.',
      actionType: 'accessibility-check',
    };
  }

  const tapMatch = /^(?:tap|click|press)\s+(.+)$/i.exec(cmd);
  if (tapMatch) {
    const target = tapMatch[1].trim();
    const matchedNode = ctx.screenNodes.find(
      (n) => n.clickable && n.label.toLowerCase().includes(target)
    );
    if (matchedNode) {
      if (matchedNode.isAdControl) {
        nextDevice.youtubeAdVisible = false;
        nextDevice.adsSkippedCount += 1;
      }
      return {
        handled: true,
        nextDevice,
        clickedNodeId: matchedNode.id,
        spokenReply: `Tapped "${matchedNode.label}" on ${nextDevice.activeApp}.`,
        actionType: 'accessibility-tap',
      };
    }
    return {
      handled: true,
      nextDevice,
      spokenReply: `Could not find clickable node "${target}" on ${nextDevice.activeApp}.`,
      actionType: 'accessibility-miss',
    };
  }

  // 4. Navigation & Scroll
  if (/\bscroll\s*down\b/i.test(cmd)) {
    nextDevice.screenScrollY = clamp(nextDevice.screenScrollY + 240, 0, 1200);
    return {
      handled: true,
      nextDevice,
      spokenReply: 'Scrolled screen down.',
      actionType: 'accessibility-scroll',
    };
  }
  if (/\bscroll\s*up\b/i.test(cmd)) {
    nextDevice.screenScrollY = clamp(nextDevice.screenScrollY - 240, 0, 1200);
    return {
      handled: true,
      nextDevice,
      spokenReply: 'Scrolled screen up.',
      actionType: 'accessibility-scroll',
    };
  }
  if (/\b(go\s*home|home\s*screen)\b/i.test(cmd)) {
    nextDevice.activeApp = 'Launcher';
    nextDevice.screenScrollY = 0;
    return {
      handled: true,
      nextDevice,
      spokenReply: 'Returned to home screen.',
      actionType: 'global-home',
    };
  }
  if (/\b(go\s*back|back)\b/i.test(cmd) && cmd.split(/\s+/).length <= 3) {
    nextDevice.screenScrollY = 0;
    return {
      handled: true,
      nextDevice,
      spokenReply: 'Performed global Back action.',
      actionType: 'global-back',
    };
  }

  // 5. Open App (English + Bengali/Hindi "kholo" / "khulo")
  const openMatch =
    /^(?:open|launch|start)\s+(.+)$/i.exec(cmd) ||
    /^(.+?)\s+(?:kholo|khulo)$/i.exec(cmd);
  if (openMatch) {
    const requested = openMatch[1].trim();
    const mapped = Object.entries(APP_MAP).find(([k]) => requested.includes(k))?.[1];
    const appName = mapped ?? requested.replace(/\b\w/g, (c) => c.toUpperCase());
    nextDevice.activeApp = appName;
    nextDevice.screenScrollY = 0;
    return {
      handled: true,
      nextDevice,
      spokenReply: localized(
        lang,
        `Opening ${appName}.`,
        `${appName} খোলা হচ্ছে।`,
        `${appName} खोला जा रहा है।`
      ),
      actionType: 'launch-app',
    };
  }

  // 6. Calls & Speaker
  if (/\b(answer|pick\s*up)\s*(?:the\s*)?call\b/i.test(cmd)) {
    nextDevice.activeCall.status = 'in-call';
    return {
      handled: true,
      nextDevice,
      spokenReply: `Call answered with ${nextDevice.activeCall.contact || 'caller'}.`,
      actionType: 'call-answer',
    };
  }
  if (/\b(end|hang\s*up|reject|disconnect)\s*(?:the\s*)?call\b/i.test(cmd)) {
    nextDevice.activeCall = { contact: '', status: 'idle', speakerOn: false };
    return {
      handled: true,
      nextDevice,
      spokenReply: 'Call ended.',
      actionType: 'call-end',
    };
  }
  if (/\bspeaker\s*(?:on|enable)\b/i.test(cmd)) {
    nextDevice.activeCall.speakerOn = true;
    return {
      handled: true,
      nextDevice,
      spokenReply: 'Speakerphone enabled.',
      actionType: 'call-speaker',
    };
  }
  if (/\bspeaker\s*(?:off|disable)\b/i.test(cmd)) {
    nextDevice.activeCall.speakerOn = false;
    return {
      handled: true,
      nextDevice,
      spokenReply: 'Speakerphone disabled.',
      actionType: 'call-speaker',
    };
  }
  const callMatch = /^(?:call|dial|phone)\s+(.+)$/i.exec(cmd);
  if (callMatch) {
    const contact = callMatch[1].trim().replace(/\b\w/g, (c) => c.toUpperCase());
    nextDevice.activeApp = 'Phone';
    nextDevice.activeCall = {
      contact,
      status: 'in-call',
      speakerOn: nextDevice.drivingMode,
    };
    return {
      handled: true,
      nextDevice,
      spokenReply: localized(
        lang,
        `Calling ${contact} now.`,
        `${contact}-কে কল করা হচ্ছে।`,
        `${contact} को कॉल किया जा रहा है।`
      ),
      actionType: 'call-dial',
    };
  }

  // 7. Volume & Media Track Control (English + Bengali + Hindi)
  const setVolMatch = /\b(?:set\s*)?volume\s*(?:to\s*)?(\d{1,3})\b/i.exec(cmd);
  if (setVolMatch) {
    const level = clamp(Number(setVolMatch[1]), 0, 100);
    nextDevice.volume = level;
    nextDevice.muted = level === 0;
    return {
      handled: true,
      nextDevice,
      spokenReply: `Media volume set to ${level} percent.`,
      actionType: 'volume-set',
    };
  }
  if (/\b(volume\s*up|increase\s*volume|louder|volume\s*barao|volume\s*badhao)\b/i.test(cmd)) {
    nextDevice.volume = clamp(nextDevice.volume + 15, 0, 100);
    nextDevice.muted = false;
    return {
      handled: true,
      nextDevice,
      spokenReply: localized(
        lang,
        `Volume raised to ${nextDevice.volume} percent.`,
        `ভলিউম বাড়িয়ে ${nextDevice.volume} শতাংশ করা হয়েছে।`,
        `आवाज़ बढ़ाकर ${nextDevice.volume} प्रतिशत कर दी गई है।`
      ),
      actionType: 'volume-up',
    };
  }
  if (/\b(volume\s*down|decrease\s*volume|quieter|lower\s*volume|volume\s*komao|volume\s*kam\s*karo)\b/i.test(cmd)) {
    nextDevice.volume = clamp(nextDevice.volume - 15, 0, 100);
    nextDevice.muted = nextDevice.volume === 0;
    return {
      handled: true,
      nextDevice,
      spokenReply: localized(
        lang,
        `Volume lowered to ${nextDevice.volume} percent.`,
        `ভলিউম কমিয়ে ${nextDevice.volume} শতাংশ করা হয়েছে।`,
        `आवाज़ कम करके ${nextDevice.volume} प्रतिशत कर दी गई है।`
      ),
      actionType: 'volume-down',
    };
  }
  if (/\bunmute\b/i.test(cmd)) {
    nextDevice.muted = false;
    if (nextDevice.volume === 0) nextDevice.volume = 50;
    return {
      handled: true,
      nextDevice,
      spokenReply: `Audio unmuted at ${nextDevice.volume} percent.`,
      actionType: 'volume-unmute',
    };
  }
  if (/\bmute\b/i.test(cmd)) {
    nextDevice.muted = true;
    return {
      handled: true,
      nextDevice,
      spokenReply: 'Audio muted.',
      actionType: 'volume-mute',
    };
  }
  if (/\b(next\s*(?:track|song)|skip\s*(?:track|song))\b/i.test(cmd)) {
    nextDevice.musicPlaying = true;
    nextDevice.currentTrack =
      nextDevice.currentTrack === 'Midnight Telemetry' ? 'Solar Drift' : 'Midnight Telemetry';
    nextDevice.currentArtist =
      nextDevice.currentTrack === 'Solar Drift' ? 'Kairo Beats' : 'Nadia Synth';
    return {
      handled: true,
      nextDevice,
      spokenReply: `Playing next track: ${nextDevice.currentTrack}.`,
      actionType: 'media-next',
    };
  }
  if (/\b(previous\s*(?:track|song)|last\s*(?:track|song))\b/i.test(cmd)) {
    nextDevice.musicPlaying = true;
    nextDevice.currentTrack = 'Focus Horizon';
    nextDevice.currentArtist = 'Aether Acoustic';
    return {
      handled: true,
      nextDevice,
      spokenReply: `Playing previous track: ${nextDevice.currentTrack}.`,
      actionType: 'media-previous',
    };
  }
  if (/\b(pause|stop)\s*(?:music|audio|playback|track)?\b|\b(?:gaan\s*bondho|gaana\s*band)\b/i.test(cmd)) {
    nextDevice.musicPlaying = false;
    return {
      handled: true,
      nextDevice,
      spokenReply: localized(lang, 'Music paused.', 'গান থামানো হয়েছে।', 'गाना रोक दिया गया है।'),
      actionType: 'media-pause',
    };
  }
  if (/\b(play|resume)\s*(?:music|audio|playback|track|song)?\b|\b(?:gaan\s*chalao|gaana\s*chalao)\b/i.test(cmd)) {
    nextDevice.musicPlaying = true;
    return {
      handled: true,
      nextDevice,
      spokenReply: localized(
        lang,
        `Resuming ${nextDevice.currentTrack}.`,
        `${nextDevice.currentTrack} চালানো হচ্ছে।`,
        `${nextDevice.currentTrack} चलाया जा रहा है।`
      ),
      actionType: 'media-play',
    };
  }

  // 8. Modify System Settings & Device Admin Controls
  if (/\b(lock\s*(?:the\s*)?(?:screen|phone|device))\b/i.test(cmd)) {
    if (!nextDevice.deviceAdminEnabled) {
      return {
        handled: true,
        nextDevice,
        spokenReply:
          'Device Admin is currently disabled. Enable Device Administrator in System Controls or Plugins & APK to lock the screen.',
        actionType: 'device-admin-required',
      };
    }
    nextDevice.screenLocked = true;
    return {
      handled: true,
      nextDevice,
      spokenReply: localized(
        lang,
        'Screen locked immediately via Device Admin policy.',
        'ডিভাইস অ্যাডমিন দিয়ে স্ক্রিন লক করা হয়েছে।',
        'डिवाइस एडमिन द्वारा स्क्रीन लॉक कर दी गई है।'
      ),
      actionType: 'device-admin-lock',
    };
  }
  if (/\b(unlock\s*(?:the\s*)?(?:screen|phone|device))\b/i.test(cmd)) {
    nextDevice.screenLocked = false;
    return {
      handled: true,
      nextDevice,
      spokenReply: 'Screen unlocked and ready.',
      actionType: 'device-admin-unlock',
    };
  }
  if (/\bdevice\s*admin\s*(on|enable|activate)\b/i.test(cmd)) {
    nextDevice.deviceAdminEnabled = true;
    return {
      handled: true,
      nextDevice,
      spokenReply: 'Device Administrator integration enabled.',
      actionType: 'device-admin-toggle',
    };
  }
  if (/\bdevice\s*admin\s*(off|disable|deactivate)\b/i.test(cmd)) {
    nextDevice.deviceAdminEnabled = false;
    nextDevice.screenLocked = false;
    return {
      handled: true,
      nextDevice,
      spokenReply: 'Device Administrator integration disabled.',
      actionType: 'device-admin-toggle',
    };
  }
  if (/\bauto\s*-?\s*brightness\s*(on|enable)\b/i.test(cmd)) {
    nextDevice.autoBrightness = true;
    return {
      handled: true,
      nextDevice,
      spokenReply: 'Adaptive auto-brightness enabled in system settings.',
      actionType: 'system-auto-brightness',
    };
  }
  if (/\bauto\s*-?\s*brightness\s*(off|disable)\b/i.test(cmd)) {
    nextDevice.autoBrightness = false;
    return {
      handled: true,
      nextDevice,
      spokenReply: 'Adaptive auto-brightness disabled.',
      actionType: 'system-auto-brightness',
    };
  }
  if (/\bauto\s*-?\s*rotate\s*(on|enable)\b/i.test(cmd)) {
    nextDevice.autoRotate = true;
    return {
      handled: true,
      nextDevice,
      spokenReply: 'Screen auto-rotation turned on.',
      actionType: 'system-auto-rotate',
    };
  }
  if (/\bauto\s*-?\s*rotate\s*(off|disable)\b/i.test(cmd)) {
    nextDevice.autoRotate = false;
    return {
      handled: true,
      nextDevice,
      spokenReply: 'Screen auto-rotation locked to portrait.',
      actionType: 'system-auto-rotate',
    };
  }
  const timeoutMatch =
    /\b(?:screen\s*)?timeout\s*(?:to\s*)?(\d+)\s*(s|sec|seconds?|m|min|minutes?)?\b/i.exec(cmd);
  if (timeoutMatch) {
    const rawVal = Number(timeoutMatch[1]);
    const unit = (timeoutMatch[2] || 's').toLowerCase();
    const totalSec = unit.startsWith('m') ? rawVal * 60 : rawVal;
    const validTimeout: 30 | 60 | 120 | 300 =
      totalSec <= 30 ? 30 : totalSec <= 60 ? 60 : totalSec <= 120 ? 120 : 300;
    nextDevice.screenTimeoutSeconds = validTimeout;
    return {
      handled: true,
      nextDevice,
      spokenReply: `Screen sleep timeout modified to ${validTimeout} seconds.`,
      actionType: 'system-timeout',
    };
  }
  if (/\bsilent\s*mode\b|\bringer\s*silent\b/i.test(cmd)) {
    nextDevice.ringerMode = 'silent';
    nextDevice.dnd = true;
    return {
      handled: true,
      nextDevice,
      spokenReply: 'Phone ringer set to Silent mode.',
      actionType: 'system-ringer',
    };
  }
  if (/\bvibrate\s*mode\b|\bringer\s*vibrate\b/i.test(cmd)) {
    nextDevice.ringerMode = 'vibrate';
    nextDevice.dnd = false;
    return {
      handled: true,
      nextDevice,
      spokenReply: 'Phone ringer set to Vibrate mode.',
      actionType: 'system-ringer',
    };
  }
  if (/\b(normal\s*(?:mode|ringer)|ring\s*mode)\b/i.test(cmd)) {
    nextDevice.ringerMode = 'normal';
    nextDevice.dnd = false;
    return {
      handled: true,
      nextDevice,
      spokenReply: 'Phone ringer restored to Normal sound mode.',
      actionType: 'system-ringer',
    };
  }
  if (/\bwi-?fi\s*(on|enable)\b/i.test(cmd)) {
    nextDevice.wifi = true;
    return { handled: true, nextDevice, spokenReply: 'Wi-Fi turned on.', actionType: 'system-wifi' };
  }
  if (/\bwi-?fi\s*(off|disable)\b/i.test(cmd)) {
    nextDevice.wifi = false;
    return { handled: true, nextDevice, spokenReply: 'Wi-Fi turned off.', actionType: 'system-wifi' };
  }
  if (/\bbluetooth\s*(on|enable)\b/i.test(cmd)) {
    nextDevice.bluetooth = true;
    return { handled: true, nextDevice, spokenReply: 'Bluetooth turned on.', actionType: 'system-bluetooth' };
  }
  if (/\bbluetooth\s*(off|disable)\b/i.test(cmd)) {
    nextDevice.bluetooth = false;
    return { handled: true, nextDevice, spokenReply: 'Bluetooth turned off.', actionType: 'system-bluetooth' };
  }
  if (/\b(flashlight|torch)\s*(on|enable)\b/i.test(cmd)) {
    nextDevice.flashlight = true;
    return { handled: true, nextDevice, spokenReply: 'Flashlight turned on.', actionType: 'system-torch' };
  }
  if (/\b(flashlight|torch)\s*(off|disable)\b/i.test(cmd)) {
    nextDevice.flashlight = false;
    return { handled: true, nextDevice, spokenReply: 'Flashlight turned off.', actionType: 'system-torch' };
  }
  if (/\b(dnd|do\s*not\s*disturb)\s*(on|enable)\b/i.test(cmd)) {
    nextDevice.dnd = true;
    return { handled: true, nextDevice, spokenReply: 'Do Not Disturb enabled.', actionType: 'system-dnd' };
  }
  if (/\b(dnd|do\s*not\s*disturb)\s*(off|disable)\b/i.test(cmd)) {
    nextDevice.dnd = false;
    return { handled: true, nextDevice, spokenReply: 'Do Not Disturb disabled.', actionType: 'system-dnd' };
  }
  const brightMatch = /\bbrightness\s*(?:to\s*)?(\d{1,3})\b/i.exec(cmd);
  if (brightMatch) {
    nextDevice.autoBrightness = false;
    nextDevice.brightness = clamp(Number(brightMatch[1]), 5, 100);
    return {
      handled: true,
      nextDevice,
      spokenReply: `Screen brightness set to ${nextDevice.brightness} percent.`,
      actionType: 'system-brightness',
    };
  }

  // 9. Read WhatsApp / Notifications aloud offline
  if (/\bread\s*whatsapp\b/i.test(cmd)) {
    const wa = ctx.notifications.filter((n) => n.appName === 'WhatsApp');
    if (wa.length === 0) {
      return {
        handled: true,
        nextDevice,
        spokenReply: 'You have no unread WhatsApp notifications.',
        actionType: 'read-whatsapp',
      };
    }
    const summary = wa.map((n) => `${n.sender} says: ${n.body}`).join('. ');
    return {
      handled: true,
      nextDevice,
      spokenReply: `You have ${wa.length} WhatsApp alerts. ${summary}`,
      actionType: 'read-whatsapp',
    };
  }
  if (/\bread\s*notifications?\b/i.test(cmd)) {
    const unread = ctx.notifications.filter((n) => n.unread);
    if (unread.length === 0) {
      return {
        handled: true,
        nextDevice,
        spokenReply: 'All notifications are cleared.',
        actionType: 'read-notifications',
      };
    }
    const summary = unread
      .slice(0, 3)
      .map((n) => `${n.appName} from ${n.sender}: ${n.body}`)
      .join('. ');
    return {
      handled: true,
      nextDevice,
      spokenReply: `${unread.length} unread notifications. ${summary}`,
      actionType: 'read-notifications',
    };
  }

  // 10. Alarms & Reminders
  const alarmMatch = /\b(?:set\s*(?:an\s*)?alarm\s*(?:for|at)?\s*)(.+)$/i.exec(cmd);
  if (alarmMatch) {
    const timeLabel = alarmMatch[1].trim().toUpperCase();
    const newAlarm: AlarmReminderItem = {
      id: `al-${Date.now()}`,
      kind: 'alarm',
      title: `Voice Alarm (${timeLabel})`,
      time: timeLabel,
      enabled: true,
    };
    return {
      handled: true,
      nextDevice,
      newAlarm,
      spokenReply: `Alarm set for ${timeLabel}.`,
      actionType: 'set-alarm',
    };
  }
  const remindMatch = /\bremind\s*me\s*(?:to\s*)?(.+)$/i.exec(cmd);
  if (remindMatch) {
    const task = remindMatch[1].trim();
    const newAlarm: AlarmReminderItem = {
      id: `rm-${Date.now()}`,
      kind: 'reminder',
      title: task.charAt(0).toUpperCase() + task.slice(1),
      time: 'In 30m',
      enabled: true,
    };
    return {
      handled: true,
      nextDevice,
      newAlarm,
      spokenReply: `Reminder saved: ${newAlarm.title}.`,
      actionType: 'set-reminder',
    };
  }

  // 11. Read current screen summary offline
  if (/\b(read\s*screen|what\s*is\s*on\s*screen)\b/i.test(cmd)) {
    const labels = ctx.screenNodes.map((n) => n.label).slice(0, 4).join(', ');
    return {
      handled: true,
      nextDevice,
      spokenReply: `Active app is ${nextDevice.activeApp}. Visible controls: ${labels || 'none'}.`,
      actionType: 'read-screen',
    };
  }

  return {
    handled: false,
    nextDevice,
    spokenReply: `Offline engine did not match "${rawCommand}". Switch to AI App Bridge or Cloud Server for open-ended reasoning.`,
    actionType: 'unmatched',
  };
}
