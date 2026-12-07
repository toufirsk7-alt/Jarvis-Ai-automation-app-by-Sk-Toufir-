import {
  ClipboardActionResult,
  VaultEntry,
  VoiceLanguagePack,
  WhatsAppAutoReplyRule,
} from './types';

/**
 * Non-API Feature 2: Smart Local Clipboard Inspector.
 * Detects 4-8 digit OTPs, URLs, or phone numbers offline with zero API calls.
 */
export function analyzeClipboardContent(rawText: string): ClipboardActionResult {
  const text = rawText.trim();
  if (!text) {
    return {
      kind: 'text',
      extractedValue: '',
      suggestedAction: 'Paste text, OTP, URL, or phone number to run local action.',
    };
  }

  const urlMatch = /https?:\/\/[^\s]+/i.exec(text);
  if (urlMatch) {
    return {
      kind: 'url',
      extractedValue: urlMatch[0],
      suggestedAction: `Open link safely in browser (${urlMatch[0]})`,
    };
  }

  const otpMatch = /\b(\d{4,8})\b/.exec(text);
  if (otpMatch && /(otp|code|verify|verification|pin)/i.test(text)) {
    return {
      kind: 'otp',
      extractedValue: otpMatch[1],
      suggestedAction: `ZeroTap autofill OTP ${otpMatch[1]} into active field`,
    };
  }

  const phoneMatch = /(\+?\d[\d\s-]{8,14}\d)/.exec(text);
  if (phoneMatch) {
    const cleanPhone = phoneMatch[1].replace(/\s+/g, '');
    return {
      kind: 'phone',
      extractedValue: cleanPhone,
      suggestedAction: `Dial or open WhatsApp chat with ${cleanPhone}`,
    };
  }

  return {
    kind: 'text',
    extractedValue: text,
    suggestedAction: 'Save to Offline Note Vault or speak aloud via Offline TTS',
  };
}

/**
 * Non-API Feature 4: Offline Voice Expense & Note Parser.
 */
export function parseVoiceVaultEntry(utterance: string, timestamp: string): VaultEntry | null {
  const spentMatch = /\b(?:spent|paid|expense)\s+(\d+(?:\.\d+)?)\s*(?:rs|rupees|inr|usd|\$)?\s*(?:on|for)?\s*(.+)$/i.exec(
    utterance.trim()
  );
  if (spentMatch) {
    return {
      id: `vault-${Date.now()}`,
      kind: 'expense',
      title: spentMatch[2].trim(),
      amount: Number(spentMatch[1]),
      createdAt: timestamp,
    };
  }

  const noteMatch = /^(?:note\s*(?:that)?|save\s*note|remember)\s+(.+)$/i.exec(utterance.trim());
  if (noteMatch) {
    return {
      id: `vault-${Date.now()}`,
      kind: 'note',
      title: noteMatch[1].trim(),
      createdAt: timestamp,
    };
  }
  return null;
}

/**
 * Offline / Non-API WhatsApp Auto-Reply Matcher (with Bengali, Hindi, and English templates).
 */
export function generateLocalWhatsAppReply(
  incomingText: string,
  sender: string,
  rules: WhatsAppAutoReplyRule[],
  lang: VoiceLanguagePack
): string {
  const lower = incomingText.toLowerCase();
  const matched = rules.find(
    (r) => r.enabled && lower.includes(r.keyword.toLowerCase())
  );
  if (matched) {
    return matched.replyText;
  }

  if (lang === 'bn-IN') {
    return `হ্যালো ${sender}, আমি এখন ব্যস্ত আছি। Sk Toufir-এর জার্ভিস অ্যাসিস্ট্যান্ট এই বার্তাটি পাঠিয়েছে, কিছুক্ষণের মধ্যেই উত্তর দিচ্ছি।`;
  }
  if (lang === 'hi-IN') {
    return `नमस्ते ${sender}, मैं अभी व्यस्त हूँ। Sk Toufir के जार्विस असिस्टेंट द्वारा यह संदेश भेजा गया है, मैं जल्द ही जवाब दूँगा।`;
  }
  return `Hi ${sender}, Sk Toufir is currently busy and will reply shortly. (Sent via Jarvis Offline Auto-Reply)`;
}
