'use client';

import { useState, useEffect, useRef } from 'react';
import {
  Type, Palette, AlignLeft, AlignCenter, AlignRight,
  Bold, Italic, Underline, Minus, Plus, Code2, Download,
  MousePointer, ChevronsUp, BoxSelect, ImageIcon, ExternalLink, Copy, Check,
} from 'lucide-react';
import Image from 'next/image';
import type { SelectedElement, EditorCommand } from './editorBridge';

interface RightSidebarProps {
  selectedElement: SelectedElement | null;
  onCommand: (cmd: EditorCommand) => void;
  onExport?: () => void;
  onViewCode?: () => void;
  onOpenInTab?: () => void;
  showCode?: boolean;
  codeCopied?: boolean;
}

const fontSizes = ['10', '12', '14', '16', '18', '20', '24', '28', '32', '36', '48', '64'];
const spacingPresets = [0, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64];

const colorPresets = [
  '#111827', '#1d4ed8', '#7c3aed', '#db2777',
  '#dc2626', '#d97706', '#16a34a', '#0891b2',
  '#ffffff', '#f3f4f6', '#e5e7eb', '#9ca3af',
  '#fef3c7', '#d1fae5', '#dbeafe', '#ede9fe',
];

function parsePixels(val: string): string {
  const n = parseFloat(val);
  const rounded = [10, 12, 14, 16, 18, 20, 24, 28, 32, 36, 48, 64].reduce((a, b) =>
    Math.abs(b - n) < Math.abs(a - n) ? b : a
  );
  return String(rounded);
}

function SpacingInput({
  label, value, onChange,
}: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <span className="text-[10px] text-muted-foreground">{label}</span>
      <div className="flex items-center border border-border rounded-lg overflow-hidden">
        <button
          onClick={() => onChange(String(Math.max(0, parseInt(value || '0') - 4)))}
          className="px-1.5 py-1 hover:bg-gray-100 transition-colors text-muted-foreground hover:text-gray-900"
        >
          <Minus className="h-3 w-3" />
        </button>
        <input
          type="number"
          min="0"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-9 text-center text-xs py-1 border-none outline-none bg-transparent"
        />
        <button
          onClick={() => onChange(String(parseInt(value || '0') + 4))}
          className="px-1.5 py-1 hover:bg-gray-100 transition-colors text-muted-foreground hover:text-gray-900"
        >
          <Plus className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}

