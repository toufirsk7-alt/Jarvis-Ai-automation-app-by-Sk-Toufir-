import React, { useState } from 'react';
import {
  AlarmClock,
  Bell,
  Check,
  Mail,
  MessageSquare,
  Plus,
  RefreshCw,
  Send,
  Volume2,
} from 'lucide-react';
import {
  AlarmReminderItem,
  AppNotificationItem,
  ScheduledWhatsAppMessage,
  WhatsAppAutoReplyRule,
} from '../core/types';
import { GmailSummaryItem } from '../lib/googleAuth';

interface MessagesAlertsViewProps {
  scheduledMessages: ScheduledWhatsAppMessage[];
  autoReplyRules: WhatsAppAutoReplyRule[];
  notifications: AppNotificationItem[];
  alarms: AlarmReminderItem[];
  googleUserEmail: string | null;
  gmailMessages: GmailSummaryItem[];
  gmailLoading: boolean;
  gmailError: string;
  onGoogleSignIn: () => void;
  onRefreshGmail: () => void;
  onSendGmailWithConfirm: (to: string, subject: string, body: string) => Promise<void>;
  onScheduleWhatsApp: (msg: Omit<ScheduledWhatsAppMessage, 'id' | 'status' | 'createdAt'>) => void;
  onDispatchWhatsAppNow: (id: string) => void;
  onCancelWhatsApp: (id: string) => void;
  onAddAutoReplyRule: (rule: Omit<WhatsAppAutoReplyRule, 'id' | 'enabled'>) => void;
  onToggleAutoReplyRule: (id: string) => void;
  onTestWhatsAppAutoReply: (sender: string, text: string) => void;
  onDraftWhatsAppText: (topic: string) => Promise<string>;
  onReadAllNotifications: () => void;
  onMarkNotificationRead: (id: string) => void;
  onSimulateIncomingWhatsApp: () => void;
  onAddAlarm: (item: Omit<AlarmReminderItem, 'id' | 'enabled'>) => void;
  onToggleAlarm: (id: string) => void;
}

