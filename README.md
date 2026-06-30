<div align="center">

<img src="https://img.shields.io/badge/Next.js-15-black?style=for-the-badge&logo=next.js" alt="Next.js">
<img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript" alt="TypeScript">
<img src="https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?style=for-the-badge&logo=tailwind-css" alt="Tailwind">
<img src="https://img.shields.io/badge/OpenRouter-AI-7C3AED?style=for-the-badge" alt="OpenRouter">
<img src="https://img.shields.io/badge/Supabase-BaaS-3ECF8E?style=for-the-badge&logo=supabase" alt="Supabase">

<br/><br/>

# ClearSign AI

### Understand your contract before you sign it.

**ClearSign AI** is a desktop-first web application that helps everyday people understand complex legal documents. Upload a PDF contract — the AI extracts the text, identifies dangerous clauses (Red Flags), hidden costs, and summarizes the document in plain language. All results are displayed in an interactive split-screen interface with direct quote navigation inside the PDF.

[**Live Demo**](https://github.com/dous-dev/ClearSign) · [**Report Bug**](https://github.com/dous-dev/ClearSign/issues) · [**Request Feature**](https://github.com/dous-dev/ClearSign/issues)

</div>

---

## ✨ Features

| Feature | Description |
|---|---|
| 📄 **PDF Upload** | Drag-and-drop or click-to-browse. Client + server-side validation (type, size, magic bytes). |
| 🔍 **AI Legal Analysis** | Powered by OpenRouter (Gemini 2.5 Pro / Claude / GPT-4o). Returns structured JSON: Summary, Pros, Red Flags, Hidden Costs, Recommended Actions. |
| 🚩 **Red Flag Detection** | Identifies dangerous clauses with severity levels (Low → Critical), direct quotes from the document, and concrete recommendations. |
| 💰 **Hidden Cost Analysis** | Surfaces fees and costs not mentioned in the headline price, with estimated annual impact. |
| 🖥️ **Desktop Split-Screen UI** | Original PDF on the left, AI analysis on the right — both panels scrollable independently. |
| 🎯 **Quote Navigation** | Click "Znajdź w dokumencie" on any Red Flag → the PDF scrolls to and highlights that exact clause with an amber highlight drawn directly on the canvas. |
| 🔒 **Privacy First** | PDFs are processed in memory and never stored permanently unless the user explicitly opts in. Auto-expiry (24h TTL) enforced at the database level via PostgreSQL triggers. |
| 🗄️ **Supabase Backend** | Row Level Security on all tables. Anonymous users can analyse without an account. |

---

## 🖼️ Screenshots

> Split-Screen view: PDF viewer (left) + AI analysis panel with Red Flags (right)

```
┌─────────────────────────────────────────────────────────────┐
│  🛡 ClearSign AI          ✨ AI-asystent       🟢 Prywatne  │
├────────────────────────┬────────────────────────────────────┤
│                        │  Analiza AI              ⚠ Wysokie │
│   [  PDF VIEWER  ]     │  ────────────────────────────────  │
│                        │  📊 2 Red Flags · 1 koszt · 2 pros │
│   ████████████████     │                                    │
│   ████████████████     │  🚩 Jednostronna zmiana czynszu    │
│   ██  §5 ust.3  ██ ◄── │──── [Znajdź w dokumencie →]        │
│   ████████████████     │                                    │
│   ████████████████     │  💰 Fundusz remontowy              │
│                        │     2 400 zł / rok                 │
└────────────────────────┴────────────────────────────────────┘
```

---

## 🏗️ Architecture

```
src/
├── app/
│   ├── actions/
│   │   └── analyzeDocument.ts   # Server Action: PDF → text → AI → JSON
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── analysis/
│   │   ├── PdfViewer.tsx        # Canvas-based PDF renderer (pdfjs-dist)
│   │   ├── PdfPanel.tsx         # Left panel wrapper with toolbar
│   │   ├── AnalysisPanel.tsx    # Right panel: Red Flags, costs, pros
│   │   └── TextViewer.tsx       # Fallback text view with highlighting
│   ├── layout/
│   │   ├── AppHeader.tsx
│   │   └── SplitScreenLayout.tsx  # State controller, manages both panels
│   ├── upload/
│   │   └── FileUploader.tsx     # Drag-and-drop with progress
│   └── ui/                      # shadcn/ui-compatible components
├── lib/
│   ├── ai/
│   │   └── analyzeWithAI.ts     # OpenRouter integration + JSON extraction
│   ├── pdf/
│   │   ├── extractText.ts       # pdf-parse wrapper with cleaning
│   │   └── validateFile.ts      # Server-side file validation
│   ├── supabase/
│   │   ├── client.ts            # Browser client
│   │   └── server.ts            # Server client + admin client
│   └── openrouter.ts            # OpenAI SDK configured for OpenRouter
└── types/
    └── database.ts              # Full TypeScript types for DB + AI results
```

**Data flow:**
```
Browser (drag PDF)
  → FormData → Server Action
    → validatePdfFile()       server-side validation
    → extractTextFromPdf()    pdf-parse: text extraction + cleaning
    → analyzeWithAI()         OpenRouter API → structured JSON
    → validateAnalysisResult() runtime type guard
  → AnalysisResult → split-screen UI

Click "Znajdź w dokumencie"
  → activeQuote state → PdfViewer.tsx
    → word-window search across all pages
    → canvas highlight overlay + scrollIntoView()
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** 18+ and **npm**
- **Supabase** account (free tier works) → [supabase.com](https://supabase.com)
- **OpenRouter** account and API key → [openrouter.ai](https://openrouter.ai)

### 1. Clone & Install

```bash
git clone https://github.com/dous-dev/ClearSign.git
cd ClearSign
npm install
```

### 2. Environment Variables

```bash
copy .env.local.example .env.local
```

Open `.env.local` and fill in your values:

```bash
# Supabase — from Dashboard → Project Settings → API
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_publishable_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# OpenRouter — from openrouter.ai/keys
OPENROUTER_API_KEY=sk-or-v1-your-key-here
OPENROUTER_MODEL=google/gemini-2.5-pro   # or anthropic/claude-sonnet-4-5

NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_MAX_FILE_SIZE_MB=10
```

### 3. Set Up Supabase

In your Supabase Dashboard → **SQL Editor**, run these two files **in order**:

1. `supabase/schema.sql` — creates the `document_analyses` table, RLS policies, and cleanup triggers
2. `supabase/storage-policies.sql` — creates the private `documents` storage bucket with access policies

### 4. Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Drag and drop a PDF contract to start.

---

## 🤖 AI Models

ClearSign AI works with any model available on [OpenRouter](https://openrouter.ai/models). Set `OPENROUTER_MODEL` in `.env.local`:

| Model | Best for | Context |
|---|---|---|
| `google/gemini-2.5-pro` | Long contracts, best reasoning | 1M tokens |
| `anthropic/claude-sonnet-4-5` | Precise JSON output | 200K tokens |
| `openai/gpt-4o` | Reliable all-rounder | 128K tokens |

> **Recommended:** `google/gemini-2.5-pro` — handles even the longest Polish legal documents without truncation.

---

## 🔐 Security & Privacy

- **API keys** are stored in `.env.local` and used exclusively in **Server Actions** — never exposed to the browser.
- **PDFs** are never stored permanently by default. The `expires_at` column is set by a PostgreSQL trigger to `created_at + 24h` for all non-saved analyses.
- **Row Level Security** is enabled on all Supabase tables — users can only access their own data.
- **Server-side validation** checks MIME type, file size, and PDF magic bytes (`%PDF-`) independently of the client.
- `.env.local` and `.env` are excluded from version control via `.gitignore`.

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 15 (App Router, TypeScript) |
| Styling | Tailwind CSS 3 + custom shadcn/ui components |
| PDF Parsing (server) | `pdf-parse` — text extraction in Node.js |
| PDF Rendering (client) | `pdfjs-dist` — canvas-based viewer with highlight overlay |
| AI Integration | OpenRouter API via `openai` SDK (compatible baseURL) |
| Backend / Auth | Supabase (PostgreSQL, Storage, Row Level Security) |
| File Upload | `react-dropzone` |

---

## 📄 License

MIT © [dous-dev](https://github.com/dous-dev)

---

<div align="center">
  <sub>Built with ❤️ for people who sign contracts without understanding them.</sub>
</div>
