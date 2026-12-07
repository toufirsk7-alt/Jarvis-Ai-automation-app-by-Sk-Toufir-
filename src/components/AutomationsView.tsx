import React, { useState } from 'react';
import { Clipboard, Cpu, Play, Plus, Search, Shield, Tv, Wallet } from 'lucide-react';
import {
  AccessibilityNode,
  AutomationRule,
  DeviceState,
  RecordedMacro,
  VaultEntry,
} from '../core/types';
import { analyzeClipboardContent } from '../core/nonApiFeatures';

interface AutomationsViewProps {
  rules: AutomationRule[];
  device: DeviceState;
  screenNodes: AccessibilityNode[];
  macros: RecordedMacro[];
  vaultEntries: VaultEntry[];
  onToggleRule: (ruleId: string) => void;
  onRunRule: (ruleId: string) => void;
  onAddRule: (rule: Omit<AutomationRule, 'id' | 'runCount' | 'lastRunAt'>) => void;
  onSpawnYouTubeAd: () => void;
  onRunMacro: (macroId: string) => void;
  onAddVaultEntry: (kind: 'note' | 'expense', title: string, amount?: number) => void;
  onToggleFocusMode: () => void;
  onToggleDrivingMode: () => void;
  onBoostMemory: () => void;
}

type RuleFilter = 'all' | 'offline' | 'screen' | 'schedule';

