'use client';

import { useRef, useState, useEffect, forwardRef, useImperativeHandle } from 'react';
import { ArrowUp, ImageIcon, X, PanelRight, PanelRightClose, AlertCircle, Save, Check, Loader2, Monitor, Smartphone, Copy } from 'lucide-react';
import { Textarea } from '@/components/ui/textarea';
import Image from 'next/image';
import { buildEditorScript } from './editorBridge';

export interface PromptPanelHandle {
  iframeRef: React.RefObject<HTMLIFrameElement | null>;
  sendCommand: (cmd: object) => void;
  loadHtml: (html: string) => void;
  exportHtml: () => void;
  copyHtml?: () => void;
  openInTab?: () => void;
}

interface PromptPanelProps {
  initialPrompt?: string;
  projectId?: string;
  showSidebar?: boolean;
  onToggleSidebar?: () => void;
  onGenerationStart?: () => void;
  onGenerationDone?: () => void;
  onProjectRenamed?: (name: string) => void;
  onSave?: (html: string) => Promise<void>;
  viewMode?: 'desktop' | 'mobile';
  onToggleViewMode?: (mode: 'desktop' | 'mobile') => void;
  showCode?: boolean;
  onCopyCode?: () => void;
  codeCopied?: boolean;
  onCloseCode?: () => void;
}

const STEPS = [
  'Analysing your prompt…',
  'Planning layout and components…',
  'Generating HTML structure…',
  'Applying styles and colours…',
  'Adding interactivity…',
  'Polishing final design…',
  'Almost there…',
];

function injectEditorScript(html: string): string {
  const script = buildEditorScript();
  if (html.includes('</body>')) return html.replace('</body>', `${script}</body>`);
  return html + script;
}

function slugToTitle(prompt: string): string {
  const trimmed = prompt.trim().slice(0, 40);
  const cut = trimmed.lastIndexOf(' ');
  return (cut > 10 ? trimmed.slice(0, cut) : trimmed) || 'Untitled Project';
}

