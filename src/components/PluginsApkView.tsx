import React, { useEffect, useState } from 'react';
import { Download, FileCode2, Plug, ShieldCheck, UserCheck } from 'lucide-react';
import { CloudEngineChoice, PluginItem, SystemPermissionItem } from '../core/types';

interface AndroidFileEntry {
  id: string;
  title: string;
  path: string;
  language: string;
  summary: string;
  content: string;
}

interface HealthProviders {
  gemini: boolean;
  ollamaCloud: boolean;
  ollamaCloudUrl: string | null;
  customServer: boolean;
  customServerUrl: string | null;
}

interface PluginsApkViewProps {
  plugins: PluginItem[];
  permissions: SystemPermissionItem[];
  cloudEngine: CloudEngineChoice;
  onChangeCloudEngine: (engine: CloudEngineChoice) => void;
  useUnifiedOllama: boolean;
  onToggleUnifiedOllama: () => void;
  ollamaEndpoint: string;
  onChangeOllamaEndpoint: (url: string) => void;
  ollamaModel: string;
  onChangeOllamaModel: (model: string) => void;
  customServerUrl: string;
  onChangeCustomServerUrl: (url: string) => void;
  customModel: string;
  onChangeCustomModel: (model: string) => void;
  googleUserEmail: string | null;
  onGoogleSignIn: () => void;
  onGoogleSignOut: () => void;
  chatGptAccountConnected: boolean;
  chatGptAccountLabel: string;
  onConnectChatGptAccount: (emailOrHandle: string) => void;
  onTogglePluginInstall: (id: string) => void;
  onActivateBridgePlugin: (id: string) => void;
  onTogglePermission: (id: string) => void;
}

type SubSection = 'plugins' | 'permissions' | 'apk';

