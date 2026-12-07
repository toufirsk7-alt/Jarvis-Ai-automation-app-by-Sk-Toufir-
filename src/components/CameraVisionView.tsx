import React, { useRef, useState } from 'react';
import { Camera, Search, Upload, Volume2, VideoOff } from 'lucide-react';
import { AiRoutingMode } from '../core/types';

interface CameraVisionViewProps {
  routingMode: AiRoutingMode;
  useUnifiedOllama: boolean;
  ollamaEndpoint: string;
  onSpeak: (text: string) => void;
  onLogVision: (question: string, summary: string, offline: boolean) => void;
}

interface SampleScene {
  id: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  defaultPrompt: string;
  offlineSummary: string;
}

const SAMPLE_SCENES: SampleScene[] = [
  {
    id: 'circuit',
    title: 'Arduino & ESP32 Breadboard',
    subtitle: 'Identify pins, resistor wiring, and diagnostics',
    imageUrl: '/src/assets/images/vision_circuit_board_1796491017149.jpg',
    defaultPrompt: 'Identify the microcontroller boards, LED wiring, and any pin connections visible in this workbench photo.',
    offlineSummary: 'Offline preview: Arduino Uno + ESP32 breadboard with green LED and current-limiting resistor detected locally.',
  },
  {
    id: 'label',
    title: 'Supplement Facts & Dosage Label',
    subtitle: 'Read nutrition label & usage instructions aloud',
    imageUrl: '/src/assets/images/vision_product_label_1796491017579.jpg',
    defaultPrompt: 'Read the serving size, key vitamins, and dosage directions from this bottle label.',
    offlineSummary: 'Offline preview: Supplement bottle Nutrition Facts panel and dosage instructions ready for Gemini OCR.',
  },
  {
    id: 'street',
    title: 'Street Sign & Transit Schedule',
    subtitle: 'Extract directions, bus routes, and next times',
    imageUrl: '/src/assets/images/vision_street_sign_1796491016482.jpg',
    defaultPrompt: 'Read the street names, bus stop number, and transit route times shown on the sign.',
    offlineSummary: 'Offline preview: Street sign (W Georgia St / S Howe St) and bus stop 50130 transit schedule frame.',
  },
];

