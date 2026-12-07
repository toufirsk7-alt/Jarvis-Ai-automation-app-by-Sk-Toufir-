import React from 'react';
import { Mic, MicOff } from 'lucide-react';
import { WakeSessionState } from '../core/types';

export type AppTab = 'assistant' | 'vision' | 'automations' | 'messages' | 'plugins';

interface TopBarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  wakeState: WakeSessionState;
  customWakeWord: string;
  onToggleWakeListening: () => void;
}

const NAV_ITEMS: Array<{ id: AppTab; label: string }> = [
  { id: 'assistant', label: 'Assistant' },
  { id: 'vision', label: 'Camera Vision' },
  { id: 'automations', label: 'Automations' },
  { id: 'messages', label: 'Messages' },
  { id: 'plugins', label: 'Plugins & APK' },
];

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onSelectTab,
  wakeState,
  customWakeWord,
  onToggleWakeListening,
}) => {
  const isWakeActive = wakeState.phase === 'active';
  const remainingSeconds = (wakeState.remainingMs / 1000).toFixed(1);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1380px] items-center justify-between gap-8 px-4 py-3 sm:px-6">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('assistant')}
          className="text-left text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-600"
        >
          Jarvis Assistant
        </button>

        {/* Zone 2: 5 concise single-line navigation links */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative py-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-sky-600 ${
                  active
                    ? 'text-sky-700'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute inset-x-0 -bottom-[13px] h-0.5 bg-sky-600" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onToggleWakeListening}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
              isWakeActive
                ? 'bg-sky-600 text-white hover:bg-sky-700'
                : 'bg-slate-900 text-white hover:bg-slate-800'
            }`}
          >
            {isWakeActive ? <Mic className="h-3.5 w-3.5" aria-hidden="true" /> : <MicOff className="h-3.5 w-3.5" aria-hidden="true" />}
            <span className="tabular-nums">
              {isWakeActive ? `Listening ${remainingSeconds}s` : `Wake: ${customWakeWord}`}
            </span>
          </button>
        </div>
      </div>

      {/* Compact mobile navigation row */}
      <nav aria-label="Mobile navigation" className="flex md:hidden items-center gap-1 overflow-x-auto border-t border-slate-100 px-3 py-1.5">
        {NAV_ITEMS.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-sky-50 text-sky-700'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
