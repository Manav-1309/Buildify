'use client';

import { useState } from 'react';
import Header from '@/app/_components/Header';

export default function ContactPage() {
  const [submitted, setSubmitted] = useState(false);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitted(true);
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 flex items-center justify-center px-6 py-20">
        <div className="w-full max-w-lg">
          <h1 className="text-4xl font-bold text-center mb-2 tracking-tight">Contact us</h1>
          <p className="text-muted-foreground text-center mb-10 text-base">
            Have a question or feedback? We&apos;d love to hear from you.
          </p>

          {submitted ? (
            <div className="rounded-2xl border border-border p-10 text-center">
              <p className="text-2xl font-semibold mb-2">Thanks for reaching out!</p>
              <p className="text-muted-foreground text-sm">We&apos;ll get back to you within 24 hours.</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="rounded-2xl border border-border p-8 flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium">Name</label>
                <input
                  required
                  type="text"
                  placeholder="Your name"
                  className="h-10 rounded-lg border border-border px-3 text-sm outline-none focus:border-gray-900 transition-colors"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium">Email</label>
                <input
                  required
                  type="email"
                  placeholder="you@example.com"
                  className="h-10 rounded-lg border border-border px-3 text-sm outline-none focus:border-gray-900 transition-colors"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium">Message</label>
                <textarea
                  required
                  rows={5}
                  placeholder="Tell us what's on your mind..."
                  className="rounded-lg border border-border px-3 py-2.5 text-sm outline-none focus:border-gray-900 transition-colors resize-none"
                />
              </div>
              <button
                type="submit"
                className="w-full bg-gray-900 text-white rounded-lg h-10 text-sm font-medium hover:bg-gray-800 transition-colors mt-1"
              >
                Send message
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
