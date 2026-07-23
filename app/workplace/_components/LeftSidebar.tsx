'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useEffect, useState, useCallback, useRef } from 'react';
import { Crown, FolderOpen, Clock, ChevronRight, Plus, Loader2, Check, X, Trash2 } from 'lucide-react';
import { UserButton } from '@clerk/nextjs';

const FREE_LIMIT = 5;

export interface ProjectItem {
  id: string;
  projectId: string;
  name: string;
  createdOn: string | null;
}

interface LeftSidebarProps {
  activeProjectId?: string;
  onSelect?: (item: ProjectItem) => void;
  onNewProject?: (item: ProjectItem) => void;
  onProjectDeleted?: (projectId: string) => void;
  renameSignal?: { projectId: string; name: string } | null;
}

export default function LeftSidebar({ activeProjectId, onSelect, onNewProject, onProjectDeleted, renameSignal }: LeftSidebarProps) {
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPro, setIsPro] = useState(false);

  // Inline rename state
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [renaming, setRenaming] = useState(false);
  const renameInputRef = useRef<HTMLInputElement>(null);

  // Delete confirm state — stores projectId pending confirmation
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const prevRenameRef = useRef<{ projectId: string; name: string } | null>(null);
  // Lifetime projects created — never decremented on delete
  const [projectsCreated, setProjectsCreated] = useState(0);

  const used = projectsCreated;
  const remaining = Math.max(FREE_LIMIT - used, 0);
  const pct = isPro ? 0 : Math.min(Math.round((used / FREE_LIMIT) * 100), 100);
  const atLimit = !isPro && used >= FREE_LIMIT;

  const fetchProjects = useCallback(async () => {
    try {
      const [projectsRes, planRes] = await Promise.all([
        fetch('/api/projects'),
        fetch('/api/billing/plan'),
      ]);
      if (!projectsRes.ok) throw new Error('Failed to load projects');
      const projectsData = await projectsRes.json();
      const planData = await planRes.json();
      setProjects(projectsData.projects ?? []);
      setProjectsCreated(projectsData.projectsCreated ?? 0);
      setIsPro(planData.plan === 'pro');
    } catch {
      // silently ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchProjects(); }, [fetchProjects]);

  // Apply auto-rename signal from PromptPanel (after generation)
  useEffect(() => {
    if (!renameSignal) return;
    if (
      prevRenameRef.current?.projectId === renameSignal.projectId &&
      prevRenameRef.current?.name === renameSignal.name
    ) return;
    prevRenameRef.current = renameSignal;
    setProjects((prev) =>
      prev.map((p) =>
        p.projectId === renameSignal.projectId ? { ...p, name: renameSignal.name } : p
      )
    );
  }, [renameSignal]);

  // Focus rename input when it mounts
  useEffect(() => {
    if (renamingId) renameInputRef.current?.focus();
  }, [renamingId]);

  async function handleNewProject() {
    if (creating) return;
    if (atLimit) {
      setError(`You've used all ${FREE_LIMIT} free projects. Upgrade to create more.`);
      setTimeout(() => setError(null), 4000);
      return;
    }
    setCreating(true);
    setError(null);
    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Untitled Project' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Failed to create project');
      const newProject: ProjectItem = data.project;
      setProjects((prev) => [newProject, ...prev]);
      setProjectsCreated((prev) => prev + 1); // lifetime counter — only goes up
      onNewProject?.(newProject);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
      setTimeout(() => setError(null), 4000);
    } finally {
      setCreating(false);
    }
  }

  function startRename(item: ProjectItem, e: React.MouseEvent) {
    e.stopPropagation();
    setRenamingId(item.projectId);
    setRenameValue(item.name);
  }

  async function commitRename(projectId: string) {
    const trimmed = renameValue.trim();
    if (!trimmed) { cancelRename(); return; }
    const current = projects.find(p => p.projectId === projectId);
    if (current?.name === trimmed) { cancelRename(); return; }

    setRenaming(true);
    try {
      const res = await fetch(`/api/projects/${projectId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: trimmed }),
      });
      const data = await res.json();
      if (res.ok && data.project) {
        setProjects((prev) =>
          prev.map((p) => p.projectId === projectId ? { ...p, name: data.project.name } : p)
        );
      }
    } catch {
      // silently ignore — name stays as-is
    } finally {
      setRenaming(false);
      setRenamingId(null);
    }
  }

  function cancelRename() {
    setRenamingId(null);
    setRenameValue('');
  }

  async function handleDelete(projectId: string) {
    setDeleting(true);
    try {
      const res = await fetch(`/api/projects/${projectId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete');
      setProjects((prev) => prev.filter((p) => p.projectId !== projectId));
      onProjectDeleted?.(projectId);
    } catch {
      setError('Failed to delete project');
      setTimeout(() => setError(null), 3000);
    } finally {
      setDeleting(false);
      setConfirmDeleteId(null);
    }
  }

  return (
    <aside className="w-64 shrink-0 h-screen sticky top-0 border-r border-border bg-background flex flex-col overflow-hidden">

      {/* Brand */}
      <div className="flex items-center gap-2 px-4 py-4 border-b border-border">
        <Image src="/logo.svg" alt="logo" width={28} height={28} unoptimized />
        <span className="font-bold text-sm tracking-tight">Buildify</span>
      </div>

      {/* Subscription Card */}
      <div className={`mx-3 mt-4 rounded-xl border p-3.5 ${isPro ? 'bg-gray-900 border-gray-900 text-white' : 'bg-gray-50 border-border'}`}>
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5">
            <Crown className={`h-4 w-4 ${isPro ? 'text-amber-400' : 'text-amber-500'}`} />
            <span className={`text-xs font-semibold ${isPro ? 'text-white' : 'text-gray-700'}`}>
              {isPro ? 'Pro Plan' : 'Free Plan'}
            </span>
          </div>
          {!isPro && (
            <Link href="/pricing"
              className="text-xs font-medium text-gray-900 border border-gray-900 rounded-full px-2.5 py-0.5 hover:bg-gray-900 hover:text-white transition-colors">
              Upgrade
            </Link>
          )}
        </div>
        {isPro ? (
          <p className="text-xs text-gray-400">Unlimited projects. Thanks for subscribing!</p>
        ) : (
          <>
            <div className="mb-1.5">
              <div className="flex justify-between text-xs text-gray-500 mb-1">
                <span>Projects used</span>
                <span>{used}/{FREE_LIMIT}</span>
              </div>
              <div className="h-1.5 rounded-full bg-gray-200 overflow-hidden">
                <div className={`h-full rounded-full transition-all ${atLimit ? 'bg-red-500' : 'bg-gray-900'}`}
                  style={{ width: `${pct}%` }} />
              </div>
            </div>
            <p className="text-xs text-gray-500">
              {atLimit ? (
                <span className="font-medium text-red-600">No projects remaining — upgrade to continue</span>
              ) : (
                <><span className="font-medium text-gray-800">{remaining} project{remaining !== 1 ? 's' : ''}</span> remaining</>
              )}
            </p>
          </>
        )}
      </div>

      {/* Error banner */}
      {error && (
        <div className="mx-3 mt-2 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
          {error}
        </div>
      )}

      {/* New Project button */}
      <div className="px-3 mt-3">
        <button onClick={handleNewProject} disabled={creating || atLimit}
          className="w-full flex items-center justify-center gap-1.5 h-8 rounded-lg bg-gray-900 text-white text-xs font-medium hover:bg-gray-800 transition-colors disabled:opacity-40 disabled:cursor-not-allowed">
          {creating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
          {creating ? 'Creating…' : 'New Project'}
        </button>
      </div>

      {/* History */}
      <div className="flex-1 overflow-y-auto px-3 py-3">
        <div className="flex items-center gap-1.5 px-1 mb-2">
          <Clock className="h-3.5 w-3.5 text-muted-foreground" />
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">History</span>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
          </div>
        ) : projects.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center px-2">
            <FolderOpen className="h-8 w-8 text-gray-300 mb-2" />
            <p className="text-xs text-muted-foreground">No projects yet. Create your first!</p>
          </div>
        ) : (
          <ul className="flex flex-col gap-0.5">
            {projects.map((item) => {
              const isActive = activeProjectId === item.projectId;
              const isRenaming = renamingId === item.projectId;

              return (
                <li key={item.projectId}>
                  {isRenaming ? (
                    /* Inline rename row */
                    <div className="flex items-center gap-1 rounded-lg px-2 py-1.5 bg-gray-100">
                      <input
                        ref={renameInputRef}
                        value={renameValue}
                        onChange={(e) => setRenameValue(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitRename(item.projectId);
                          if (e.key === 'Escape') cancelRename();
                        }}
                        className="flex-1 text-xs bg-white border border-border rounded px-2 py-1 outline-none focus:border-gray-900 min-w-0"
                      />
                      <button
                        onClick={() => commitRename(item.projectId)}
                        disabled={renaming}
                        className="shrink-0 h-6 w-6 flex items-center justify-center rounded bg-gray-900 text-white hover:bg-gray-700 transition-colors disabled:opacity-50"
                      >
                        {renaming ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />}
                      </button>
                      <button
                        onClick={cancelRename}
                        className="shrink-0 h-6 w-6 flex items-center justify-center rounded border border-border hover:bg-gray-200 transition-colors"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ) : confirmDeleteId === item.projectId ? (
                    /* Inline delete confirm */
                    <div className="flex items-center gap-1.5 rounded-lg px-2.5 py-2 bg-red-50 border border-red-200">
                      <p className="text-xs text-red-700 flex-1 truncate">Delete "{item.name}"?</p>
                      <button
                        onClick={() => handleDelete(item.projectId)}
                        disabled={deleting}
                        className="shrink-0 h-6 px-2 rounded bg-red-600 text-white text-[10px] font-medium hover:bg-red-700 transition-colors disabled:opacity-50"
                      >
                        {deleting ? <Loader2 className="h-3 w-3 animate-spin" /> : 'Delete'}
                      </button>
                      <button
                        onClick={() => setConfirmDeleteId(null)}
                        className="shrink-0 h-6 w-6 flex items-center justify-center rounded border border-red-200 hover:bg-red-100 transition-colors"
                      >
                        <X className="h-3 w-3 text-red-500" />
                      </button>
                    </div>
                  ) : (
                    /* Normal project row */
                    <div
                      className={`w-full flex items-center gap-2 rounded-lg px-2.5 py-2 group transition-colors ${
                        isActive ? 'bg-gray-900 text-white' : 'hover:bg-gray-100 text-gray-700'
                      }`}
                    >
                      <button
                        onClick={() => onSelect?.(item)}
                        onDoubleClick={(e) => startRename(item, e)}
                        title="Click to open · Double-click to rename"
                        className="flex-1 text-left min-w-0"
                      >
                        <p className="text-xs font-medium truncate">{item.name}</p>
                      </button>
                      {/* Trash — visible on hover, hidden when active (use white icon when active) */}
                      <button
                        onClick={(e) => { e.stopPropagation(); setConfirmDeleteId(item.projectId); }}
                        title="Delete project"
                        className={`shrink-0 h-5 w-5 flex items-center justify-center rounded opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-100 ${isActive ? 'hover:bg-red-800' : ''}`}
                      >
                        <Trash2 className={`h-3 w-3 ${isActive ? 'text-red-300' : 'text-red-400'}`} />
                      </button>
                      <ChevronRight className={`h-3.5 w-3.5 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity ${isActive ? 'opacity-100 text-white' : ''}`} />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* User footer */}
      <div className="px-4 py-3 border-t border-border flex items-center gap-2">
        <UserButton />
        <span className="text-xs text-muted-foreground">My Account</span>
      </div>
    </aside>
  );
}
