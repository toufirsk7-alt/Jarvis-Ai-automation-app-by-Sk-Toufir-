import test from 'node:test';
import assert from 'node:assert/strict';
import {
  WAKE_IDLE_TIMEOUT_MS,
  activateWakeSession,
  advanceWakeCountdown,
  createInitialWakeState,
  matchWakeWord,
} from './wakeWord';
import { executeOfflineCommand } from './offlineCommandEngine';
import { buildScreenAccessibilityTree, evaluateScreenAutomations } from './automationEngine';
import {
  analyzeClipboardContent,
  generateLocalWhatsAppReply,
  parseVoiceVaultEntry,
} from './nonApiFeatures';
import { resolveStableBridgeRoute, runBridgeSelfTest } from './bridgeRouter';
import {
  INITIAL_ALARMS,
  INITIAL_AUTOMATION_RULES,
  INITIAL_BRIDGE_STATE,
  INITIAL_DEVICE_STATE,
  INITIAL_NOTIFICATIONS,
  INITIAL_PLUGINS,
  INITIAL_WHATSAPP_AUTO_REPLIES,
} from './seedData';

test('matchWakeWord recognizes custom wake word Hey Guy plus Hey Arvis / Hey Jarvis', () => {
  const custom = matchWakeWord('Hey Guy open YouTube and play a song', 'Hey Guy');
  assert.equal(custom.matched, true);
  assert.equal(custom.matchedPhrase, 'hey guy');
  assert.equal(custom.strippedCommand, 'open YouTube and play a song');

  const exact = matchWakeWord('Hey Arvis');
  assert.equal(exact.matched, true);
  assert.equal(exact.matchedPhrase, 'hey arvis');
  assert.equal(exact.strippedCommand, '');

  const jarvis = matchWakeWord('Hey Jarvis open WhatsApp');
  assert.equal(jarvis.matched, true);
  assert.equal(jarvis.strippedCommand, 'open WhatsApp');

  const unrelated = matchWakeWord('what is the weather today', 'Hey Guy');
  assert.equal(unrelated.matched, false);
});

test('wake session auto-returns to standby no-action mode after 8 seconds of silence', () => {
  const initial = createInitialWakeState();
  assert.equal(initial.phase, 'standby');

  const active = activateWakeSession('hey guy', 1000);
  assert.equal(active.phase, 'active');
  assert.equal(active.remainingMs, WAKE_IDLE_TIMEOUT_MS);

  const mid = advanceWakeCountdown(active, 3500);
  assert.equal(mid.phase, 'active');
  assert.equal(mid.remainingMs, 4500);

  const expired = advanceWakeCountdown(mid, 4500);
  assert.equal(expired.phase, 'standby');
  assert.equal(expired.remainingMs, 0);
});

test('offline command engine executes compound YouTube song play and multilingual voice packs', () => {
  const nodes = buildScreenAccessibilityTree(INITIAL_DEVICE_STATE);

  const ytCompound = executeOfflineCommand('open youtube and play a song', {
    device: { ...INITIAL_DEVICE_STATE, activeApp: 'Launcher' },
    screenNodes: nodes,
    notifications: INITIAL_NOTIFICATIONS,
    alarms: INITIAL_ALARMS,
    voiceLanguage: 'en-IN',
  });
  assert.equal(ytCompound.handled, true);
  assert.equal(ytCompound.nextDevice.activeApp, 'YouTube');
  assert.equal(ytCompound.nextDevice.musicPlaying, true);

  const bnVol = executeOfflineCommand('volume barao', {
    device: INITIAL_DEVICE_STATE,
    screenNodes: nodes,
    notifications: INITIAL_NOTIFICATIONS,
    alarms: INITIAL_ALARMS,
    voiceLanguage: 'bn-IN',
  });
  assert.equal(bnVol.handled, true);
  assert.equal(bnVol.nextDevice.volume, 75);
  assert.ok(bnVol.spokenReply.includes('ভলিউম'));

  const hiVol = executeOfflineCommand('volume badhao', {
    device: INITIAL_DEVICE_STATE,
    screenNodes: nodes,
    notifications: INITIAL_NOTIFICATIONS,
    alarms: INITIAL_ALARMS,
    voiceLanguage: 'hi-IN',
  });
  assert.equal(hiVol.handled, true);
  assert.ok(hiVol.spokenReply.includes('आवाज़'));
});

