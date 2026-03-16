# Chrome Extension: AI Cover Letter Generator

A Chrome extension that extracts job descriptions from the current page, combines them with user-provided resume information and customizable templates, then uses AI (Claude, OpenAI, or Gemini) to generate personalized cover letters. Built for personal/local use.

## Feature Set

| Feature | Description |
|---|---|
| **JD Extraction** | Content script parses the visible page text and extracts the job title, company, and full description |
| **Resume Storage** | Options page lets users save their resume details (name, skills, experience summaries) in `chrome.storage.local` |
| **Template System** | Single fixed cover letter template matching user's exact format (see spec below). AI fills in `{placeholder}` fields. |
| **AI Generation** | Multi-provider support — Claude (Sonnet 3.5, Haiku 3.5), OpenAI (GPT-4o, GPT-4o-mini), Gemini (2.5 Flash, 2.5 Pro). User provides their own API key. |
| **One-click Generation** | Popup shows extracted JD info and generates a cover letter with a single click |
| **Copy & Download PDF** | Copy to clipboard or download as `FirstName_LastName_Company-Title.pdf` |

> [!NOTE]
> Cover letters are **AI-generated** using the user's chosen provider + model. The extension calls the provider's API directly from the browser — no backend server. API keys are stored locally in `chrome.storage.local`.

## Cover Letter Template Format Specification

The generated PDF must **exactly** replicate the format from the sample PDFs (`artifacts/Aditya_Paikrao_Cover_Letter_template.pdf`).

### Layout & Styling
- **Font**: Helvetica (sans-serif), ~11pt body text
- **Margins**: ~1 inch on all sides
- **Alignment**: All text left-aligned
- **Header**: Horizontal gray rule at top, followed by:
  - Name (bold)
  - Phone number
  - Email (blue, underlined hyperlink)
- **Spacing**: Double line-break between header, salutation, body paragraphs, bullet section, closing, and sign-off

### Content Structure
```
────────────────────────────────────────────
Aditya Paikrao
(716)-617-0908
paikrao.aditya@gmail.com              ← blue, underlined

Dear {Company} Hiring Team,

I am Aditya Paikrao, a current Master's student in Computer Science
and Engineering at the University at Buffalo (GPA: 4.0/4.0),  ← GPA bolded
with experience across {domain1}, {domain2}, {domain3} and {domain4}.
I am writing to apply for the {role} at {company}. Here's a brief
overview of my experience that has strong alignment with the
requirements of this role:

  • {header 1}:  {desc1}. {desc2}       ← header is BOLD + UNDERLINED
  • {header 2}:  {desc1}. {desc2}         key terms within desc BOLD
  • {header 3}:  {desc1}. {desc2}
  • {header 4}:  {desc1}. {desc2}
  • {header 5}:  {desc1}. {desc2}       ← optional 5th/6th bullets
  • {header 6}:  {desc1}. {desc2}       ← optional

Thank you for your time and consideration. I am eager to bring the
breadth of my experience in {broad domain1} and {broad domain2} to
your team at {company} and look forward to hearing from you!

Best regards,
Aditya Paikrao
```

### Key Formatting Rules for PDF Generation (jsPDF)
- Bullet point headers: **bold + underlined** (e.g., "Experience writing production software")
- Key technical terms within bullet descriptions: **bold** (e.g., "Python, SQL, AWS, GCP")
- GPA: **bold** — `(GPA: 4.0/4.0)`
- Email: blue color (`#0000FF`) + underlined, clickable link
- Bullets: standard round bullet character `•` with consistent indentation
- 4-6 bullet points (AI decides based on JD relevance; last 2 are optional)

## Architecture

```mermaid
graph TD
    A[Content Script] -->|Extracts JD text| B[Background Service Worker]
    B -->|Stores extracted data| C[chrome.storage.local]
    D[Popup UI] -->|Reads JD + Resume| C
    D -->|Sends prompt| E[AI Provider API]
    E -->|Generated letter| D
    F[Options Page] -->|Saves resume, templates, API keys| C
```

## Proposed Changes

### Project Setup

All files live in `/Users/adityapaikrao/projects/job-bot/`.

---

### Manifest & Entry Points

#### [NEW] [manifest.json](file:///Users/adityapaikrao/projects/job-bot/manifest.json)
- Manifest V3 Chrome extension config
- Declares permissions: `activeTab`, `storage`, `clipboardWrite`
- Registers content script, popup, options page, and background service worker

---

### Popup (Main UI)

#### [NEW] [popup/popup.html](file:///Users/adityapaikrao/projects/job-bot/popup/popup.html)
- Main extension interface shown when clicking the extension icon
- Shows extracted job info (title, company, description preview)
- Template selector dropdown, AI provider/model selector
- "Generate" button, output area, copy/download-PDF buttons