export default function RightSidebar({ selectedElement, onCommand, onExport, onViewCode, onOpenInTab, showCode = false, codeCopied = false }: RightSidebarProps) {
  const [fontSize, setFontSize] = useState('16');
  const [color, setColor] = useState('#111827');
  const [bgColor, setBgColor] = useState('#ffffff');
  const [borderColor, setBorderColor] = useState('#e5e7eb');
  const [bold, setBold] = useState(false);
  const [italic, setItalic] = useState(false);
  const [underline, setUnderline] = useState(false);
  const [align, setAlign] = useState<'left' | 'center' | 'right'>('left');
  const [customCss, setCustomCss] = useState('');
  const [activeTab, setActiveTab] = useState<'text' | 'colors' | 'spacing' | 'image' | 'code'>('text');

  // Spacing state (px values as strings)
  const [pt, setPt] = useState('0');
  const [pr, setPr] = useState('0');
  const [pb, setPb] = useState('0');
  const [pl, setPl] = useState('0');
  const [mt, setMt] = useState('0');
  const [mr, setMr] = useState('0');
  const [mb, setMb] = useState('0');
  const [ml, setMl] = useState('0');

  // Image tab
  const [imgPreview, setImgPreview] = useState<string | null>(null);
  const [imgUrl, setImgUrl] = useState('');
  const imgInputRef = useRef<HTMLInputElement>(null);

  const isImg = selectedElement?.tagName === 'IMG';

  useEffect(() => {
    if (!selectedElement) return;
    setFontSize(parsePixels(selectedElement.fontSize));
    setColor(selectedElement.color || '#111827');
    setBgColor(selectedElement.backgroundColor || '#ffffff');
    setBorderColor(selectedElement.borderColor || '#e5e7eb');
    setBold(parseInt(selectedElement.fontWeight) >= 600 || selectedElement.fontWeight === 'bold');
    setItalic(selectedElement.fontStyle === 'italic');
    setUnderline(selectedElement.textDecoration.includes('underline'));
    const ta = selectedElement.textAlign;
    setAlign(ta === 'center' ? 'center' : ta === 'right' ? 'right' : 'left');
    setPt(selectedElement.paddingTop ?? '0');
    setPr(selectedElement.paddingRight ?? '0');
    setPb(selectedElement.paddingBottom ?? '0');
    setPl(selectedElement.paddingLeft ?? '0');
    setMt(selectedElement.marginTop ?? '0');
    setMr(selectedElement.marginRight ?? '0');
    setMb(selectedElement.marginBottom ?? '0');
    setMl(selectedElement.marginLeft ?? '0');
    // Image tab
    if (selectedElement.tagName === 'IMG') {
      setImgPreview(selectedElement.imageSrc ?? null);
      setImgUrl(selectedElement.imageSrc ?? '');
      setActiveTab('image');
    }
  }, [selectedElement]);

  const tabs = [
    { id: 'text' as const, label: 'Text', icon: <Type className="h-3 w-3" /> },
    { id: 'colors' as const, label: 'Colors', icon: <Palette className="h-3 w-3" /> },
    { id: 'spacing' as const, label: 'Space', icon: <BoxSelect className="h-3 w-3" /> },
    { id: 'image' as const, label: 'Image', icon: <ImageIcon className="h-3 w-3" /> },
    { id: 'code' as const, label: 'CSS', icon: <Code2 className="h-3 w-3" /> },
  ];

  function setFs(val: string) { setFontSize(val); onCommand({ type: 'SET_FONT_SIZE', value: val + 'px' }); }
  function stepFs(dir: 1 | -1) {
    const idx = fontSizes.indexOf(fontSize);
    setFs(fontSizes[Math.max(0, Math.min(fontSizes.length - 1, idx + dir))]);
  }
  function setTextColor(c: string) { setColor(c); onCommand({ type: 'SET_COLOR', value: c }); }
  function setBg(c: string) { setBgColor(c); onCommand({ type: 'SET_BG_COLOR', value: c }); }
  function setBorder(c: string) { setBorderColor(c); onCommand({ type: 'SET_BORDER_COLOR', value: c }); }
  function toggleBold() { const n = !bold; setBold(n); onCommand({ type: 'SET_BOLD', value: n }); }
  function toggleItalic() { const n = !italic; setItalic(n); onCommand({ type: 'SET_ITALIC', value: n }); }
  function toggleUnderline() { const n = !underline; setUnderline(n); onCommand({ type: 'SET_UNDERLINE', value: n }); }
  function setAlignment(v: 'left' | 'center' | 'right') { setAlign(v); onCommand({ type: 'SET_ALIGN', value: v }); }
  function selectParent() { onCommand({ type: 'SELECT_PARENT' }); }
  function applyCustomCss() {
    if (!customCss.trim()) return;
    onCommand({ type: 'APPLY_CSS', selector: selectedElement?.selector ?? '', css: customCss });
  }

  function setPadding(side: 'top' | 'right' | 'bottom' | 'left' | 'all', val: string) {
    const v = val.replace(/[^0-9]/g, '') || '0';
    if (side === 'top' || side === 'all') setPt(v);
    if (side === 'right' || side === 'all') setPr(v);
    if (side === 'bottom' || side === 'all') setPb(v);
    if (side === 'left' || side === 'all') setPl(v);
    onCommand({ type: 'SET_PADDING', side, value: v });
  }

  function setMargin(side: 'top' | 'right' | 'bottom' | 'left' | 'all', val: string) {
    const v = val.replace(/[^0-9]/g, '') || '0';
    if (side === 'top' || side === 'all') setMt(v);
    if (side === 'right' || side === 'all') setMr(v);
    if (side === 'bottom' || side === 'all') setMb(v);
    if (side === 'left' || side === 'all') setMl(v);
    onCommand({ type: 'SET_MARGIN', side, value: v });
  }

  function handleImageFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      setImgPreview(dataUrl);
      setImgUrl(dataUrl);
      onCommand({ type: 'SET_IMAGE_SRC', value: dataUrl });
    };
    reader.readAsDataURL(file);
  }

  function applyImageUrl() {
    if (!imgUrl.trim()) return;
    setImgPreview(imgUrl.trim());
    onCommand({ type: 'SET_IMAGE_SRC', value: imgUrl.trim() });
  }

  function ColorSwatch({ current, onChange }: { current: string; onChange: (c: string) => void }) {
    return (
      <>
        <div className="flex flex-wrap gap-1.5 mb-2">
          {colorPresets.map((c) => (
            <button key={c} onClick={() => onChange(c)} style={{ backgroundColor: c }}
              className={`h-6 w-6 rounded-md border-2 transition-transform hover:scale-110 ${
                current === c ? 'border-indigo-500 scale-110' : c === '#ffffff' ? 'border-gray-300' : 'border-transparent'
              }`} />
          ))}
        </div>
        <div className="flex items-center gap-2 border border-border rounded-lg px-2 py-1.5">
          <input type="color" value={current} onChange={(e) => onChange(e.target.value)}
            className="h-5 w-5 rounded cursor-pointer border-none bg-transparent p-0" />
          <span className="text-xs font-mono text-muted-foreground flex-1">{current}</span>
        </div>
      </>
    );
  }

  return (
    <aside className="w-64 shrink-0 h-screen sticky top-0 border-l border-border bg-background flex flex-col overflow-hidden">

      {/* Header */}
      <div className="px-4 py-3 border-b border-border">
        <p className="text-sm font-semibold">Inline Editor</p>
        {selectedElement ? (
          <p className="text-xs text-indigo-600 mt-0.5 font-mono truncate">
            {'<'}{selectedElement.tagName.toLowerCase()}{'> '}
            <span className="text-muted-foreground font-sans normal-case">
              {selectedElement.textContent ? `"${selectedElement.textContent.slice(0, 18)}…"` : ''}
            </span>
          </p>
        ) : (
          <div className="flex items-center gap-1.5 mt-1">
            <MousePointer className="h-3 w-3 text-muted-foreground" />
            <p className="text-xs text-muted-foreground">Click any element in the preview</p>
          </div>
        )}
      </div>

      {/* Select Parent */}
      {selectedElement && (
        <div className="px-3 pt-2">
          <button onClick={selectParent}
            className="w-full flex items-center justify-center gap-1.5 h-7 rounded-lg border border-border text-xs text-muted-foreground hover:bg-gray-100 hover:text-gray-900 transition-colors">
            <ChevronsUp className="h-3.5 w-3.5" />
            Select Parent Element
          </button>
        </div>
      )}

      {/* Tabs — scrollable row */}
      <div className="flex border-b border-border mt-2 overflow-x-auto shrink-0">
        {tabs.map((t) => (
          <button key={t.id} onClick={() => setActiveTab(t.id)}
            className={`flex-1 min-w-11 flex flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-medium transition-colors whitespace-nowrap ${
              activeTab === t.id
                ? 'border-b-2 border-gray-900 text-gray-900'
                : 'text-muted-foreground hover:text-gray-700'
            }`}>
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      {/* No element selected */}
      {!selectedElement && (
        <div className="flex-1 flex flex-col items-center justify-center px-4 text-center">
          <MousePointer className="h-8 w-8 text-gray-300 mb-3" />
          <p className="text-xs font-medium text-gray-500">No element selected</p>
          <p className="text-xs text-muted-foreground mt-1">Click any element to start editing</p>
          <p className="text-xs text-muted-foreground mt-1">Double-click to edit text</p>
        </div>
      )}

      {/* Controls */}
      {selectedElement && (
        <div className="flex-1 overflow-y-auto px-3 py-3 flex flex-col gap-4">

          {/* TEXT TAB */}
          {activeTab === 'text' && (
            <>
              <div>
                <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide mb-2">Font Size</p>
                <div className="flex items-center gap-2 border border-border rounded-lg px-2 py-1.5">
                  <button onClick={() => stepFs(-1)} className="hover:text-gray-900 transition-colors"><Minus className="h-3.5 w-3.5" /></button>
                  <span className="flex-1 text-center text-sm font-medium">{fontSize}px</span>
                  <button onClick={() => stepFs(1)} className="hover:text-gray-900 transition-colors"><Plus className="h-3.5 w-3.5" /></button>
                </div>
              </div>

              <div>
                <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide mb-2">Style</p>
                <div className="flex gap-1">
                  {[
                    { icon: <Bold className="h-4 w-4" />, active: bold, toggle: toggleBold },
                    { icon: <Italic className="h-4 w-4" />, active: italic, toggle: toggleItalic },
                    { icon: <Underline className="h-4 w-4" />, active: underline, toggle: toggleUnderline },
                  ].map((s, i) => (
                    <button key={i} onClick={s.toggle}
                      className={`flex-1 flex items-center justify-center h-8 rounded-lg border transition-colors ${
                        s.active ? 'bg-gray-900 text-white border-gray-900' : 'border-border hover:bg-gray-100'
                      }`}>
                      {s.icon}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide mb-2">Alignment</p>
                <div className="flex gap-1">
                  {([
                    { val: 'left' as const, icon: <AlignLeft className="h-4 w-4" /> },
                    { val: 'center' as const, icon: <AlignCenter className="h-4 w-4" /> },
                    { val: 'right' as const, icon: <AlignRight className="h-4 w-4" /> },
                  ]).map((a) => (
                    <button key={a.val} onClick={() => setAlignment(a.val)}
                      className={`flex-1 flex items-center justify-center h-8 rounded-lg border transition-colors ${
                        align === a.val ? 'bg-gray-900 text-white border-gray-900' : 'border-border hover:bg-gray-100'
                      }`}>
                      {a.icon}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide mb-2">Text Color</p>
                <ColorSwatch current={color} onChange={setTextColor} />
              </div>
            </>
          )}

          {/* COLORS TAB */}
          {activeTab === 'colors' && (
            <>
              <div>
                <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide mb-1">Background</p>
                <p className="text-[10px] text-muted-foreground mb-2">If nothing changes, use "Select Parent Element" to navigate up.</p>
                <ColorSwatch current={bgColor} onChange={setBg} />
              </div>
              <div>
                <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide mb-2">Border Color</p>
                <ColorSwatch current={borderColor} onChange={setBorder} />
              </div>
            </>
          )}

          {/* SPACING TAB */}
          {activeTab === 'spacing' && (
            <>
              {/* Padding */}
              <div>
                <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide mb-3">Padding (px)</p>
                {/* Visual box model layout */}
                <div className="flex flex-col items-center gap-1.5">
                  {/* Top */}
                  <SpacingInput label="Top" value={pt} onChange={(v) => setPadding('top', v)} />
                  <div className="flex items-center gap-1.5 w-full justify-center">
                    <SpacingInput label="Left" value={pl} onChange={(v) => setPadding('left', v)} />
                    {/* Center "All" button */}
                    <button
                      onClick={() => setPadding('all', pt)}
                      className="text-[10px] text-muted-foreground border border-dashed border-border rounded px-2 py-1 hover:bg-gray-100 transition-colors"
                    >All</button>
                    <SpacingInput label="Right" value={pr} onChange={(v) => setPadding('right', v)} />
                  </div>
                  <SpacingInput label="Bottom" value={pb} onChange={(v) => setPadding('bottom', v)} />
                </div>
                {/* Preset chips */}
                <div className="flex flex-wrap gap-1 mt-2">
                  {[0, 4, 8, 16, 24, 32].map((v) => (
                    <button key={v} onClick={() => setPadding('all', String(v))}
                      className="text-[10px] px-2 py-0.5 rounded border border-border hover:bg-gray-900 hover:text-white transition-colors">
                      {v}
                    </button>
                  ))}
                </div>
              </div>

              <div className="border-t border-border pt-3">
                <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide mb-3">Margin (px)</p>
                <div className="flex flex-col items-center gap-1.5">
                  <SpacingInput label="Top" value={mt} onChange={(v) => setMargin('top', v)} />
                  <div className="flex items-center gap-1.5 w-full justify-center">
                    <SpacingInput label="Left" value={ml} onChange={(v) => setMargin('left', v)} />
                    <button
                      onClick={() => setMargin('all', mt)}
                      className="text-[10px] text-muted-foreground border border-dashed border-border rounded px-2 py-1 hover:bg-gray-100 transition-colors"
                    >All</button>
                    <SpacingInput label="Right" value={mr} onChange={(v) => setMargin('right', v)} />
                  </div>
                  <SpacingInput label="Bottom" value={mb} onChange={(v) => setMargin('bottom', v)} />
                </div>
                <div className="flex flex-wrap gap-1 mt-2">
                  {[0, 4, 8, 16, 24, 32].map((v) => (
                    <button key={v} onClick={() => setMargin('all', String(v))}
                      className="text-[10px] px-2 py-0.5 rounded border border-border hover:bg-gray-900 hover:text-white transition-colors">
                      {v}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* IMAGE TAB */}
          {activeTab === 'image' && (
            <div className="flex flex-col gap-3">
              {!isImg && (
                <p className="text-xs text-muted-foreground bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                  Select an <code className="font-mono">&lt;img&gt;</code> element to replace its image.
                </p>
              )}
              {isImg && (
                <>
                  {/* Current image preview */}
                  {imgPreview && (
                    <div className="rounded-lg overflow-hidden border border-border">
                      <img src={imgPreview} alt="current" className="w-full h-28 object-cover" />
                    </div>
                  )}

                  {/* Upload from device */}
                  <div>
                    <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide mb-1.5">Upload from device</p>
                    <button
                      onClick={() => imgInputRef.current?.click()}
                      className="w-full flex items-center justify-center gap-2 h-9 rounded-lg border-2 border-dashed border-border text-xs text-muted-foreground hover:border-gray-900 hover:text-gray-900 transition-colors"
                    >
                      <ImageIcon className="h-4 w-4" />
                      Choose image file
                    </button>
                    <input
                      ref={imgInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleImageFileChange}
                    />
                  </div>

                  {/* Or paste URL */}
                  <div>
                    <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide mb-1.5">Or paste image URL</p>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={imgUrl}
                        onChange={(e) => setImgUrl(e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter') applyImageUrl(); }}
                        placeholder="https://..."
                        className="flex-1 text-xs border border-border rounded-lg px-2 py-1.5 outline-none focus:border-gray-900 transition-colors min-w-0"
                      />
                      <button
                        onClick={applyImageUrl}
                        className="shrink-0 h-8 px-3 rounded-lg bg-gray-900 text-white text-xs font-medium hover:bg-gray-800 transition-colors"
                      >
                        Apply
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* CSS TAB */}
          {activeTab === 'code' && (
            <div>
              <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide mb-1">
                Target: <span className="font-mono normal-case text-gray-700">{selectedElement.tagName.toLowerCase()}</span>
              </p>
              <p className="text-[11px] text-muted-foreground mb-2">Enter CSS properties, one per line</p>
              <textarea rows={8}
                value={customCss}
                onChange={(e) => setCustomCss(e.target.value)}
                placeholder={'color: red;\nfont-size: 18px;\npadding: 8px;\nbackground: #f0f0f0;'}
                className="w-full rounded-lg border border-border px-3 py-2.5 text-xs font-mono resize-none outline-none focus:border-gray-900 transition-colors bg-gray-50"
              />
              <button onClick={applyCustomCss}
                className="w-full mt-2 h-8 rounded-lg bg-gray-900 text-white text-xs font-medium hover:bg-gray-800 transition-colors">
                Apply CSS
              </button>
            </div>
          )}
        </div>
      )}

      {/* Actions */}
      <div className="px-3 py-3 border-t border-border flex flex-col gap-2 shrink-0">
        <div className="flex gap-2">
          <button
            onClick={onViewCode}
            className={`flex-1 flex items-center justify-center gap-1.5 h-9 rounded-lg border text-sm font-medium transition-colors ${
              showCode ? 'bg-gray-900 text-white border-gray-900' : 'border-border hover:bg-gray-100'
            }`}
          >
            {codeCopied ? <Check className="h-4 w-4" /> : <Code2 className="h-4 w-4" />}
            Code
          </button>
          <button
            onClick={onOpenInTab}
            className="flex-1 flex items-center justify-center gap-1.5 h-9 rounded-lg border border-border text-sm font-medium hover:bg-gray-100 transition-colors"
          >
            <ExternalLink className="h-4 w-4" /> View
          </button>
        </div>
        <button onClick={onExport}
          className="w-full flex items-center justify-center gap-2 h-9 rounded-lg bg-gray-900 text-white text-sm font-medium hover:bg-gray-800 transition-colors">
          <Download className="h-4 w-4" /> Download
        </button>
      </div>
    </aside>
  );
}
