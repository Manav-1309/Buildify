'use client';

import { useState, useRef, useEffect, useCallback, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import LeftSidebar, { type ProjectItem } from './_components/LeftSidebar';
import PromptPanel, { type PromptPanelHandle } from './_components/PromptPanel';
import RightSidebar from './_components/RightSidebar';
import type { SelectedElement, EditorCommand } from './_components/editorBridge';

function WorkplaceContent() {
  const searchParams = useSearchParams();
  const initialPrompt = searchParams.get('prompt') ?? '';

  const [activeProjectId, setActiveProjectId] = useState<string | undefined>(undefined);
  const [showRightSidebar, setShowRightSidebar] = useState(false);
  const [selectedElement, setSelectedElement] = useState<SelectedElement | null>(null);
  const [renameSignal, setRenameSignal] = useState<{ projectId: string; name: string } | null>(null);

  // Shared state lifted here so both PromptPanel and RightSidebar can read/write
  const [viewMode, setViewMode] = useState<'desktop' | 'mobile'>('desktop');
  const [showCode, setShowCode] = useState(false);
  const [codeCopied, setCodeCopied] = useState(false);

  const promptPanelRef = useRef<PromptPanelHandle>(null);
  const activeProjectIdRef = useRef<string | undefined>(undefined);
  useEffect(() => { activeProjectIdRef.current = activeProjectId; }, [activeProjectId]);

  const handleSave = useCallback(async (html: string) => {
    const pid = activeProjectIdRef.current;
    if (!pid) return;
    await fetch(`/api/projects/${pid}/frame`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ html }),
    });
  }, []);

  async function handleProjectSelect(item: ProjectItem) {
    setActiveProjectId(item.projectId);
    setShowRightSidebar(false);
    setSelectedElement(null);
    setShowCode(false);
    try {
      const res = await fetch(`/api/projects/${item.projectId}/frame`);
      const data = await res.json();
      promptPanelRef.current?.loadHtml(data.frame?.designCode ?? '');
    } catch {
      promptPanelRef.current?.loadHtml('');
    }
  }

  function handleNewProject(item: ProjectItem) {
    setActiveProjectId(item.projectId);
    setShowRightSidebar(false);
    setSelectedElement(null);
    setShowCode(false);
    promptPanelRef.current?.loadHtml('');
  }

  useEffect(() => {
    function handleMessage(e: MessageEvent) {
      if (!e.data?.type) return;
      if (e.data.type === 'ELEMENT_SELECTED') {
        setSelectedElement(e.data.payload as SelectedElement);
        setShowRightSidebar(true);
      }
    }
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const sendCommand = useCallback((cmd: EditorCommand) => {
    promptPanelRef.current?.sendCommand(cmd);
  }, []);

  function handleExport() {
    promptPanelRef.current?.exportHtml();
  }

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <LeftSidebar
        activeProjectId={activeProjectId}
        onSelect={handleProjectSelect}
        onNewProject={handleNewProject}
        onProjectDeleted={(pid) => {
          if (activeProjectId === pid) {
            setActiveProjectId(undefined);
            setShowRightSidebar(false);
            setSelectedElement(null);
            setShowCode(false);
            promptPanelRef.current?.loadHtml('');
          }
        }}
        renameSignal={renameSignal}
      />

      <main className="flex-1 flex flex-col overflow-hidden min-w-0">
        <PromptPanel
          ref={promptPanelRef}
          initialPrompt={initialPrompt}
          projectId={activeProjectId}
          showSidebar={showRightSidebar}
          onToggleSidebar={() => setShowRightSidebar((v) => !v)}
          onGenerationStart={() => { setShowRightSidebar(false); setSelectedElement(null); setShowCode(false); }}
          onGenerationDone={() => setShowRightSidebar(true)}
          onProjectRenamed={(name) => {
            if (activeProjectId) setRenameSignal({ projectId: activeProjectId, name });
          }}
          onSave={handleSave}
          viewMode={viewMode}
          onToggleViewMode={setViewMode}
          showCode={showCode}
          onCopyCode={() => {
            promptPanelRef.current?.copyHtml?.();
            setCodeCopied(true);
            setTimeout(() => setCodeCopied(false), 2000);
          }}
          codeCopied={codeCopied}
          onCloseCode={() => setShowCode(false)}
        />
      </main>

      {showRightSidebar && (
        <RightSidebar
          selectedElement={selectedElement}
          onCommand={sendCommand}
          onExport={handleExport}
          onViewCode={() => setShowCode((v) => !v)}
          onOpenInTab={() => promptPanelRef.current?.openInTab?.()}
          showCode={showCode}
          codeCopied={codeCopied}
        />
      )}
    </div>
  );
}

function MobileBlock() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen px-8 text-center bg-background">
      <div className="h-16 w-16 rounded-2xl bg-gray-100 flex items-center justify-center mb-6">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
        </svg>
      </div>
      <h1 className="text-xl font-bold text-gray-900 mb-2">Desktop required</h1>
      <p className="text-sm text-muted-foreground max-w-xs">
        Buildify's workspace is designed for desktop. Please open this page on a laptop or desktop computer for the best experience.
      </p>
    </div>
  );
}

export default function WorkplacePage() {
  return (
    <>
      {/* Show on mobile/tablet */}
      <div className="md:hidden">
        <MobileBlock />
      </div>
      {/* Show on desktop only */}
      <div className="hidden md:block">
        <Suspense>
          <WorkplaceContent />
        </Suspense>
      </div>
    </>
  );
}