export const PluginsApkView: React.FC<PluginsApkViewProps> = ({
  plugins,
  permissions,
  cloudEngine,
  onChangeCloudEngine,
  useUnifiedOllama,
  onToggleUnifiedOllama,
  ollamaEndpoint,
  onChangeOllamaEndpoint,
  ollamaModel,
  onChangeOllamaModel,
  customServerUrl,
  onChangeCustomServerUrl,
  customModel,
  onChangeCustomModel,
  googleUserEmail,
  onGoogleSignIn,
  onGoogleSignOut,
  chatGptAccountConnected,
  chatGptAccountLabel,
  onConnectChatGptAccount,
  onTogglePluginInstall,
  onActivateBridgePlugin,
  onTogglePermission,
}) => {
  const [subTab, setSubTab] = useState<SubSection>('plugins');
  const [androidFiles, setAndroidFiles] = useState<AndroidFileEntry[]>([]);
  const [selectedFileId, setSelectedFileId] = useState<string>('floating-bubble');
  const [serverProviders, setServerProviders] = useState<HealthProviders | null>(null);
  const [chatGptInput, setChatGptInput] = useState(chatGptAccountLabel);

  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((d: { providers?: HealthProviders }) => {
        if (d.providers) setServerProviders(d.providers);
      })
      .catch(() => {});

    fetch('/api/android-files')
      .then((r) => r.json())
      .then((d: { files?: AndroidFileEntry[] }) => {
        if (d.files) setAndroidFiles(d.files);
      })
      .catch(() => {});
  }, []);

  const selectedFile = androidFiles.find((f) => f.id === selectedFileId) || androidFiles[0];

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              AI Engines, Account Bridges, Permissions &amp; Android APK
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              3 Cloud APIs (Gemini, Ollama Cloud v1, Custom Server) · Google/Gmail &amp; ChatGPT Account Bridges · System Permissions · Kotlin Source
            </p>
          </div>

          <div className="inline-flex rounded-lg bg-slate-100 p-1">
            {(
              [
                { id: 'plugins', label: 'AI Engines & Plugins' },
                { id: 'permissions', label: 'System Permissions' },
                { id: 'apk', label: 'Android APK & GitHub' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSubTab(item.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                  subTab === item.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {subTab === 'plugins' && (
        <div className="space-y-6">
          {/* 3 Server AI Engines + Unified Ollama Cloud v1 Mode */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  3 Server AI Engines (Gemini, Ollama Cloud v1 &amp; Custom Server)
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Choose any of the three configured backend engines, or enable single unified Ollama Cloud v1 for chat, vision, and WhatsApp drafting.
                </p>
              </div>
              <label className="inline-flex items-center gap-2 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-900">
                <input
                  type="checkbox"
                  checked={useUnifiedOllama}
                  onChange={onToggleUnifiedOllama}
                />
                <span>Use Only Ollama Cloud v1 API for Everything</span>
              </label>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              {/* Engine 1: Google Gemini */}
              <div
                className={`rounded-xl border p-4 ${
                  !useUnifiedOllama && cloudEngine === 'gemini'
                    ? 'border-sky-500 bg-sky-50/40'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-900">1. Google Gemini</span>
                  <span className="font-mono text-[11px] text-slate-600">
                    {serverProviders?.gemini ? 'Server Ready' : 'Secret Unset'}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-slate-600">
                  Server-side <code className="font-mono">gemini-4-hydrogen</code> for low-latency reasoning and Camera Vision.
                </p>
                <button
                  type="button"
                  disabled={useUnifiedOllama}
                  onClick={() => onChangeCloudEngine('gemini')}
                  className="mt-3 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
                >
                  {!useUnifiedOllama && cloudEngine === 'gemini' ? 'Active Engine' : 'Select Gemini'}
                </button>
              </div>

              {/* Engine 2: Ollama Cloud v1 */}
              <div
                className={`rounded-xl border p-4 ${
                  useUnifiedOllama || cloudEngine === 'ollama-cloud'
                    ? 'border-sky-500 bg-sky-50/40'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-900">2. Ollama Cloud v1</span>
                  <span className="font-mono text-[11px] text-slate-600">OpenAI v1</span>
                </div>
                <div className="mt-2 space-y-2">
                  <input
                    type="url"
                    aria-label="Ollama Cloud v1 Endpoint URL"
                    value={ollamaEndpoint}
                    onChange={(e) => onChangeOllamaEndpoint(e.target.value)}
                    placeholder="https://ollama.example.com/v1"
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono text-slate-900"
                  />
                  <input
                    type="text"
                    aria-label="Ollama model name"
                    value={ollamaModel}
                    onChange={(e) => onChangeOllamaModel(e.target.value)}
                    placeholder="llama3.3"
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono text-slate-900"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => onChangeCloudEngine('ollama-cloud')}
                  className="mt-3 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white"
                >
                  {useUnifiedOllama || cloudEngine === 'ollama-cloud' ? 'Active Engine' : 'Select Ollama v1'}
                </button>
              </div>

              {/* Engine 3: Custom Server Endpoint */}
              <div
                className={`rounded-xl border p-4 ${
                  !useUnifiedOllama && cloudEngine === 'custom-server'
                    ? 'border-sky-500 bg-sky-50/40'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-900">3. Custom Server API</span>
                  <span className="font-mono text-[11px] text-slate-600">vLLM / Groq / OpenAI</span>
                </div>
                <div className="mt-2 space-y-2">
                  <input
                    type="url"
                    aria-label="Custom Server Endpoint URL"
                    value={customServerUrl}
                    onChange={(e) => onChangeCustomServerUrl(e.target.value)}
                    placeholder="https://api.yourserver.com/v1"
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono text-slate-900"
                  />
                  <input
                    type="text"
                    aria-label="Custom Server model name"
                    value={customModel}
                    onChange={(e) => onChangeCustomModel(e.target.value)}
                    placeholder="gpt-4o-mini"
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono text-slate-900"
                  />
                </div>
                <button
                  type="button"
                  disabled={useUnifiedOllama}
                  onClick={() => onChangeCloudEngine('custom-server')}
                  className="mt-3 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
                >
                  {!useUnifiedOllama && cloudEngine === 'custom-server' ? 'Active Engine' : 'Select Custom Server'}
                </button>
              </div>
            </div>
          </section>

          {/* Google / Gmail & ChatGPT Account Sign-In Bridges */}
          <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <UserCheck className="h-4 w-4 text-sky-700" />
                  <span>Google &amp; Gmail Account Login</span>
                </div>
                <span className="text-xs font-semibold text-sky-700">
                  {googleUserEmail ? 'Signed In' : 'Not Connected'}
                </span>
              </div>
              <p className="mt-1.5 text-xs text-slate-600">
                Sign in with Google to authorize Gmail inbox reading, email sending, and native Google account linking.
              </p>
              <div className="mt-4">
                {googleUserEmail ? (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono text-slate-800">{googleUserEmail}</span>
                    <button
                      type="button"
                      onClick={onGoogleSignOut}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
                    >
                      Sign Out
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={onGoogleSignIn}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    <span>Sign in with Google</span>
                  </button>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <Plug className="h-4 w-4 text-emerald-700" />
                  <span>ChatGPT Account AI App Bridge</span>
                </div>
                <span className="text-xs font-semibold text-emerald-700">
                  {chatGptAccountConnected ? 'Linked' : 'Ready'}
                </span>
              </div>
              <p className="mt-1.5 text-xs text-slate-600">
                Links your phone&apos;s signed-in ChatGPT account (`com.openai.chatgpt`) to Jarvis AI App Bridge without requiring an OpenAI API key.
              </p>
              <div className="mt-4 flex gap-2">
                <input
                  type="text"
                  aria-label="ChatGPT account handle"
                  value={chatGptInput}
                  onChange={(e) => setChatGptInput(e.target.value)}
                  placeholder="toufirsk7@gmail.com"
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                />
                <button
                  type="button"
                  onClick={() => onConnectChatGptAccount(chatGptInput)}
                  className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  {chatGptAccountConnected ? 'Update Bridge' : 'Link Account'}
                </button>
              </div>
            </div>
          </section>

          {/* Plugin Store Cards */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {plugins.map((plugin) => (
              <div
                key={plugin.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                        <Plug className="h-4 w-4 text-sky-700 shrink-0" />
                        <span>{plugin.name}</span>
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500">
                        {plugin.category} · {plugin.provider} · {plugin.freeTierLabel}
                      </div>
                    </div>
                    <span
                      className={`text-xs font-semibold ${
                        plugin.active ? 'text-emerald-700' : plugin.installed ? 'text-sky-700' : 'text-slate-500'
                      }`}
                    >
                      {plugin.active ? 'Active' : plugin.installed ? 'Installed' : 'Available'}
                    </span>
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-slate-700">{plugin.description}</p>
                  <div className="mt-2 font-mono text-[11px] text-slate-500">{plugin.bridgeMethod}</div>
                </div>

                <div className="mt-4 flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => onTogglePluginInstall(plugin.id)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    {plugin.installed ? 'Uninstall' : 'Install Free'}
                  </button>
                  {plugin.installed && (
                    <button
                      type="button"
                      onClick={() => onActivateBridgePlugin(plugin.id)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                        plugin.active
                          ? 'bg-emerald-700 text-white'
                          : 'bg-sky-600 text-white hover:bg-sky-700'
                      }`}
                    >
                      {plugin.active ? 'Active Bridge' : 'Activate'}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'permissions' && (
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
            <ShieldCheck className="h-4 w-4 text-sky-700" />
            <h2 className="text-base font-semibold text-slate-900">
              Android Deep System Access &amp; Transparency Matrix ({permissions.length} Permissions)
            </h2>
          </div>

          <div className="mt-4 divide-y divide-slate-100">
            {permissions.map((perm) => (
              <div key={perm.id} className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="text-sm font-semibold text-slate-900">
                    {perm.label}
                    {perm.critical && (
                      <span className="ml-2 text-xs font-normal text-amber-700">· Core System Access</span>
                    )}
                  </div>
                  <div className="mt-0.5 font-mono text-[11px] text-slate-500">{perm.androidPermission}</div>
                  <p className="mt-1 text-xs text-slate-600">{perm.purpose}</p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={perm.granted}
                  aria-label={`Toggle ${perm.label}`}
                  onClick={() => onTogglePermission(perm.id)}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                    perm.granted ? 'bg-sky-600' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      perm.granted ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {subTab === 'apk' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <aside className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-4">
            <h2 className="text-base font-semibold text-slate-900">Android Project &amp; GitHub APK Workflow</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Push to GitHub on <code className="font-mono text-slate-900">main</code> to publish{' '}
              <code className="font-mono text-slate-900">Jarvis-Assistant-ToufirSk.apk</code> directly to Releases (standalone `.apk`, not zipped).
            </p>

            <div className="mt-4 space-y-1.5">
              {androidFiles.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setSelectedFileId(f.id)}
                  className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                    selectedFile?.id === f.id
                      ? 'border-sky-500 bg-sky-50 text-sky-900 font-semibold'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span className="truncate font-mono">{f.title}</span>
                  <FileCode2 className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                </button>
              ))}
            </div>
          </aside>

          <section className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-8">
            {selectedFile ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                  <div>
                    <div className="font-mono text-sm font-semibold text-slate-900">{selectedFile.path}</div>
                    <p className="mt-0.5 text-xs text-slate-500">{selectedFile.summary}</p>
                  </div>
                  <a
                    href={`/api/android-files/${selectedFile.id}/download`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Download {selectedFile.title}</span>
                  </a>
                </div>

                <pre className="mt-4 max-h-[540px] overflow-auto rounded-lg border border-slate-200 bg-slate-950 p-4 text-xs leading-relaxed text-slate-100 font-mono">
                  <code>{selectedFile.content}</code>
                </pre>
              </>
            ) : (
              <div className="py-12 text-center text-xs text-slate-500">Loading Android source files...</div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
