import { AccessibilityNode, AutomationRule, DeviceState } from './types';

export function buildScreenAccessibilityTree(device: DeviceState): AccessibilityNode[] {
  if (device.activeApp === 'YouTube') {
    const nodes: AccessibilityNode[] = [
      {
        id: 'yt-player',
        packageName: 'com.google.android.youtube',
        role: 'video',
        label: 'Android Accessibility & Automation Deep Dive (12:40)',
        bounds: '[0,120][1080,720]',
        clickable: true,
      },
      {
        id: 'yt-like',
        packageName: 'com.google.android.youtube',
        role: 'button',
        label: 'Like video',
        bounds: '[48,810][220,900]',
        clickable: true,
      },
      {
        id: 'yt-subscribe',
        packageName: 'com.google.android.youtube',
        role: 'button',
        label: 'Subscribe',
        bounds: '[780,740][1030,820]',
        clickable: true,
      },
    ];
    if (device.youtubeAdVisible) {
      nodes.unshift({
        id: 'yt-skip-ad',
        packageName: 'com.google.android.youtube',
        role: 'button',
        label: 'Skip Ad',
        bounds: '[790,590][1050,670]',
        clickable: true,
        isAdControl: true,
      });
    }
    return nodes;
  }

  if (device.activeApp === 'WhatsApp') {
    return [
      {
        id: 'wa-search',
        packageName: 'com.whatsapp',
        role: 'input',
        label: 'Search chats',
        bounds: '[32,140][1048,230]',
        clickable: true,
      },
      {
        id: 'wa-chat-1',
        packageName: 'com.whatsapp',
        role: 'list-item',
        label: 'Aarav Patel · Let us meet at 6 PM',
        bounds: '[0,260][1080,410]',
        clickable: true,
      },
      {
        id: 'wa-send',
        packageName: 'com.whatsapp',
        role: 'button',
        label: 'Send message',
        bounds: '[930,1980][1050,2100]',
        clickable: true,
      },
    ];
  }

  if (device.activeApp === 'Spotify') {
    return [
      {
        id: 'sp-track',
        packageName: 'com.spotify.music',
        role: 'text',
        label: `${device.currentTrack} — ${device.currentArtist}`,
        bounds: '[80,1200][1000,1320]',
        clickable: false,
      },
      {
        id: 'sp-play-pause',
        packageName: 'com.spotify.music',
        role: 'button',
        label: device.musicPlaying ? 'Pause' : 'Play',
        bounds: '[460,1520][620,1680]',
        clickable: true,
      },
      {
        id: 'sp-next',
        packageName: 'com.spotify.music',
        role: 'button',
        label: 'Next track',
        bounds: '[720,1540][840,1660]',
        clickable: true,
      },
    ];
  }

  return [
    {
      id: 'sys-app-title',
      packageName: 'com.jarvis.launcher',
      role: 'text',
      label: `${device.activeApp} Active Window`,
      bounds: '[40,120][1040,210]',
      clickable: false,
    },
    {
      id: 'sys-quick-wifi',
      packageName: 'com.android.systemui',
      role: 'toggle',
      label: `Wi-Fi ${device.wifi ? 'On' : 'Off'}`,
      bounds: '[40,240][510,360]',
      clickable: true,
    },
    {
      id: 'sys-quick-bt',
      packageName: 'com.android.systemui',
      role: 'toggle',
      label: `Bluetooth ${device.bluetooth ? 'On' : 'Off'}`,
      bounds: '[550,240][1040,360]',
      clickable: true,
    },
  ];
}

export interface ScreenAutomationEvaluation {
  triggeredRuleId: string | null;
  triggeredRuleName: string | null;
  nextDevice: DeviceState;
  actionSummary: string | null;
}

/**
 * Evaluates enabled screen-watching rules (e.g., Auto YouTube Ad Skipper, Low Battery Guard)
 * against the live accessibility node tree and device state.
 */
export function evaluateScreenAutomations(
  device: DeviceState,
  nodes: AccessibilityNode[],
  rules: AutomationRule[]
): ScreenAutomationEvaluation {
  const skipAdRule = rules.find((r) => r.id === 'rule-yt-ad-skip' && r.enabled);
  if (skipAdRule) {
    const adNode = nodes.find(
      (n) => n.clickable && (n.isAdControl || /\bskip\s*ads?\b/i.test(n.label))
    );
    if (adNode || (device.activeApp === 'YouTube' && device.youtubeAdVisible)) {
      return {
        triggeredRuleId: skipAdRule.id,
        triggeredRuleName: skipAdRule.name,
        nextDevice: {
          ...device,
          youtubeAdVisible: false,
          adsSkippedCount: device.adsSkippedCount + 1,
        },
        actionSummary: 'Accessibility node "Skip Ad" detected and clicked automatically.',
      };
    }
  }

  const batteryRule = rules.find((r) => r.id === 'rule-battery-guard' && r.enabled);
  if (batteryRule && device.batteryPercent <= 15 && device.brightness > 30) {
    return {
      triggeredRuleId: batteryRule.id,
      triggeredRuleName: batteryRule.name,
      nextDevice: {
        ...device,
        brightness: 25,
        bluetooth: false,
      },
      actionSummary: 'Battery <= 15%: dimmed brightness to 25% and turned off Bluetooth.',
    };
  }

  return {
    triggeredRuleId: null,
    triggeredRuleName: null,
    nextDevice: device,
    actionSummary: null,
  };
}