test('auto YouTube Ad Skipper clicks Skip Ad accessibility node and increments count', () => {
  const deviceWithAd = {
    ...INITIAL_DEVICE_STATE,
    activeApp: 'YouTube',
    youtubeAdVisible: true,
    adsSkippedCount: 14,
  };
  const nodes = buildScreenAccessibilityTree(deviceWithAd);
  assert.ok(nodes.some((n) => n.label === 'Skip Ad' && n.clickable));

  const evaluation = evaluateScreenAutomations(deviceWithAd, nodes, INITIAL_AUTOMATION_RULES);
  assert.equal(evaluation.triggeredRuleId, 'rule-yt-ad-skip');
  assert.equal(evaluation.nextDevice.youtubeAdVisible, false);
  assert.equal(evaluation.nextDevice.adsSkippedCount, 15);
});

test('non-API utilities extract OTPs, parse voice expenses, and draft multilingual WhatsApp replies', () => {
  const otp = analyzeClipboardContent('Your verification OTP code is 492817 valid for 5 mins');
  assert.equal(otp.kind, 'otp');
  assert.equal(otp.extractedValue, '492817');

  const url = analyzeClipboardContent('Check https://github.com/toufirsk/jarvis');
  assert.equal(url.kind, 'url');

  const expense = parseVoiceVaultEntry('spent 250 on lunch', '13:10');
  assert.equal(expense?.kind, 'expense');
  assert.equal(expense?.amount, 250);
  assert.equal(expense?.title, 'lunch');

  const replyBn = generateLocalWhatsAppReply('Hello brother', 'Aarav', INITIAL_WHATSAPP_AUTO_REPLIES, 'bn-IN');
  assert.ok(replyBn.includes('Sk Toufir'));
});

test('offline system settings and Device Admin policy guard work deterministically', () => {
  const nodes = buildScreenAccessibilityTree(INITIAL_DEVICE_STATE);

  const timeoutRes = executeOfflineCommand('screen timeout 2 minutes', {
    device: INITIAL_DEVICE_STATE,
    screenNodes: nodes,
    notifications: INITIAL_NOTIFICATIONS,
    alarms: INITIAL_ALARMS,
  });
  assert.equal(timeoutRes.handled, true);
  assert.equal(timeoutRes.nextDevice.screenTimeoutSeconds, 120);

  const vibrateRes = executeOfflineCommand('vibrate mode', {
    device: timeoutRes.nextDevice,
    screenNodes: nodes,
    notifications: INITIAL_NOTIFICATIONS,
    alarms: INITIAL_ALARMS,
  });
  assert.equal(vibrateRes.nextDevice.ringerMode, 'vibrate');

  const blockedLock = executeOfflineCommand('lock screen', {
    device: { ...INITIAL_DEVICE_STATE, deviceAdminEnabled: false },
    screenNodes: nodes,
    notifications: INITIAL_NOTIFICATIONS,
    alarms: INITIAL_ALARMS,
  });
  assert.equal(blockedLock.actionType, 'device-admin-required');
  assert.equal(blockedLock.nextDevice.screenLocked, false);

  const okLock = executeOfflineCommand('lock screen', {
    device: { ...INITIAL_DEVICE_STATE, deviceAdminEnabled: true },
    screenNodes: nodes,
    notifications: INITIAL_NOTIFICATIONS,
    alarms: INITIAL_ALARMS,
  });
  assert.equal(okLock.actionType, 'device-admin-lock');
  assert.equal(okLock.nextDevice.screenLocked, true);
});

test('AI App Bridge routes reliably with auto-failover between ChatGPT and Gemini', () => {
  const chatGptPrimary = INITIAL_PLUGINS.map((p) =>
    p.mode === 'app-bridge'
      ? { ...p, active: p.id === 'plugin-chatgpt-bridge' }
      : p
  );

  const direct = resolveStableBridgeRoute('Summarize today tasks', chatGptPrimary, INITIAL_BRIDGE_STATE);
  assert.equal(direct.selectedBridge, 'ChatGPT');
  assert.equal(direct.usedFailover, false);

  const failover = resolveStableBridgeRoute(
    'Summarize today tasks',
    chatGptPrimary,
    { ...INITIAL_BRIDGE_STATE, chatGptConnected: false }
  );
  assert.equal(failover.selectedBridge, 'Google Gemini');
  assert.equal(failover.usedFailover, true);

  const check = runBridgeSelfTest('gemini', INITIAL_BRIDGE_STATE);
  assert.equal(check.ok, true);
});
