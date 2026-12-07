import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '15mb' }));

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function validateExternalEndpoint(rawUrl: string | undefined): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    const host = parsed.hostname.toLowerCase();
    // Prevent SSRF to cloud metadata or local internal hostnames
    if (
      host === '169.254.169.254' ||
      host === 'metadata.google.internal' ||
      host.startsWith('127.') ||
      host === 'localhost' ||
      host === '0.0.0.0'
    ) {
      return null;
    }
    return parsed.toString().replace(/\/+$/, '');
  } catch {
    return null;
  }
}

function extractReadableError(err: unknown): string {
  const raw = err instanceof Error ? err.message : 'Request failed.';
  try {
    const parsed = JSON.parse(raw) as { error?: { message?: string; code?: number } };
    if (parsed?.error?.message) {
      return parsed.error.message;
    }
  } catch {
    // Plain error message
  }
  return raw;
}

async function withTransientRetry<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '';
    if (msg.includes('503') || msg.includes('UNAVAILABLE')) {
      await new Promise((resolve) => setTimeout(resolve, 650));
      return await fn();
    }
    throw err;
  }
}

async function callOpenAiCompatibleEndpoint(params: {
  baseUrl: string;
  apiKey?: string;
  model: string;
  systemPrompt: string;
  userPrompt: string;
  imageBase64?: string;
  mimeType?: string;
}): Promise<string> {
  const endpoint = params.baseUrl.endsWith('/chat/completions')
    ? params.baseUrl
    : `${params.baseUrl}/chat/completions`;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (params.apiKey) {
    headers['Authorization'] = `Bearer ${params.apiKey}`;
  }

  const userContent = params.imageBase64
    ? [
        { type: 'text', text: params.userPrompt },
        {
          type: 'image_url',
          image_url: {
            url: `data:${params.mimeType || 'image/jpeg'};base64,${params.imageBase64}`,
          },
        },
      ]
    : params.userPrompt;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model: params.model,
      messages: [
        { role: 'system', content: params.systemPrompt },
        { role: 'user', content: userContent },
      ],
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Endpoint returned ${response.status}: ${body.slice(0, 180)}`);
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  return data.choices?.[0]?.message?.content?.trim() || 'Completed.';
}

app.get('/api/health', (_req, res) => {
  const ai = getGeminiClient();
  res.json({
    ok: true,
    owner: 'Sk Toufir',
    geminiConfigured: Boolean(ai),
    providers: {
      gemini: Boolean(ai),
      ollamaCloud: Boolean(process.env.OLLAMA_CLOUD_URL),
      ollamaCloudUrl: process.env.OLLAMA_CLOUD_URL || null,
      customServer: Boolean(process.env.CUSTOM_LLM_URL),
      customServerUrl: process.env.CUSTOM_LLM_URL || null,
    },
  });
});

app.post('/api/ai/chat', async (req, res) => {
  try {
    const {
      prompt,
      activeApp,
      activeBridge,
      screenNodes,
      engine = 'gemini',
      useUnifiedOllama = false,
      ollamaUrl,
      ollamaModel = 'llama3.3',
      customServerUrl,
      customModel = 'gpt-4o-mini',
      personalityPrompt,
      voiceLanguage = 'en-IN',
    } = req.body as {
      prompt?: string;
      activeApp?: string;
      activeBridge?: string;
      screenNodes?: Array<{ label: string; role: string; clickable: boolean }>;
      engine?: 'gemini' | 'ollama-cloud' | 'custom-server';
      useUnifiedOllama?: boolean;
      ollamaUrl?: string;
      ollamaModel?: string;
      customServerUrl?: string;
      customModel?: string;
      personalityPrompt?: string;
      voiceLanguage?: string;
    };

    if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
      return res.status(400).json({ error: 'Prompt is required.' });
    }

    const nodeSummary = Array.isArray(screenNodes)
      ? screenNodes.map((n) => `${n.role}:"${n.label}"${n.clickable ? ' (clickable)' : ''}`).join(', ')
      : 'none';

    const langInstruction =
      voiceLanguage === 'bn-IN'
        ? 'Reply naturally in Bengali (বাংলা) unless asked otherwise.'
        : voiceLanguage === 'hi-IN'
        ? 'Reply naturally in Hindi (हिन्दी) unless asked otherwise.'
        : 'Reply in clear, crisp English.';

    const systemInstruction = `You are Jarvis, an Android system assistant created by Sk Toufir.
Personality directive: ${personalityPrompt || 'Concise, practical, and hands-free ready.'}
Language directive: ${langInstruction}
Current active app: ${activeApp || 'Launcher'}.
Active AI Bridge plugin: ${activeBridge || 'Google & Gmail'}.
Visible screen accessibility nodes: ${nodeSummary}.
Respond in 2-4 crisp sentences suitable for spoken TTS output.`;

    const effectiveEngine = useUnifiedOllama ? 'ollama-cloud' : engine;

    if (effectiveEngine === 'ollama-cloud') {
      const targetUrl = validateExternalEndpoint(ollamaUrl || process.env.OLLAMA_CLOUD_URL);
      if (!targetUrl) {
        return res.status(400).json({
          error:
            'Provide a valid public Ollama Cloud v1 URL (e.g. https://ollama.com/v1 or your cloud tunnel) or set OLLAMA_CLOUD_URL on the server.',
        });
      }
      const reply = await callOpenAiCompatibleEndpoint({
        baseUrl: targetUrl,
        apiKey: process.env.OLLAMA_API_KEY,
        model: ollamaModel,
        systemPrompt: systemInstruction,
        userPrompt: prompt.trim(),
      });
      return res.json({ reply, model: `ollama/${ollamaModel}` });
    }

    if (effectiveEngine === 'custom-server') {
      const targetUrl = validateExternalEndpoint(customServerUrl || process.env.CUSTOM_LLM_URL);
      if (!targetUrl) {
        return res.status(400).json({
          error:
            'Provide a valid public Custom Server v1 URL or configure CUSTOM_LLM_URL in server environment secrets.',
        });
      }
      const reply = await callOpenAiCompatibleEndpoint({
        baseUrl: targetUrl,
        apiKey: process.env.CUSTOM_LLM_API_KEY,
        model: customModel,
        systemPrompt: systemInstruction,
        userPrompt: prompt.trim(),
      });
      return res.json({ reply, model: `custom/${customModel}` });
    }

    // Default: Gemini Server Engine
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error:
          'Gemini server credentials are not configured in Settings > Secrets. Switch to Offline Mode or Ollama Cloud v1.',
      });
    }

    const response = await withTransientRetry(() =>
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt.trim(),
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      })
    );

    return res.json({
      reply: response.text?.trim() || 'Task processed.',
      model: 'gemini-4-hydrogen',
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: extractReadableError(err) });
  }
});

app.post('/api/vision', async (req, res) => {
  try {
    const {
      imageBase64,
      mimeType,
      imageUrl,
      question,
      useUnifiedOllama = false,
      ollamaUrl,
      ollamaVisionModel = 'llama3.2-vision',
    } = req.body as {
      imageBase64?: string;
      mimeType?: string;
      imageUrl?: string;
      question?: string;
      useUnifiedOllama?: boolean;
      ollamaUrl?: string;
      ollamaVisionModel?: string;
    };

    let resolvedBase64 = imageBase64;
    let resolvedMime = mimeType || 'image/jpeg';

    if (!resolvedBase64 && imageUrl && imageUrl.startsWith('/src/assets/images/')) {
      const safeRel = path.normalize(imageUrl).replace(/^(\.\.[/\\])+/, '');
      const fullPath = path.join(__dirname, safeRel);
      if (!fullPath.startsWith(path.join(__dirname, 'src', 'assets', 'images')) || !fs.existsSync(fullPath)) {
        return res.status(404).json({ error: 'Sample scene image not found.' });
      }
      resolvedBase64 = fs.readFileSync(fullPath).toString('base64');
      resolvedMime = fullPath.endsWith('.png') ? 'image/png' : 'image/jpeg';
    }

    if (!resolvedBase64) {
      return res.status(400).json({ error: 'Provide either a captured/uploaded image or a sample scene.' });
    }

    const cleanBase64 = resolvedBase64.replace(/^data:[^;]+;base64,/, '');

    if (useUnifiedOllama) {
      const targetUrl = validateExternalEndpoint(ollamaUrl || process.env.OLLAMA_CLOUD_URL);
      if (!targetUrl) {
        return res.status(400).json({
          error: 'Unified Ollama Cloud v1 mode is enabled, but no valid Ollama Cloud URL is set.',
        });
      }
      const analysis = await callOpenAiCompatibleEndpoint({
        baseUrl: targetUrl,
        apiKey: process.env.OLLAMA_API_KEY,
        model: ollamaVisionModel,
        systemPrompt: 'You are Jarvis Camera Visual Search created by Sk Toufir.',
        userPrompt:
          question?.trim() ||
          'Analyze this camera scene, read visible labels, and suggest practical actions.',
        imageBase64: cleanBase64,
        mimeType: resolvedMime,
      });
      return res.json({ analysis, model: `ollama/${ollamaVisionModel}` });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'Gemini server credentials are not configured in Settings > Secrets.',
      });
    }

    const response = await withTransientRetry(() =>
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: resolvedMime,
                data: cleanBase64,
              },
            },
            {
              text:
                question?.trim() ||
                'Analyze this camera scene for Sk Toufir. Identify key objects, read any visible text/labels accurately, and provide practical next actions.',
            },
          ],
        },
        config: {
          systemInstruction:
            'You are Jarvis Camera Visual Search created by Sk Toufir. Be factual, read visible text verbatim when helpful, and keep answers concise and actionable.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      })
    );

    return res.json({
      analysis: response.text?.trim() || 'No visual details detected.',
      model: 'gemini-4-hydrogen',
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: extractReadableError(err) });
  }
});

const ANDROID_FILES_CATALOG = [
  {
    id: 'main-activity',
    title: 'MainActivity.kt',
    path: 'android-app/app/src/main/java/com/toufirsk/jarvis/MainActivity.kt',
    language: 'kotlin',
    summary: 'Main Android launcher screen with custom wake-word tester and one-tap permission setup.',
  },
  {
    id: 'floating-bubble',
    title: 'FloatingRainbowBubbleService.kt',
    path: 'android-app/app/src/main/java/com/toufirsk/jarvis/FloatingRainbowBubbleService.kt',
    language: 'kotlin',
    summary: 'SYSTEM_ALERT_WINDOW service rendering the Floating Rainbow Bubble on top of any app.',
  },
  {
    id: 'offline-spotter',
    title: 'OfflineKeywordSpotterService.kt',
    path: 'android-app/app/src/main/java/com/toufirsk/jarvis/OfflineKeywordSpotterService.kt',
    language: 'kotlin',
    summary: 'Foreground microphone service running lightweight offline keyword spotting independently of online LLMs.',
  },
  {
    id: 'wake-word',
    title: 'WakeWordEngine.kt',
    path: 'android-app/app/src/main/java/com/toufirsk/jarvis/WakeWordEngine.kt',
    language: 'kotlin',
    summary: 'Offline custom wake-word detector ("Hey Guy" / "Hey Arvis" / "Hey Jarvis") with strict 8,000ms timeout.',
  },
  {
    id: 'accessibility',
    title: 'JarvisAccessibilityService.kt',
    path: 'android-app/app/src/main/java/com/toufirsk/jarvis/JarvisAccessibilityService.kt',
    language: 'kotlin',
    summary: 'Reads live UI tree, auto-clicks YouTube "Skip Ad", automates song play, and bridges AI apps.',
  },
  {
    id: 'offline-router',
    title: 'OfflineActionRouter.kt',
    path: 'android-app/app/src/main/java/com/toufirsk/jarvis/OfflineActionRouter.kt',
    language: 'kotlin',
    summary: 'Zero-network deterministic voice router for apps, calls, media, volume, and Android TTS.',
  },
  {
    id: 'ollama-client',
    title: 'OllamaCloudClient.kt',
    path: 'android-app/app/src/main/java/com/toufirsk/jarvis/OllamaCloudClient.kt',
    language: 'kotlin',
    summary: 'Unified Ollama Cloud v1 /v1/chat/completions HTTP client for Android.',
  },
  {
    id: 'manifest',
    title: 'AndroidManifest.xml',
    path: 'android-app/app/src/main/AndroidManifest.xml',
    language: 'xml',
    summary: 'Declares Accessibility, NotificationListener, Overlay, Foreground Mic, Exact Alarms, Calls, and Autostart.',
  },
  {
    id: 'notification-listener',
    title: 'JarvisNotificationListener.kt',
    path: 'android-app/app/src/main/java/com/toufirsk/jarvis/JarvisNotificationListener.kt',
    language: 'kotlin',
    summary: 'Reads WhatsApp & system notifications aloud and dispatches Jarvis status alerts.',
  },
  {
    id: 'whatsapp-worker',
    title: 'WhatsAppSchedulerWorker.kt',
    path: 'android-app/app/src/main/java/com/toufirsk/jarvis/WhatsAppSchedulerWorker.kt',
    language: 'kotlin',
    summary: 'Exact-time AlarmManager + WorkManager worker for scheduled WhatsApp message dispatch.',
  },
  {
    id: 'ai-bridge',
    title: 'AiAppBridgePlugin.kt',
    path: 'android-app/app/src/main/java/com/toufirsk/jarvis/AiAppBridgePlugin.kt',
    language: 'kotlin',
    summary: 'No-API-Key plugin bridge connecting directly to Gemini, ChatGPT, and Claude apps.',
  },
  {
    id: 'device-admin',
    title: 'JarvisDeviceAdminReceiver.kt',
    path: 'android-app/app/src/main/java/com/toufirsk/jarvis/JarvisDeviceAdminReceiver.kt',
    language: 'kotlin',
    summary: 'Device Administrator receiver enabling instant voice lock-screen and deep Android policy control.',
  },
  {
    id: 'github-apk',
    title: 'build-apk.yml',
    path: '.github/workflows/build-apk.yml',
    language: 'yaml',
    summary: 'GitHub Actions workflow that builds and uploads a standalone signed .apk directly to GitHub Releases.',
  },
];

app.get('/api/android-files', (_req, res) => {
  const files = ANDROID_FILES_CATALOG.map((entry) => {
    const absPath = path.join(__dirname, entry.path);
    const content = fs.existsSync(absPath) ? fs.readFileSync(absPath, 'utf-8') : '';
    return {
      ...entry,
      content,
    };
  });
  res.json({ files });
});

app.get('/api/android-files/:id/download', (req, res) => {
  const entry = ANDROID_FILES_CATALOG.find((f) => f.id === req.params.id);
  if (!entry) {
    return res.status(404).json({ error: 'Source file not found.' });
  }
  const absPath = path.join(__dirname, entry.path);
  if (!fs.existsSync(absPath)) {
    return res.status(404).json({ error: 'File missing on disk.' });
  }
  res.setHeader('Content-Disposition', `attachment; filename="${entry.title}"`);
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  return res.send(fs.readFileSync(absPath, 'utf-8'));
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Jarvis AI Assistant running on http://localhost:${PORT}`);
  });
}

startServer();
