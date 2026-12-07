import React, { useState } from 'react';
import { Mic, Send, Sparkles, X } from 'lucide-react';
import { UserProfileConfig, WakeSessionState } from '../core/types';

interface FloatingRainbowBubbleProps {
  profile: UserProfileConfig;
  wakeState: WakeSessionState;
  lastSpokenReply: string;
  onWakeBubble: () => void;
  onDismissBubblePanel: () => void;
  onRunCommand: (cmd: string) => void;
}

export const FloatingRainbowBubble: React.FC<FloatingRainbowBubbleProps> = ({
  profile,
  wakeState,
  lastSpokenReply,
  onWakeBubble,
  onDismissBubblePanel,
  onRunCommand,
}) => {
  const [quickText, setQuickText] = useState('');
  const [expanded, setExpanded] = useState(false);

  if (!profile.floatingBubbleEnabled) return null;

  const isAwake = wakeState.phase === 'active' || expanded;
  const secondsLeft = (wakeState.remainingMs / 1000).toFixed(1);

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickText.trim()) return;
    onRunCommand(quickText.trim());
    setQuickText('');
  };

  return (
    <div
      className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-2.5"
      data-testid="floating-rainbow-bubble-container"
    >
      {isAwake && (
        <div className="w-80 rounded-2xl border border-slate-200 bg-white/95 p-3.5 shadow-xl backdrop-blur-md">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
              <span
                className="inline-block h-3 w-3 rounded-full"
                style={{
                  background:
                    'conic-gradient(from 0deg, #ef4444, #f59e0b, #eab308, #22c55e, #06b6d4, #6366f1, #ec4899, #ef4444)',
                }}
                aria-hidden="true"
              />
              <span>
                {wakeState.phase === 'active'
                  ? `Awake · ${secondsLeft}s`
                  : `${profile.customWakeWord} Overlay`}
              </span>
            </div>
            <button
              type="button"
              aria-label="Collapse floating bubble"
              onClick={() => {
                setExpanded(false);
                onDismissBubblePanel();
              }}
              className="rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <p className="mt-2 line-clamp-2 text-xs text-slate-700">{lastSpokenReply}</p>

          <form onSubmit={handleQuickSubmit} className="mt-2.5 flex gap-1.5">
            <input
              type="text"
              aria-label="Floating bubble quick command"
              value={quickText}
              onChange={(e) => setQuickText(e.target.value)}
              placeholder={`Say "${profile.customWakeWord}" or type...`}
              className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900 focus:border-sky-600 focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Run bubble command"
              className="rounded-lg bg-slate-900 px-2.5 py-1.5 text-white hover:bg-slate-800"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>

          <div className="mt-2 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => onRunCommand('open youtube and play a song')}
              className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
            >
              YouTube + Song
            </button>
            <button
              type="button"
              onClick={() => onRunCommand('skip youtube ad')}
              className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
            >
              Skip Ad
            </button>
            <button
              type="button"
              onClick={() => onRunCommand('read whatsapp')}
              className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
            >
              Read WhatsApp
            </button>
          </div>
        </div>
      )}

      {/* Compact Floating Rainbow Bubble Trigger */}
      <button
        type="button"
        aria-label="Floating Rainbow Bubble"
        data-testid="floating-rainbow-bubble"
        onClick={() => {
          setExpanded((v) => !v);
          onWakeBubble();
        }}
        className="group relative flex h-14 w-14 items-center justify-center rounded-full p-[3px] shadow-lg transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
        style={{
          background:
            'conic-gradient(from 45deg, #ff3b30, #ff9500, #ffcc00, #34c759, #00c7be, #007aff, #af52de, #ff2d55, #ff3b30)',
        }}
      >
        <span className="flex h-full w-full items-center justify-center rounded-full bg-slate-950 text-white">
          {wakeState.phase === 'active' ? (
            <Mic className="h-5 w-5 text-sky-300" />
          ) : (
            <Sparkles className="h-5 w-5 text-white" />
          )}
        </span>
      </button>
    </div>
  );
};