async function fileToBase64(file: File): Promise<{ base64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      resolve({ base64: result.split(',')[1], mimeType: file.type });
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

const PromptPanel = forwardRef<PromptPanelHandle, PromptPanelProps>(
  ({ initialPrompt = '', projectId, showSidebar, onToggleSidebar, onGenerationStart, onGenerationDone, onProjectRenamed, onSave, viewMode = 'desktop', onToggleViewMode, showCode = false, onCopyCode, codeCopied = false, onCloseCode }, ref) => {
    const [prompt, setPrompt] = useState(initialPrompt);
    const [imageFiles, setImageFiles] = useState<File[]>([]);
    const [imagePreviews, setImagePreviews] = useState<string[]>([]);
    const [generating, setGenerating] = useState(false);
    const [stepIdx, setStepIdx] = useState(0);
    const [progress, setProgress] = useState(0);
    const [generatedHtml, setGeneratedHtml] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [hasUnsaved, setHasUnsaved] = useState(false);
    const [saving, setSaving] = useState(false);
    const [saveOk, setSaveOk] = useState(false);

    const fileInputRef = useRef<HTMLInputElement>(null);
    const iframeRef = useRef<HTMLIFrameElement>(null);
    const tickerRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const genCountRef = useRef(0);
    const abortRef = useRef<AbortController | null>(null);
    const rawHtmlRef = useRef<string | null>(null);
    const userTriggeredRef = useRef(false);

    useImperativeHandle(ref, () => ({
      iframeRef,
      sendCommand: (cmd: object) => {
        iframeRef.current?.contentWindow?.postMessage(cmd, '*');
      },
      loadHtml: (html: string) => {
        setGenerating(false);
        setError(null);
        setProgress(0);
        setHasUnsaved(false);
        setSaveOk(false);
        onCloseCode?.();
        if (html) {
          rawHtmlRef.current = html;
          setGeneratedHtml(injectEditorScript(html));
        } else {
          rawHtmlRef.current = null;
          setGeneratedHtml(null);
        }
      },
      exportHtml: () => {
        const html = rawHtmlRef.current;
        if (!html) return;
        triggerDownload(html);
      },
      copyHtml: () => {
        const html = rawHtmlRef.current;
        if (!html) return;
        navigator.clipboard.writeText(html).catch(() => {});
      },
      openInTab: () => {
        const html = rawHtmlRef.current;
        if (!html) return;
        const blob = new Blob([html], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        window.open(url, '_blank');
      },
    }));

    function triggerDownload(html: string) {
      const blob = new Blob([html], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'generated-website.html';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }

    useEffect(() => {
      function onMessage(e: MessageEvent) {
        if (!e.data?.type) return;
        if (e.data.type === 'HTML_UPDATED') {
          rawHtmlRef.current = e.data.html;
          setHasUnsaved(true);
          setSaveOk(false);
        }
      }
      window.addEventListener('message', onMessage);
      return () => window.removeEventListener('message', onMessage);
    }, []);

    useEffect(() => {
      if (initialPrompt.trim()) {
        userTriggeredRef.current = false;
        startGeneration(initialPrompt.trim(), []);
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const MAX_IMAGES = 3;

    function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
      const selected = Array.from(e.target.files ?? []);
      if (!selected.length) return;
      setImageFiles((prev) => {
        const merged = [...prev, ...selected].slice(0, MAX_IMAGES);
        setImagePreviews(merged.map((f) => URL.createObjectURL(f)));
        return merged;
      });
      if (fileInputRef.current) fileInputRef.current.value = '';
    }

    function removeImage(idx: number) {
      setImageFiles((prev) => {
        const next = prev.filter((_, i) => i !== idx);
        setImagePreviews(next.map((f) => URL.createObjectURL(f)));
        return next;
      });
    }

    function clearImages() {
      setImageFiles([]);
      setImagePreviews([]);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }

    function stopTicker() {
      if (tickerRef.current) { clearInterval(tickerRef.current); tickerRef.current = null; }
    }

    function startProgressTicker(onTick: (prog: number, step: number) => void) {
      stopTicker();
      let prog = 0;
      tickerRef.current = setInterval(() => {
        const gap = 90 - prog;
        const inc = Math.max(gap * 0.06 + Math.random() * 1.5, 0.3);
        prog = Math.min(prog + inc, 90);
        const step = Math.min(Math.floor((prog / 100) * STEPS.length), STEPS.length - 1);
        onTick(prog, step);
      }, 300);
    }

    async function startGeneration(text: string, imgFiles: File[]) {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      genCountRef.current += 1;
      const thisGen = genCountRef.current;

      setGenerating(true);
      setGeneratedHtml(null);
      rawHtmlRef.current = null;
      setError(null);
      setProgress(0);
      setStepIdx(0);
      setHasUnsaved(false);
      setSaveOk(false);
      onCloseCode?.();
      onGenerationStart?.();

      startProgressTicker((prog, step) => {
        if (genCountRef.current !== thisGen) return;
        setProgress(Math.round(prog));
        setStepIdx(step);
      });

      try {
        const images = imgFiles.length ? await Promise.all(imgFiles.map(fileToBase64)) : [];

        const res = await fetch('/api/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt: text, images }),
          signal: controller.signal,
        });
        const data = await res.json();
        if (!res.ok || data.error) throw new Error(data.error ?? 'Generation failed');
        if (genCountRef.current !== thisGen) return;

        stopTicker();
        setProgress(100);
        setStepIdx(STEPS.length - 1);

        if (projectId) {
          if (userTriggeredRef.current) {
            const name = slugToTitle(text);
            fetch(`/api/projects/${projectId}`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ name }),
            })
              .then((r) => r.json())
              .then((d) => { if (d.project) onProjectRenamed?.(d.project.name); })
              .catch(() => {});
          }
          fetch(`/api/projects/${projectId}/frame`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ html: data.html }),
          }).catch(() => {});
        }

        setTimeout(() => {
          if (genCountRef.current !== thisGen) return;
          rawHtmlRef.current = data.html;
          setGenerating(false);
          setGeneratedHtml(injectEditorScript(data.html));
          onGenerationDone?.();
        }, 400);

      } catch (err) {
        if ((err as Error).name === 'AbortError') return;
        if (genCountRef.current !== thisGen) return;
        stopTicker();
        setGenerating(false);
        setError(err instanceof Error ? err.message : 'Something went wrong');
      }
    }

    async function handleSave() {
      const html = rawHtmlRef.current;
      if (!html || saving) return;
      setSaving(true);
      try {
        await onSave?.(html);
        setHasUnsaved(false);
        setSaveOk(true);
        setTimeout(() => setSaveOk(false), 2000);
      } finally {
        setSaving(false);
      }
    }

    function handleSubmit() {
      const text = prompt.trim();
      if (!text || generating) return;
      setPrompt('');
      const filesToSend = [...imageFiles];
      clearImages();
      userTriggeredRef.current = true;
      startGeneration(text, filesToSend);
    }

    return (
      <div className="flex flex-col h-full">

        {/* Content area */}
        <div className="flex-1 overflow-hidden relative bg-gray-50">

          {/* Idle */}
          {!generating && !generatedHtml && !error && (
            <div className="flex flex-col items-center justify-center h-full text-center px-8">
              <div className="h-14 w-14 rounded-2xl bg-gray-100 flex items-center justify-center mb-4">
                <ArrowUp className="h-6 w-6 text-gray-400" />
              </div>
              <p className="text-sm font-medium text-gray-700 mb-1">Enter a prompt to get started</p>
              <p className="text-xs text-muted-foreground">Describe a full webpage or UI component and watch it come to life.</p>
            </div>
          )}

          {/* Error */}
          {!generating && error && (
            <div className="flex flex-col items-center justify-center h-full text-center px-8">
              <div className="h-14 w-14 rounded-2xl bg-red-50 flex items-center justify-center mb-4">
                <AlertCircle className="h-6 w-6 text-red-400" />
              </div>
              <p className="text-sm font-medium text-gray-700 mb-1">Generation failed</p>
              <p className="text-xs text-muted-foreground max-w-xs">{error}</p>
              <button
                onClick={() => startGeneration(prompt.trim() || 'Retry', [])}
                className="mt-4 px-4 h-8 rounded-lg bg-gray-900 text-white text-xs font-medium hover:bg-gray-800 transition-colors"
              >
                Try again
              </button>
            </div>
          )}

          {/* Generating */}
          {generating && (
            <div className="flex flex-col items-center justify-center h-full px-8">
              <div className="w-full max-w-sm">
                <div className="flex items-center justify-center gap-1.5 mb-6">
                  {[0, 1, 2].map((i) => (
                    <span key={i} className="h-2.5 w-2.5 rounded-full bg-gray-900 animate-bounce"
                      style={{ animationDelay: `${i * 0.18}s` }} />
                  ))}
                </div>
                <p className="text-sm font-medium text-gray-800 text-center mb-5 transition-all duration-300">
                  {STEPS[stepIdx]}
                </p>
                <div className="h-1.5 rounded-full bg-gray-200 overflow-hidden mb-2">
                  <div className="h-full rounded-full bg-gray-900"
                    style={{ width: `${progress}%`, transition: 'width 700ms cubic-bezier(0.4, 0, 0.2, 1)' }} />
                </div>
                <div className="flex items-center justify-between">
                  <p className="text-xs text-muted-foreground">{STEPS[stepIdx]}</p>
                  <p className="text-xs text-muted-foreground tabular-nums">{Math.round(progress)}%</p>
                </div>
              </div>
            </div>
          )}

          {/* Preview */}
          {!generating && generatedHtml && (
            <div className="relative w-full h-full flex flex-col">

              {/* Code viewer overlay */}
              {showCode && (
                <div className="absolute inset-0 z-10 flex flex-col" style={{ background: '#faf9f6' }}>
                  {/* Header */}
                  <div className="flex items-center justify-between px-4 py-2.5 border-b border-stone-200 bg-stone-50 shrink-0">
                    <div className="flex items-center gap-2">
                      <div className="flex gap-1.5">
                        <span className="h-3 w-3 rounded-full bg-red-400" />
                        <span className="h-3 w-3 rounded-full bg-yellow-400" />
                        <span className="h-3 w-3 rounded-full bg-green-400" />
                      </div>
                      <span className="text-xs font-mono text-stone-500">index.html</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={onCopyCode}
                        className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border transition-all ${
                          codeCopied
                            ? 'bg-green-100 text-green-700 border-green-200'
                            : 'bg-white text-stone-600 border-stone-200 hover:border-stone-400 hover:text-stone-900'
                        }`}
                      >
                        {codeCopied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                        {codeCopied ? 'Copied!' : 'Copy code'}
                      </button>
                      <button
                        onClick={onCloseCode}
                        className="text-stone-400 hover:text-stone-700 transition-colors p-1 rounded hover:bg-stone-200"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  {/* Code body */}
                  <pre className="flex-1 overflow-auto px-6 py-5 text-[13px] text-stone-700 font-mono leading-relaxed whitespace-pre-wrap wrap-break-word">
                    {rawHtmlRef.current ?? ''}
                  </pre>
                </div>
              )}

              {/* Preview top bar */}
              <div className="flex items-center justify-between px-3 py-2 border-b border-border bg-background shrink-0">
                <div className="flex items-center gap-2">
                  <div className="flex gap-1.5">
                    <span className="h-3 w-3 rounded-full bg-red-400" />
                    <span className="h-3 w-3 rounded-full bg-yellow-400" />
                    <span className="h-3 w-3 rounded-full bg-green-400" />
                  </div>
                  {/* Desktop / Mobile toggle — lives here in the top bar */}
                  <div className="flex items-center gap-0.5 bg-gray-100 rounded-md p-0.5">
                    <button
                      onClick={() => onToggleViewMode?.('desktop')}
                      title="Desktop view"
                      className={`flex items-center justify-center h-6 w-7 rounded transition-colors ${
                        viewMode === 'desktop' ? 'bg-white shadow-sm text-gray-900' : 'text-muted-foreground hover:text-gray-700'
                      }`}
                    >
                      <Monitor className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => onToggleViewMode?.('mobile')}
                      title="Mobile view"
                      className={`flex items-center justify-center h-6 w-7 rounded transition-colors ${
                        viewMode === 'mobile' ? 'bg-white shadow-sm text-gray-900' : 'text-muted-foreground hover:text-gray-700'
                      }`}
                    >
                      <Smartphone className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  {/* Save button */}
                  {(hasUnsaved || saveOk) && (
                    <button
                      onClick={handleSave}
                      disabled={saving || saveOk}
                      className={`flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-lg transition-all ${
                        saveOk ? 'bg-green-100 text-green-700' : 'bg-gray-900 text-white hover:bg-gray-700'
                      }`}
                    >
                      {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : saveOk ? <Check className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}
                      {saving ? 'Saving…' : saveOk ? 'Saved' : 'Save'}
                    </button>
                  )}
                  {/* Sidebar toggle */}
                  <button
                    onClick={onToggleSidebar}
                    title={showSidebar ? 'Hide editor panel' : 'Show editor panel'}
                    className={`p-1.5 rounded transition-colors ${showSidebar ? 'bg-gray-900 text-white' : 'text-muted-foreground hover:text-gray-900 hover:bg-gray-100'}`}
                  >
                    {showSidebar ? <PanelRightClose className="h-4 w-4" /> : <PanelRight className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {/* iframe */}
              <div className={`flex-1 overflow-auto flex ${viewMode === 'mobile' ? 'items-start justify-center bg-gray-100 py-6' : 'items-stretch'}`}>
                <iframe
                  ref={iframeRef}
                  srcDoc={generatedHtml}
                  title="Generated preview"
                  className={`border-none bg-white transition-all duration-300 ${
                    viewMode === 'mobile'
                      ? 'w-97.5 min-h-211 rounded-2xl shadow-2xl shrink-0'
                      : 'w-full h-full'
                  }`}
                  sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
                />
              </div>
            </div>
          )}
        </div>

        {/* Prompt input */}
        <div className="border-t border-border px-4 py-3 bg-background shrink-0">
          <div className="w-full border border-border rounded-xl bg-background p-3">
            {imagePreviews.length > 0 && (
              <div className="flex gap-2 mb-2 flex-wrap">
                {imagePreviews.map((src, idx) => (
                  <div key={idx} className="relative w-fit">
                    <Image src={src} alt={`ref ${idx + 1}`} width={80} height={56}
                      className="rounded-lg object-cover h-14 w-auto border border-border" unoptimized />
                    <button
                      onClick={() => removeImage(idx)}
                      className="absolute -top-1.5 -right-1.5 bg-gray-900 text-white rounded-full h-4.5 w-4.5 flex items-center justify-center hover:bg-gray-700 transition-colors"
                    >
                      <X className="h-2.5 w-2.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <Textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSubmit(); } }}
              placeholder="Describe what you want to build…"
              className="resize-none border-none shadow-none focus-visible:ring-0 focus-visible:border-transparent p-0 text-sm min-h-12 placeholder:text-gray-300"
            />
            <div className="flex items-center justify-between mt-2">
              <button
                onClick={() => fileInputRef.current?.click()}
                title={imageFiles.length >= MAX_IMAGES ? 'Max 3 images' : `Add image (${imageFiles.length}/${MAX_IMAGES})`}
                disabled={imageFiles.length >= MAX_IMAGES}
                className={`transition-colors disabled:opacity-30 disabled:cursor-not-allowed ${imageFiles.length > 0 ? 'text-gray-900' : 'text-muted-foreground hover:text-gray-900'}`}
              >
                <ImageIcon className="h-4 w-4" />
              </button>
              <input ref={fileInputRef} type="file" accept="image/*" multiple className="hidden" onChange={handleImageChange} />
              <button onClick={handleSubmit} disabled={!prompt.trim() || generating}
                className="flex items-center justify-center h-7 w-7 rounded-lg bg-gray-900 text-white hover:bg-gray-800 transition-colors disabled:opacity-40 disabled:cursor-not-allowed">
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }
);

PromptPanel.displayName = 'PromptPanel';
export default PromptPanel;
