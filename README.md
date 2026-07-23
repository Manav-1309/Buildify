# ⚡ Buildify

> Turn ideas into production-ready websites in seconds — no code, no design skills required.

A full-featured SaaS platform that uses Google Gemini AI to generate beautiful, responsive website UIs from plain text or reference images. Edit every element inline, preview across devices, and export clean HTML instantly.

---

## Product Overview

Buildify is a production-grade SaaS application that eliminates the gap between idea and implementation. Describe what you want to build, and the AI generates a complete, styled, responsive webpage — ready to ship.

Built for designers, developers, founders, and marketers who need high-quality UI fast.

---

## Core Features

### AI-Powered Generation
- Generate complete webpages from a text prompt in seconds
- Attach up to 3 reference images — the AI replicates layout, color scheme, and visual style
- Powered by **Google Gemini 2.5 Flash** — one of the fastest and most capable AI models
- Outputs full pages with header, hero, content sections, and footer
- Fully responsive for desktop and mobile out of the box

### Inline Visual Editor
- Click any element in the live preview to select and edit it
- Double-click to edit text content directly in the preview
- Typography controls — font size, bold, italic, underline, alignment, text color
- Background and border color with a visual color picker and preset palette
- Padding and margin controls per side with quick-apply preset values
- **Select Parent** navigation to style wrapper and container elements
- Image replacement — upload from device or paste any URL
- Raw CSS editor for power users

### Project Workspace
- Full project management with persistent history
- Projects auto-named from your prompt — rename anytime with inline editing
- All generated HTML saved to your account — revisit and continue any project
- Delete projects when done — free plan slots are lifetime, not per-active-project

### Preview & Export
- Toggle between **Desktop** and **Mobile** view in one click
- View the full HTML source with one-click copy
- Open your generated page in a new tab
- Download clean, portable HTML — no editor scripts, no dependencies
- **Save** button syncs all inline edits back to the database and export

### Authentication & Billing
- Secure sign-in via **Clerk** — email and social login
- **Free plan** — 5 projects lifetime
- **Pro plan** — $10/month, unlimited projects
- Subscription managed via Clerk Billing + Stripe
- Plan limits enforced server-side — cannot be bypassed

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router) |
| AI Model | Google Gemini 2.5 Flash |
| Auth & Billing | Clerk + Stripe |
| Database | Neon (PostgreSQL, serverless) |
| ORM | Drizzle ORM |
| Styling | Tailwind CSS v4 |
| Deployment | Vercel |

---

## Environment Variables

| Variable | Description |
|---|---|
| `DATABASE_URL` | Neon PostgreSQL connection string |
| `GEMINI_API_KEY` | Google Gemini API key |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Clerk publishable key |
| `CLERK_SECRET_KEY` | Clerk secret key |
| `CLERK_WEBHOOK_SECRET` | Clerk webhook signing secret |
| `NEXT_PUBLIC_APP_URL` | Production URL of your deployment |

---