export const CameraVisionView: React.FC<CameraVisionViewProps> = ({
  routingMode,
  useUnifiedOllama,
  ollamaEndpoint,
  onSpeak,
  onLogVision,
}) => {
  const [selectedScene, setSelectedScene] = useState<SampleScene>(SAMPLE_SCENES[0]);
  const [uploadedDataUrl, setUploadedDataUrl] = useState<string | null>(null);
  const [question, setQuestion] = useState(SAMPLE_SCENES[0].defaultPrompt);
  const [analysis, setAnalysis] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [loading, setLoading] = useState(false);

  const [cameraActive, setCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const activePreviewUrl = uploadedDataUrl || selectedScene.imageUrl;

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraActive(false);
  };

  const startCamera = async () => {
    setErrorMsg('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      streamRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 50);
    } catch {
      setErrorMsg('Camera permission unavailable in this browser session. Use a sample scene or upload an image below.');
    }
  };

  const captureCameraFrame = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth || 640;
    canvas.height = videoRef.current.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      setUploadedDataUrl(canvas.toDataURL('image/jpeg', 0.9));
      stopCamera();
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setUploadedDataUrl(reader.result);
        setAnalysis('');
        setErrorMsg('');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAnalyze = async () => {
    setErrorMsg('');
    if (routingMode === 'offline') {
      const offlineText = uploadedDataUrl
        ? 'Offline Mode is active. Local frame captured; switch to Cloud Server or Unified Ollama v1 to run visual search.'
        : selectedScene.offlineSummary;
      setAnalysis(offlineText);
      onSpeak(offlineText);
      onLogVision(question, offlineText, true);
      return;
    }

    setLoading(true);
    try {
      const payload = uploadedDataUrl
        ? {
            imageBase64: uploadedDataUrl,
            question,
            useUnifiedOllama,
            ollamaUrl: ollamaEndpoint,
          }
        : {
            imageUrl: selectedScene.imageUrl,
            question,
            useUnifiedOllama,
            ollamaUrl: ollamaEndpoint,
          };

      const res = await fetch('/api/vision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { analysis?: string; error?: string };

      if (!res.ok) {
        setErrorMsg(data.error || 'Visual search request failed.');
      } else if (data.analysis) {
        setAnalysis(data.analysis);
        onSpeak(data.analysis);
        onLogVision(question, data.analysis, false);
      }
    } catch {
      setErrorMsg('Network error reaching /api/vision.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left 7 columns: Camera / Preview Viewport + Question Bar */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7">
        <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h1 className="text-lg font-bold tracking-tight text-slate-900">Camera AI Visual Help &amp; Search</h1>
            <p className="text-xs text-slate-500">
              Live camera, photo upload, or scene preset for Gemini Vision OCR &amp; search
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {cameraActive ? (
              <>
                <button
                  type="button"
                  onClick={captureCameraFrame}
                  className="rounded-lg bg-sky-600 px-3 py-2 text-xs font-semibold text-white hover:bg-sky-700 whitespace-nowrap"
                >
                  Capture Frame
                </button>
                <button
                  type="button"
                  onClick={stopCamera}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <VideoOff className="h-3.5 w-3.5" />
                  <span>Stop</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={startCamera}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                <Camera className="h-3.5 w-3.5" />
                <span>Live Camera</span>
              </button>
            )}
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap">
              <Upload className="h-3.5 w-3.5" />
              <span>Upload Photo</span>
              <input type="file" accept="image/*" onChange={handleFileUpload} className="sr-only" />
            </label>
          </div>
        </div>

        {/* Viewport */}
        <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-slate-900 aspect-[4/3]">
          {cameraActive ? (
            <video ref={videoRef} autoPlay playsInline muted className="h-full w-full object-cover" />
          ) : (
            <img
              src={activePreviewUrl}
              alt={uploadedDataUrl ? 'Uploaded visual search frame' : selectedScene.title}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          )}
        </div>

        <div className="mt-4 space-y-2.5">
          <label htmlFor="vision-question-input" className="block text-xs font-semibold text-slate-700">
            Visual Search Question
          </label>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-stretch">
            <textarea
              id="vision-question-input"
              rows={2}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              className="flex-1 resize-none rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
            />
            <button
              type="button"
              onClick={handleAnalyze}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <Search className="h-4 w-4" />
              <span>{loading ? 'Analyzing...' : 'Analyze Scene'}</span>
            </button>
          </div>
        </div>

        {errorMsg && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
            {errorMsg}
          </div>
        )}

        {analysis && (
          <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">Visual AI Result</span>
              <button
                type="button"
                onClick={() => onSpeak(analysis)}
                className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:underline"
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>Speak Aloud</span>
              </button>
            </div>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-900" data-testid="vision-analysis-result">
              {analysis}
            </p>
          </div>
        )}
      </section>

      {/* Right 5 columns: Built-in Sample Scenes */}
      <aside className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5">
        <h2 className="text-base font-semibold text-slate-900">Sample Camera Scenes</h2>
        <p className="mt-1 text-xs text-slate-500">
          Select a real test frame for instant visual help, OCR reading, or electronics troubleshooting.
        </p>

        <div className="mt-4 space-y-3">
          {SAMPLE_SCENES.map((scene) => {
            const selected = !uploadedDataUrl && selectedScene.id === scene.id;
            return (
              <button
                key={scene.id}
                type="button"
                onClick={() => {
                  setUploadedDataUrl(null);
                  setSelectedScene(scene);
                  setQuestion(scene.defaultPrompt);
                  setAnalysis('');
                  setErrorMsg('');
                }}
                className={`flex w-full items-center gap-3.5 rounded-xl border p-3 text-left transition-colors ${
                  selected
                    ? 'border-sky-500 bg-sky-50/60'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <img
                  src={scene.imageUrl}
                  alt={scene.title}
                  referrerPolicy="no-referrer"
                  className="h-16 w-20 rounded-lg object-cover shrink-0 border border-slate-200"
                />
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900">{scene.title}</div>
                  <div className="mt-0.5 text-xs text-slate-500">{scene.subtitle}</div>
                </div>
              </button>
            );
          })}
        </div>
      </aside>
    </div>
  );
};
