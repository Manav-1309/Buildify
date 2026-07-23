'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@clerk/nextjs';
import { ArrowUp, ImageIcon, LayoutDashboard, UserRound, LogIn, X, Loader2, Crown } from 'lucide-react';
import { Textarea } from '@/components/ui/textarea';
import Image from 'next/image';
import Link from 'next/link';

const suggestions = [
  { label: 'Dashboard', icon: <LayoutDashboard className="h-3.5 w-3.5" /> },
  { label: 'SignUp Form', icon: <LogIn className="h-3.5 w-3.5" /> },
  { label: 'Hero', icon: <LayoutDashboard className="h-3.5 w-3.5" /> },
  { label: 'User Profile Card', icon: <UserRound className="h-3.5 w-3.5" /> },
];

function Hero() {
  const router = useRouter();
  const { isSignedIn } = useAuth();
  const [prompt, setPrompt] = useState('');
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [limitError, setLimitError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImagePreview(URL.createObjectURL(file));
  }

  function removeImage() {
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  async function handleSubmit() {
    if (!prompt.trim()) return;

    // Not signed in — go to sign-in then redirect back
    if (!isSignedIn) {
      router.push('/sign-in?redirect_url=/');;
      return;
    }

    setChecking(true);
    setLimitError(null);

    try {
      // Check how many projects the user already has
      const [projectsRes, planRes] = await Promise.all([
        fetch('/api/projects'),
        fetch('/api/billing/plan'),
      ]);

      if (projectsRes.ok && planRes.ok) {
        const { projects } = await projectsRes.json();
        const { plan } = await planRes.json();
        const FREE_LIMIT = 5;

        if (plan !== 'pro' && projects.length >= FREE_LIMIT) {
          setLimitError(`You've used all ${FREE_LIMIT} free projects. Upgrade to Pro for unlimited projects.`);
          setChecking(false);
          return;
        }
      }

      // Limit not reached — proceed to workplace
      router.push(`/workplace?prompt=${encodeURIComponent(prompt.trim())}`);
    } catch {
      // Network error — let them through, server will enforce the limit
      router.push(`/workplace?prompt=${encodeURIComponent(prompt.trim())}`);
    }
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-57px)] px-4">
      <h1 className="text-5xl font-bold text-center mb-3 tracking-tight">
        What should we Design?
      </h1>
      <p className="text-muted-foreground text-center mb-8 text-base">
        Generate, Edit and Explore designs with AI. Export code instantly.
      </p>

      {/* Limit error banner */}
      {limitError && (
        <div className="w-full max-w-2xl mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 flex items-start gap-3">
          <Crown className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-amber-800">{limitError}</p>
          </div>
          <Link
            href="/pricing"
            className="shrink-0 text-xs font-semibold text-amber-900 border border-amber-400 rounded-full px-3 py-1 hover:bg-amber-100 transition-colors"
          >
            Upgrade to Pro
          </Link>
        </div>
      )}

      <div className="w-full max-w-2xl border border-border rounded-xl bg-background shadow-sm p-4">
        {imagePreview && (
          <div className="relative mb-3 w-fit">
            <Image
              src={imagePreview}
              alt="Uploaded preview"
              width={120}
              height={80}
              className="rounded-lg object-cover h-20 w-auto"
              unoptimized
            />
            <button
              onClick={removeImage}
              className="absolute -top-1.5 -right-1.5 bg-gray-900 text-white rounded-full h-5 w-5 flex items-center justify-center hover:bg-gray-700 transition-colors"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        )}

        <Textarea
          value={prompt}
          onChange={(e) => { setPrompt(e.target.value); if (limitError) setLimitError(null); }}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSubmit(); } }}
          placeholder="Create a modern user profile card component for a social media website"
          className="resize-none border-none shadow-none focus-visible:ring-0 focus-visible:border-transparent p-0 text-base min-h-[88px]"
        />

        <div className="flex items-center justify-between mt-3">
          <button
            onClick={() => fileInputRef.current?.click()}
            className="text-muted-foreground hover:text-gray-900 transition-colors"
            title="Upload image"
          >
            <ImageIcon className="h-5 w-5" />
          </button>
          <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
          <button
            onClick={handleSubmit}
            disabled={!prompt.trim() || checking}
            className="flex items-center justify-center h-8 w-8 rounded-lg bg-gray-900 text-white hover:bg-gray-800 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {checking ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowUp className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mt-5 justify-center">
        {suggestions.map((s) => (
          <button
            key={s.label}
            onClick={() => { setPrompt(s.label); setLimitError(null); }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border text-sm hover:bg-gray-900 hover:text-white hover:border-gray-900 transition-colors"
          >
            {s.icon}
            {s.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export default Hero;