export const MessagesAlertsView: React.FC<MessagesAlertsViewProps> = ({
  scheduledMessages,
  autoReplyRules,
  notifications,
  alarms,
  googleUserEmail,
  gmailMessages,
  gmailLoading,
  gmailError,
  onGoogleSignIn,
  onRefreshGmail,
  onSendGmailWithConfirm,
  onScheduleWhatsApp,
  onDispatchWhatsAppNow,
  onCancelWhatsApp,
  onAddAutoReplyRule,
  onToggleAutoReplyRule,
  onTestWhatsAppAutoReply,
  onDraftWhatsAppText,
  onReadAllNotifications,
  onMarkNotificationRead,
  onSimulateIncomingWhatsApp,
  onAddAlarm,
  onToggleAlarm,
}) => {
  const [recipient, setRecipient] = useState('');
  const [phone, setPhone] = useState('');
  const [messageText, setMessageText] = useState('');
  const [scheduledTime, setScheduledTime] = useState('19:30');
  const [repeat, setRepeat] = useState<'once' | 'daily' | 'weekdays'>('once');
  const [draftTopic, setDraftTopic] = useState('');
  const [drafting, setDrafting] = useState(false);

  const [replyKeyword, setReplyKeyword] = useState('');
  const [replyTemplate, setReplyTemplate] = useState('');
  const [replyUseAi, setReplyUseAi] = useState(false);
  const [testIncomingSender, setTestIncomingSender] = useState('Aarav Patel');
  const [testIncomingText, setTestIncomingText] = useState('Hey, are you busy or at your location?');

  const [alarmTitle, setAlarmTitle] = useState('');
  const [alarmTime, setAlarmTime] = useState('07:30 AM');
  const [alarmKind, setAlarmKind] = useState<'alarm' | 'reminder'>('reminder');

  // Gmail compose & confirmation modal
  const [emailTo, setEmailTo] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [confirmGmailOpen, setConfirmGmailOpen] = useState(false);
  const [sendingGmail, setSendingGmail] = useState(false);

  const handleCreateSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipient.trim() || !messageText.trim()) return;
    onScheduleWhatsApp({
      recipient: recipient.trim(),
      phone: phone.trim() || '+91 98300 00000',
      message: messageText.trim(),
      scheduledTime,
      repeat,
    });
    setRecipient('');
    setPhone('');
    setMessageText('');
  };

  const handleAiDraft = async () => {
    const topic = draftTopic.trim() || messageText.trim() || 'Meeting update at 6 PM';
    setDrafting(true);
    try {
      const generated = await onDraftWhatsAppText(topic);
      setMessageText(generated);
    } finally {
      setDrafting(false);
    }
  };

  const handleAddAutoReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyKeyword.trim() || !replyTemplate.trim()) return;
    onAddAutoReplyRule({
      keyword: replyKeyword.trim(),
      replyText: replyTemplate.trim(),
      useAiReply: replyUseAi,
    });
    setReplyKeyword('');
    setReplyTemplate('');
  };

  const handleCreateAlarm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!alarmTitle.trim()) return;
    onAddAlarm({
      kind: alarmKind,
      title: alarmTitle.trim(),
      time: alarmTime.trim() || '08:00 AM',
    });
    setAlarmTitle('');
  };

  const handleConfirmSendEmail = async () => {
    setSendingGmail(true);
    try {
      await onSendGmailWithConfirm(emailTo.trim(), emailSubject.trim(), emailBody.trim());
      setEmailTo('');
      setEmailSubject('');
      setEmailBody('');
      setConfirmGmailOpen(false);
    } finally {
      setSendingGmail(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left 6 cols: WhatsApp AI Text, Scheduled Dispatcher & Auto-Reply */}
        <div className="space-y-6 lg:col-span-6">
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-emerald-700" />
                <h1 className="text-lg font-bold text-slate-900">WhatsApp AI Text &amp; Scheduled Dispatcher</h1>
              </div>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {scheduledMessages.filter((m) => m.status === 'scheduled').length} queued
              </span>
            </div>

            <form onSubmit={handleCreateSchedule} className="mt-4 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="wa-recipient" className="block text-xs font-medium text-slate-700">Contact / Group</label>
                  <input
                    id="wa-recipient"
                    type="text"
                    required
                    value={recipient}
                    onChange={(e) => setRecipient(e.target.value)}
                    placeholder="e.g., Aarav Patel"
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                  />
                </div>
                <div>
                  <label htmlFor="wa-phone" className="block text-xs font-medium text-slate-700">Phone Number</label>
                  <input
                    id="wa-phone"
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98300 11223"
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  aria-label="Draft topic for AI text"
                  value={draftTopic}
                  onChange={(e) => setDraftTopic(e.target.value)}
                  placeholder="Topic for AI/Offline draft (e.g., Running 15 mins late)"
                  className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900"
                />
                <button
                  type="button"
                  onClick={handleAiDraft}
                  disabled={drafting}
                  className="rounded-lg border border-sky-300 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-800 hover:bg-sky-100 whitespace-nowrap"
                >
                  {drafting ? 'Drafting...' : 'Auto-Draft Text'}
                </button>
              </div>

              <div>
                <label htmlFor="wa-message" className="block text-xs font-medium text-slate-700">WhatsApp Message</label>
                <textarea
                  id="wa-message"
                  required
                  rows={2}
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  placeholder="Write or auto-draft message to send at scheduled time..."
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                />
              </div>

              <div className="flex flex-wrap items-end justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div>
                    <label htmlFor="wa-time" className="block text-xs font-medium text-slate-700">Time</label>
                    <input
                      id="wa-time"
                      type="time"
                      value={scheduledTime}
                      onChange={(e) => setScheduledTime(e.target.value)}
                      className="mt-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono text-slate-900"
                    />
                  </div>
                  <div>
                    <label htmlFor="wa-repeat" className="block text-xs font-medium text-slate-700">Repeat</label>
                    <select
                      id="wa-repeat"
                      value={repeat}
                      onChange={(e) => setRepeat(e.target.value as 'once' | 'daily' | 'weekdays')}
                      className="mt-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                    >
                      <option value="once">Once</option>
                      <option value="daily">Daily</option>
                      <option value="weekdays">Weekdays</option>
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Schedule WhatsApp</span>
                </button>
              </div>
            </form>

            <div className="mt-5 divide-y divide-slate-100">
              {scheduledMessages.map((item) => (
                <div key={item.id} className="py-3.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-semibold text-slate-900">
                      {item.recipient} <span className="font-normal text-slate-500">· {item.phone}</span>
                    </div>
                    <span
                      className={`font-mono font-medium ${
                        item.status === 'sent'
                          ? 'text-emerald-700'
                          : item.status === 'cancelled'
                          ? 'text-slate-400'
                          : 'text-sky-700'
                      }`}
                    >
                      {item.status.toUpperCase()} · {item.scheduledTime} ({item.repeat})
                    </span>
                  </div>
                  <p className="mt-1 text-slate-700">{item.message}</p>
                  {item.status === 'scheduled' && (
                    <div className="mt-2 flex gap-2">
                      <button
                        type="button"
                        onClick={() => onDispatchWhatsAppNow(item.id)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 hover:bg-slate-50"
                      >
                        <Send className="h-3 w-3" />
                        <span>Send Now</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onCancelWhatsApp(item.id)}
                        className="rounded-md px-2.5 py-1 text-xs font-medium text-slate-500 hover:text-red-700"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* WhatsApp Auto-Reply Rules */}
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-base font-bold text-slate-900">WhatsApp Auto-Reply &amp; AI Reply Rules</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Automatically replies to incoming WhatsApp notifications using offline keyword templates or active AI engine.
            </p>

            <form onSubmit={handleAddAutoReply} className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-12">
              <input
                type="text"
                aria-label="Trigger keyword"
                required
                value={replyKeyword}
                onChange={(e) => setReplyKeyword(e.target.value)}
                placeholder="Keyword (e.g. meeting)"
                className="sm:col-span-4 rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900"
              />
              <input
                type="text"
                aria-label="Auto reply text"
                required
                value={replyTemplate}
                onChange={(e) => setReplyTemplate(e.target.value)}
                placeholder="Auto-reply text..."
                className="sm:col-span-6 rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900"
              />
              <button
                type="submit"
                className="sm:col-span-2 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white"
              >
                Add
              </button>
              <label className="sm:col-span-12 inline-flex items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={replyUseAi}
                  onChange={(e) => setReplyUseAi(e.target.checked)}
                />
                <span>Enhance reply using active AI / Ollama Cloud v1 when online</span>
              </label>
            </form>

            <div className="mt-4 divide-y divide-slate-100">
              {autoReplyRules.map((r) => (
                <div key={r.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                  <div>
                    <div className="font-semibold text-slate-900">
                      Keyword: &ldquo;{r.keyword}&rdquo;{' '}
                      <span className="font-normal text-slate-500">
                        · {r.useAiReply ? 'AI Enhanced' : 'Offline Template'}
                      </span>
                    </div>
                    <div className="text-slate-600">{r.replyText}</div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={r.enabled}
                    aria-label={`Toggle WhatsApp rule ${r.keyword}`}
                    onClick={() => onToggleAutoReplyRule(r.id)}
                    className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                      r.enabled ? 'bg-sky-600' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                        r.enabled ? 'translate-x-4.5' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              ))}
            </div>

            {/* Live Auto-Reply Simulator */}
            <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3">
              <div className="text-xs font-semibold text-slate-700">Test Incoming WhatsApp Auto-Reply</div>
              <div className="mt-2 flex flex-wrap gap-2">
                <input
                  type="text"
                  aria-label="Test sender"
                  value={testIncomingSender}
                  onChange={(e) => setTestIncomingSender(e.target.value)}
                  className="w-32 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                />
                <input
                  type="text"
                  aria-label="Test incoming WhatsApp message"
                  value={testIncomingText}
                  onChange={(e) => setTestIncomingText(e.target.value)}
                  className="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                />
                <button
                  type="button"
                  onClick={() => onTestWhatsAppAutoReply(testIncomingSender, testIncomingText)}
                  className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                >
                  Simulate Auto-Reply
                </button>
              </div>
            </div>
          </section>
        </div>

        {/* Right 6 cols: Notification Access Reader, Connected Gmail Workspace, Alarms & Reminders */}
        <div className="space-y-6 lg:col-span-6">
          {/* Connected Gmail Workspace Card */}
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-sky-700" />
                <h2 className="text-lg font-bold text-slate-900">Google &amp; Gmail Workspace Bridge</h2>
              </div>

              {googleUserEmail ? (
                <button
                  type="button"
                  onClick={onRefreshGmail}
                  disabled={gmailLoading}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>{gmailLoading ? 'Syncing...' : 'Refresh Inbox'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onGoogleSignIn}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                >
                  <svg viewBox="0 0 48 48" className="h-4 w-4" aria-hidden="true">
                    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                  </svg>
                  <span>Sign in with Google</span>
                </button>
              )}
            </div>

            {gmailError && (
              <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                {gmailError}
              </div>
            )}

            {googleUserEmail ? (
              <div className="mt-4 space-y-4">
                <div className="text-xs text-slate-600">
                  Connected account: <strong className="text-slate-900">{googleUserEmail}</strong>
                </div>

                {gmailMessages.length > 0 ? (
                  <div className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-slate-50 px-3">
                    {gmailMessages.map((m) => (
                      <div key={m.id} className="py-2 text-xs">
                        <div className="font-semibold text-slate-900">{m.subject}</div>
                        <div className="text-[11px] text-slate-500">{m.from}</div>
                        <div className="mt-0.5 line-clamp-1 text-slate-600">{m.snippet}</div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">Click Refresh Inbox to load recent Gmail messages.</p>
                )}

                <div className="space-y-2 border-t border-slate-100 pt-3">
                  <div className="text-xs font-semibold text-slate-800">Send Email via Gmail</div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <input
                      type="email"
                      aria-label="Email recipient"
                      value={emailTo}
                      onChange={(e) => setEmailTo(e.target.value)}
                      placeholder="recipient@example.com"
                      className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      aria-label="Email subject"
                      value={emailSubject}
                      onChange={(e) => setEmailSubject(e.target.value)}
                      placeholder="Subject"
                      className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <textarea
                    rows={2}
                    aria-label="Email body"
                    value={emailBody}
                    onChange={(e) => setEmailBody(e.target.value)}
                    placeholder="Email message..."
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    disabled={!emailTo.trim() || !emailSubject.trim()}
                    onClick={() => setConfirmGmailOpen(true)}
                    className="rounded-lg bg-sky-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-50"
                  >
                    Review &amp; Send Email
                  </button>
                </div>
              </div>
            ) : (
              <p className="mt-3 text-xs text-slate-500">
                Sign in with your Google account to read your recent Gmail messages and send emails via Jarvis voice commands.
              </p>
            )}
          </section>

          {/* Notification Access Reader */}
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-sky-700" />
                <h2 className="text-lg font-bold text-slate-900">Notification Access Reader</h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onSimulateIncomingWhatsApp}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Simulate Alert
                </button>
                <button
                  type="button"
                  onClick={onReadAllNotifications}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  <span>Read Aloud (TTS)</span>
                </button>
              </div>
            </div>

            <div className="mt-3 divide-y divide-slate-100">
              {notifications.map((n) => (
                <div key={n.id} className="flex items-start justify-between gap-3 py-3 text-xs">
                  <div>
                    <div className="font-semibold text-slate-900">
                      {n.title}{' '}
                      <span className="font-normal text-slate-500">
                        · {n.timestamp} {n.unread ? '· Unread' : '· Read'}
                      </span>
                    </div>
                    <p className="mt-0.5 text-slate-700">{n.body}</p>
                  </div>
                  {n.unread && (
                    <button
                      type="button"
                      aria-label={`Mark ${n.title} as read`}
                      onClick={() => onMarkNotificationRead(n.id)}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-xs text-slate-600 hover:bg-slate-50 shrink-0"
                    >
                      <Check className="h-3 w-3" />
                      <span>Read</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* Alarms & Exact Reminders */}
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
              <AlarmClock className="h-4 w-4 text-amber-700" />
              <h2 className="text-lg font-bold text-slate-900">Alarms &amp; Exact Reminders</h2>
            </div>

            <form onSubmit={handleCreateAlarm} className="mt-4 flex flex-wrap gap-2">
              <select
                aria-label="Alarm or reminder type"
                value={alarmKind}
                onChange={(e) => setAlarmKind(e.target.value as 'alarm' | 'reminder')}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900"
              >
                <option value="reminder">Reminder</option>
                <option value="alarm">Alarm</option>
              </select>
              <input
                type="text"
                aria-label="Alarm or reminder title"
                required
                value={alarmTitle}
                onChange={(e) => setAlarmTitle(e.target.value)}
                placeholder="e.g., Call client or Take medicine"
                className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
              />
              <input
                type="text"
                aria-label="Alarm time"
                value={alarmTime}
                onChange={(e) => setAlarmTime(e.target.value)}
                className="w-24 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-mono text-slate-900"
              />
              <button
                type="submit"
                className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Add
              </button>
            </form>

            <div className="mt-4 divide-y divide-slate-100">
              {alarms.map((a) => (
                <div key={a.id} className="flex items-center justify-between py-2.5 text-xs">
                  <div>
                    <span className="font-semibold text-slate-900">{a.title}</span>
                    <span className="ml-2 font-mono tabular-nums text-slate-500">
                      {a.kind} · {a.time}
                    </span>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={a.enabled}
                    aria-label={`Toggle ${a.title}`}
                    onClick={() => onToggleAlarm(a.id)}
                    className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                      a.enabled ? 'bg-sky-600' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                        a.enabled ? 'translate-x-4.5' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* Explicit Confirmation Modal before sending Gmail (workspace-integration rule) */}
      {confirmGmailOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="gmail-confirm-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <h3 id="gmail-confirm-title" className="text-base font-bold text-slate-900">
              Confirm Sending Email
            </h3>
            <p className="mt-2 text-xs text-slate-600">
              Are you sure you want to send this email from <strong>{googleUserEmail}</strong>?
            </p>
            <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs space-y-1">
              <div><strong>To:</strong> {emailTo}</div>
              <div><strong>Subject:</strong> {emailSubject}</div>
              <div className="whitespace-pre-line text-slate-700">{emailBody}</div>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmGmailOpen(false)}
                className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={sendingGmail}
                onClick={() => void handleConfirmSendEmail()}
                className="rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-700"
              >
                {sendingGmail ? 'Sending...' : 'Confirm & Send'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