export const AutomationsView: React.FC<AutomationsViewProps> = ({
  rules,
  device,
  screenNodes,
  macros,
  vaultEntries,
  onToggleRule,
  onRunRule,
  onAddRule,
  onSpawnYouTubeAd,
  onRunMacro,
  onAddVaultEntry,
  onToggleFocusMode,
  onToggleDrivingMode,
  onBoostMemory,
}) => {
  const [filter, setFilter] = useState<RuleFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showBuilder, setShowBuilder] = useState(false);

  const [newName, setNewName] = useState('');
  const [newTrigger, setNewTrigger] = useState('');
  const [newAction, setNewAction] = useState('');
  const [newOffline, setNewOffline] = useState(true);

  const [clipboardSample, setClipboardSample] = useState(
    'Your bank verification OTP is 839201 valid for 10 mins'
  );
  const clipboardAnalysis = analyzeClipboardContent(clipboardSample);

  const [vaultTitle, setVaultTitle] = useState('');
  const [vaultAmount, setVaultAmount] = useState('');

  const filteredRules = rules.filter((r) => {
    if (filter === 'offline' && !r.worksOffline) return false;
    if (filter === 'screen' && r.triggerType !== 'screen-node') return false;
    if (filter === 'schedule' && r.triggerType !== 'schedule') return false;
    if (
      searchQuery.trim() &&
      !`${r.name} ${r.triggerSummary} ${r.actionSummary} ${r.inspiration}`
        .toLowerCase()
        .includes(searchQuery.trim().toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  const handleCreateRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newTrigger.trim() || !newAction.trim()) return;
    onAddRule({
      name: newName.trim(),
      inspiration: 'MacroDroid',
      triggerType: 'screen-node',
      triggerSummary: newTrigger.trim(),
      actionSummary: newAction.trim(),
      enabled: true,
      worksOffline: newOffline,
    });
    setNewName('');
    setNewTrigger('');
    setNewAction('');
    setShowBuilder(false);
  };

  const handleAddVault = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vaultTitle.trim()) return;
    const numericAmount = vaultAmount.trim() ? Number(vaultAmount) : undefined;
    onAddVaultEntry(numericAmount ? 'expense' : 'note', vaultTitle.trim(), numericAmount);
    setVaultTitle('');
    setVaultAmount('');
  };

  return (
    <div className="space-y-6">
      {/* Header & Live Screen Watcher Bar */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              On-Screen &amp; Background System Automations
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              ZeroTap screen node tapping · MacroDroid system triggers · Manus 2.0 Pro multi-step tasks · 5 Non-API offline utilities
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onSpawnYouTubeAd}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
            >
              <Tv className="h-3.5 w-3.5 text-sky-700" />
              <span>Simulate YouTube Ad</span>
            </button>
            <button
              type="button"
              onClick={() => setShowBuilder((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-700 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>New Macro Rule</span>
            </button>
          </div>
        </div>

        {showBuilder && (
          <form onSubmit={handleCreateRule} className="mt-5 grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-3">
            <div>
              <label htmlFor="macro-name" className="block text-xs font-medium text-slate-700">Rule Name</label>
              <input
                id="macro-name"
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g., Auto Mute in Office"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
              />
            </div>
            <div>
              <label htmlFor="macro-trigger" className="block text-xs font-medium text-slate-700">Trigger Condition</label>
              <input
                id="macro-trigger"
                type="text"
                required
                value={newTrigger}
                onChange={(e) => setNewTrigger(e.target.value)}
                placeholder="e.g., Wi-Fi connects to Office_5G"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
              />
            </div>
            <div>
              <label htmlFor="macro-action" className="block text-xs font-medium text-slate-700">System Action</label>
              <input
                id="macro-action"
                type="text"
                required
                value={newAction}
                onChange={(e) => setNewAction(e.target.value)}
                placeholder="e.g., Enable DND and lower media volume"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
              />
            </div>
            <div className="sm:col-span-3 flex flex-wrap items-center justify-between gap-3 pt-1">
              <label className="inline-flex items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={newOffline}
                  onChange={(e) => setNewOffline(e.target.checked)}
                  className="rounded border-slate-300"
                />
                <span>Runs completely offline (Accessibility / System Intent)</span>
              </label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowBuilder(false)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  Save Rule
                </button>
              </div>
            </div>
          </form>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <div className="inline-flex rounded-lg bg-slate-100 p-1">
            {(
              [
                { id: 'all', label: `All (${rules.length})` },
                { id: 'offline', label: 'Offline Ready' },
                { id: 'screen', label: 'Screen & ZeroTap' },
                { id: 'schedule', label: 'Schedules' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                  filter === tab.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="search"
              aria-label="Search automation rules"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter macros, triggers, or ZeroTap rules..."
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-8 pr-3 text-xs text-slate-900 focus:border-sky-600 focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* 5 New Non-API Offline Features Suite */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="border-b border-slate-100 pb-3">
          <h2 className="text-base font-bold text-slate-900">5 Non-API Offline Phone Utilities</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Zero-internet tools running locally on device: Macro Recorder, Smart Clipboard, Focus &amp; Driving Modes, Expense &amp; Note Vault, and RAM Watchdog
          </p>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
          {/* 1. Macro Gesture & Routine Recorder */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="text-xs font-bold text-slate-900">1. Multi-Step Gesture Macro Player</div>
            <div className="mt-3 space-y-2.5">
              {macros.map((m) => (
                <div key={m.id} className="rounded-lg border border-slate-200 bg-white p-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900">{m.name}</span>
                    <button
                      type="button"
                      onClick={() => onRunMacro(m.id)}
                      className="rounded bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-slate-800"
                    >
                      Run
                    </button>
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500">{m.steps.join(' → ')}</div>
                </div>
              ))}
            </div>
          </div>

          {/* 2. Smart Clipboard OTP/URL Extractor + 3 & 5 System Mode Boosters */}
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                <Clipboard className="h-3.5 w-3.5 text-sky-700" />
                <span>2. Smart Clipboard (Zero-API OTP &amp; URL)</span>
              </div>
              <input
                type="text"
                aria-label="Clipboard inspector input"
                value={clipboardSample}
                onChange={(e) => setClipboardSample(e.target.value)}
                className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
              />
              <div className="mt-2 text-xs text-slate-700">
                Detected <strong className="font-mono uppercase">{clipboardAnalysis.kind}</strong>:{' '}
                <span className="font-mono text-sky-700">{clipboardAnalysis.extractedValue}</span>
                <div className="mt-0.5 text-[11px] text-slate-500">{clipboardAnalysis.suggestedAction}</div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                <Shield className="h-3.5 w-3.5 text-emerald-700" />
                <span>3 &amp; 5. Focus, Driving &amp; RAM Watchdog</span>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={onToggleFocusMode}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                    device.focusMode
                      ? 'bg-slate-900 text-white'
                      : 'border border-slate-300 bg-white text-slate-700'
                  }`}
                >
                  Focus Lock: {device.focusMode ? 'On' : 'Off'}
                </button>
                <button
                  type="button"
                  onClick={onToggleDrivingMode}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                    device.drivingMode
                      ? 'bg-sky-600 text-white'
                      : 'border border-slate-300 bg-white text-slate-700'
                  }`}
                >
                  Driving Mode: {device.drivingMode ? 'On' : 'Off'}
                </button>
                <button
                  type="button"
                  onClick={onBoostMemory}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100"
                >
                  <Cpu className="h-3.5 w-3.5" />
                  <span className="font-mono tabular-nums">Boost RAM ({device.ramFreedMb} MB freed)</span>
                </button>
              </div>
            </div>
          </div>

          {/* 4. Offline Voice Note & Expense Vault */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
              <Wallet className="h-3.5 w-3.5 text-amber-700" />
              <span>4. Offline Note &amp; Expense Vault</span>
            </div>
            <form onSubmit={handleAddVault} className="mt-2 flex gap-1.5">
              <input
                type="text"
                aria-label="Vault note or expense title"
                value={vaultTitle}
                onChange={(e) => setVaultTitle(e.target.value)}
                placeholder="Note or item..."
                className="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
              />
              <input
                type="number"
                aria-label="Expense amount"
                value={vaultAmount}
                onChange={(e) => setVaultAmount(e.target.value)}
                placeholder="₹"
                className="w-16 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-mono text-slate-900"
              />
              <button
                type="submit"
                className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white"
              >
                Save
              </button>
            </form>
            <div className="mt-3 max-h-36 space-y-1.5 overflow-y-auto">
              {vaultEntries.map((v) => (
                <div
                  key={v.id}
                  className="flex items-center justify-between rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                >
                  <span className="truncate font-medium text-slate-900">{v.title}</span>
                  <span className="ml-2 font-mono tabular-nums text-slate-600 shrink-0">
                    {v.kind === 'expense' && v.amount ? `₹${v.amount}` : 'Note'} · {v.createdAt}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Rules Grid + Live Accessibility Tree */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-8">
          {filteredRules.map((rule) => (
            <div
              key={rule.id}
              className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-900">
                  <span>{rule.name}</span>
                  <span className="text-xs font-normal text-slate-500">
                    · {rule.inspiration} · {rule.worksOffline ? 'Offline' : 'AI/Cloud'}
                  </span>
                </div>
                <div className="text-xs text-slate-600">
                  <strong className="font-medium text-slate-700">When:</strong> {rule.triggerSummary}
                </div>
                <div className="text-xs text-slate-600">
                  <strong className="font-medium text-slate-700">Do:</strong> {rule.actionSummary}
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <div className="text-right text-xs font-mono tabular-nums text-slate-500">
                  <div>{rule.runCount} runs</div>
                  <div>{rule.lastRunAt || 'Ready'}</div>
                </div>
                <button
                  type="button"
                  onClick={() => onRunRule(rule.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Play className="h-3 w-3" />
                  <span>Test</span>
                </button>
                <button
                  type="button"
                  role="switch"
                  aria-checked={rule.enabled}
                  aria-label={`Toggle ${rule.name}`}
                  onClick={() => onToggleRule(rule.id)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    rule.enabled ? 'bg-sky-600' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      rule.enabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>
          ))}
        </div>

        <aside className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-4 h-fit">
          <h2 className="text-sm font-semibold text-slate-900">
            Accessibility Screen Inspector ({device.activeApp})
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            YouTube ads skipped today:{' '}
            <strong className="font-mono tabular-nums text-slate-900">{device.adsSkippedCount}</strong>
          </p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-2 font-medium">Role</th>
                  <th className="py-2 pr-2 font-medium">Label</th>
                  <th className="py-2 text-right font-medium">Bounds</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {screenNodes.map((n) => (
                  <tr key={n.id}>
                    <td className="py-2 pr-2 font-mono text-sky-700">{n.role}</td>
                    <td className="py-2 pr-2 font-medium text-slate-900">{n.label}</td>
                    <td className="py-2 text-right font-mono tabular-nums text-slate-500">{n.bounds}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </aside>
      </div>
    </div>
  );
};
