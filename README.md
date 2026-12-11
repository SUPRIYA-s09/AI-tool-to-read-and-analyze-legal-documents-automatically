# ClauseDesk — AI Legal Contract Reader & Analyzer

**ClauseDesk** is a full-stack web application that automatically reads, structures, and analyzes legal contracts. It combines a **Python 3** deterministic document parser with an interactive **HTML / CSS / React** workspace and server-side AI legal review.

---

## Features

- **Multi-Format Contract Intake**: Upload `.pdf`, `.docx`, `.txt`, `.html`, `.md`, or scanned contract images (`.png`, `.jpg`), paste contract text directly, or test immediately with built-in sample agreements.
- **Python Structural Pre-Analysis**: Extracts sections and word counts, defined terms, monetary amounts, dates/durations, and regex-based legal risk signals before deep semantic analysis.
- **Overview & Risk Brief**: Displays executive summary, overall risk assessment, contracting parties, key dates/notice windows, financial terms, missing standard protections, and an interactive negotiation action checklist.
- **Clause Matrix & Redliner**: Filter clauses by risk level or search query, inspect plain-English explanations and red flags alongside a synchronized source document reader, and draft ready-to-send fallback clauses (`Balanced`, `Protective`, or `Vendor-Friendly`).
- **Ask Counsel (Q&A)**: Ask specific questions about the loaded agreement and receive answers grounded strictly in cited clauses.
- **Export Brief**: Download a structured Markdown (`.md`) legal review brief for any analyzed contract.

---

## Tech Stack

- **Frontend**: HTML5, CSS3 (Tailwind CSS v4), React 19, TypeScript, Vite
- **Backend**: Node.js, Express (`server.ts`)
- **Document Processing Engine**: Python 3.11 (`python/contract_parser.py` — DOCX XML, HTML, TXT/MD, PDF stream extraction, clause segmentation, entity & risk signal extraction)
- **AI Analysis**: `@google/genai` server-side SDK

---

## Local Setup

### 1. Prerequisites

- **Node.js** (v20+ recommended)
- **Python 3.10+** (`python3` available in `PATH`)

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Copy `.env.example` to `.env` and set your API key:

```env
GEMINI_API_KEY="your_api_key_here"
```

### 4. Run the Application

Start the full-stack development server on port `3000`:

```bash
npm run dev
```

Open `http://localhost:3000` in your browser.

### 5. Production Build & Deploy

```bash
npm run build
npm start
```

---

## Project Structure

```text
├── python/
│   └── contract_parser.py   # Python structural & entity extraction engine
├── src/
│   ├── components/          # UI views (Intake, Overview, Clause Matrix, Ask Counsel, Python Extract)
│   ├── data/                # Built-in sample legal contracts
│   ├── types/               # TypeScript interfaces
│   ├── App.tsx              # Main application workspace
│   └── index.css            # Global styles & Tailwind configuration
├── server.ts                # Express server bridging Python parser & AI routes
├── index.html               # HTML entry point
└── package.json             # Scripts and dependencies
```