#### [NEW] [popup.css](file:///Users/adityapaikrao/projects/job-bot/popup/popup.css)
- Premium dark-mode styling with glassmorphism accents
- Smooth transitions, gradient buttons, clean typography (Inter font)

#### [NEW] [popup/popup.js](file:///Users/adityapaikrao/projects/job-bot/popup/popup.js)
- Loads extracted JD data, user resume, and API settings from `chrome.storage.local`
- Builds prompt from template + JD + resume, calls AI provider API
- Handles copy-to-clipboard and download as PDF (`FirstName_LastName_Company-Title.pdf`)
- Uses jsPDF (bundled) for client-side PDF generation

---

### Options Page (Settings)

#### [NEW] [options/options.html](file:///Users/adityapaikrao/projects/job-bot/options/options.html)
- Tabbed interface: **Resume** | **API Keys**
- Resume tab: form fields for name, email, phone, skills, experience summaries
- API Keys tab: provider selector, API key input, model preference

#### [NEW] [options/options.css](file:///Users/adityapaikrao/projects/job-bot/options/options.css)
- Consistent dark-theme design matching the popup

#### [NEW] [options/options.js](file:///Users/adityapaikrao/projects/job-bot/options/options.js)
- CRUD operations for resume data, templates, and API keys against `chrome.storage.local`

---

### Content Script (JD Extraction)

#### [NEW] [content/content.js](file:///Users/adityapaikrao/projects/job-bot/content/content.js)
- Runs on all pages, activated by user click (via `activeTab`)
- Extracts page text and attempts to identify: job title, company name, key requirements, full description
- Uses heuristics (heading tags, common class names for LinkedIn/Indeed/Greenhouse/Lever) plus fallback to `document.title` and `<body>` text
- Sends extracted data to background service worker via `chrome.runtime.sendMessage`

---

### Background Service Worker

#### [NEW] [background/background.js](file:///Users/adityapaikrao/projects/job-bot/background/background.js)
- Listens for messages from content script and stores extracted JD data
- Manages badge icon state (shows indicator when JD is available)

---

### AI & Generation Logic

#### [NEW] [lib/aiProvider.js](file:///Users/adityapaikrao/projects/job-bot/lib/aiProvider.js)
- Unified interface for calling Claude, OpenAI, and Gemini APIs
- Each provider class: `ClaudeProvider`, `OpenAIProvider`, `GeminiProvider`
- Handles API key validation, request formatting, error handling
- Models per provider: Claude (Sonnet 3.5, Haiku 3.5), OpenAI (GPT-4o, GPT-4o-mini), Gemini (2.5 Flash, 2.5 Pro)

#### [NEW] [lib/promptBuilder.js](file:///Users/adityapaikrao/projects/job-bot/lib/promptBuilder.js)
- Builds the system + user prompt sent to the AI
- Includes: resume data, full JD text, and the exact cover letter format spec
- Instructs the AI to return structured JSON with the placeholder values filled in
- The extension then renders the JSON into the fixed PDF template

#### [NEW] [lib/extractors.js](file:///Users/adityapaikrao/projects/job-bot/lib/extractors.js)
- Site-specific extractors for LinkedIn, Indeed, Greenhouse, Lever
- Generic fallback extractor using heading hierarchy and text analysis

#### [NEW] [lib/jspdf.umd.min.js](file:///Users/adityapaikrao/projects/job-bot/lib/jspdf.umd.min.js)
- Bundled jsPDF library for client-side PDF generation (Chrome extensions can't use CDN)

---

### Assets

#### [NEW] [icons/](file:///Users/adityapaikrao/projects/job-bot/icons/)
- Extension icons at 16×16, 48×48, 128×128

---

## Verification Plan

### Manual Testing (Load in Chrome)

1. Open `chrome://extensions` in Chrome
2. Enable "Developer mode" (toggle in top right)
3. Click "Load unpacked" → select the `/Users/adityapaikrao/projects/job-bot/` directory
4. The extension icon should appear in the toolbar

### Functional Tests

| Test | Steps | Expected |
|---|---|---|
| **Options: Save resume** | Open options page → fill in resume fields → click Save | Data persists on page reload |
| **Options: API keys** | Enter API key for a provider → save | Key persists, shown masked on reload |
| **Options: Provider/model** | Switch between providers and models | Selection persists across sessions |
| **JD Extraction** | Navigate to a LinkedIn/Indeed job listing → click extension icon | Popup shows extracted job title, company, description |
| **Generate letter** | With JD extracted, resume saved, API key set → click Generate | AI-generated cover letter appears |
| **Copy to clipboard** | Click the copy button after generating | Letter copied, toast notification shown |
| **Download PDF** | Click the download button | PDF downloaded as `FirstName_LastName_Company-Title.pdf` |
