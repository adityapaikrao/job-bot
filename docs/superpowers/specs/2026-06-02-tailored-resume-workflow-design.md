# Tailored Resume Workflow Design

## Goal

Add a second popup workflow that tailors and compiles a job-specific resume while preserving the existing cover-letter workflow.

The implementation must stay intentionally small and direct. This is a personal-use Chrome extension, not a general resume platform. Prefer one obvious path over fallback behavior, backward-compatibility branches, generic configuration systems, or speculative abstractions.

## Product Decisions

- Add two sibling popup tabs directly below the extracted job description:
  - **Cover Letter**
  - **Tailor Resume**
- Each tab owns independent state: generated content, user edits, loading state, errors, and actions.
- Persist both workflow drafts in `chrome.storage.local`, keyed to the extracted job. Reopening the popup restores the drafts for that job.
- Extracting a different job creates a fresh draft context.
- The resume workflow uses one fixed LaTeX template based on the user's provided resume.
- Keep the template behind a small adapter interface so a different fixed template can replace it later.
- AI tailors only work-experience bullets in the first version.
- Users may manually edit selected fields across the resume before compilation.
- Compile with the public TeXLive.net HTTP service and download the returned PDF.
- Do not add a `.tex` download, local compiler, fallback compiler, raw-LaTeX editor, automatic repair, migration layer, or compatibility layer.

## Existing Architecture

The extension is a browser-only Manifest V3 Chrome extension:

- `content/content.js` extracts a job description.
- `background/background.js` persists the extracted job.
- `popup/popup.js` reads the job, profile, and AI settings; it currently owns cover-letter generation and PDF export.
- `options/options.js` stores the user profile and API settings in `chrome.storage.local`.
- `lib/aiProvider.js` exposes the selected AI provider through one `generate(...)` interface.

Resume tailoring should reuse the selected AI provider and stay within this local extension architecture. The only new remote call outside the configured AI provider is LaTeX compilation.

## UI Design

Place a two-tab workflow switcher below the extracted job section.

### Cover Letter Tab

Keep the current flow:

- Generate cover letter
- Show editable generated text
- Copy text
- Download PDF

The cover-letter tab keeps its own persisted draft and edits.

### Tailor Resume Tab

Show:

- A **Tailor Resume** button
- A loading state and short error area
- Editable grouped fields for the job-scoped resume draft
- A **Compile PDF** button

The form groups fields by resume section:

- Header:
  - Resume headline
- Research Experience:
  - Title
  - Organization
  - Keywords
  - Bullets
- Work Experience:
  - Role title
  - Company
  - Bullets
- Projects:
  - Project name
  - Keywords
  - Bullets
- Technical Skills:
  - Category
  - Value

Do not expose fixed values such as name, contact details, education, dates, locations, section order, spacing, or structural LaTeX commands.

Bullet inputs store the inner text of `\resumeItem{...}`. They intentionally allow limited inline LaTeX such as `\textbf{...}` so selected terms render in bold.

All other editable inputs are plain text. The adapter escapes LaTeX-sensitive characters when rendering those fields.

## Draft Model

Use one structured job-scoped draft:

```js
{
  headline: "Machine Learning Engineer",

  research: {
    title: "AI Research Assistant",
    organization: "UB",
    keywords: ["Linux", "HPC (Slurm)", "PyTorch"],
    bullets: [
      "Built reproducible \\textbf{PyTorch} experiment evaluation pipelines ..."
    ]
  },

  experience: [
    {
      id: "helixintel-intern",
      roleTitle: "Data/ML Engineer Intern",
      company: "HelixIntel",
      bullets: [
        "Built \\textbf{LLM-powered} CRM enrichment pipeline ..."
      ]
    }
  ],

  projects: [
    {
      name: "SafeBites - Food Safety Intelligence Platform",
      keywords: ["Multi-Agent Systems", "Python", "Go", "Google ADK"],
      bullets: [
        "Architected a \\textbf{Multi-Agent} system ..."
      ]
    }
  ],

  technicalSkills: [
    {
      category: "Languages",
      value: "Python, SQL, Go, C++, JavaScript, TypeScript"
    }
  ]
}
```

The first adapter creates this draft from the fixed base resume. Manual edits change only the current job-scoped draft and never update the saved base profile.

## Template Adapter

Add one small adapter for the provided resume template:

```js
const resumeTemplateAdapter = {
  createBaseDraft(),
  renderLatex(draft)
};
```

`createBaseDraft()` returns the editable content model above.

`renderLatex(draft)` embeds draft values into the user's fixed LaTeX structure. The adapter owns almost all formatting:

- `\resumeItem{...}`
- `\resumeProjectHeading{...}{...}`
- `\resumeSubheading{...}{...}{...}{...}`
- `\textbf{...}` around project names
- `\emph{...}` around research and project keyword lists
- fixed dates and locations
- fixed name, contact details, education, spacing, packages, and section order

Bullet bodies are the narrow exception: they preserve inline LaTeX entered by the user or returned by AI, such as `\textbf{OCR}`.

Headline, titles, organizations, companies, keywords, project names, skill categories, and skill values are plain-text inputs. The adapter escapes LaTeX-sensitive characters in those fields. It does not escape bullet bodies because they intentionally permit limited inline LaTeX.

The adapter is deliberately not a generic schema-driven engine and does not parse arbitrary LaTeX.

## AI Tailoring

Add a resume-specific prompt builder and service:

```js
buildResumeTailoringPrompt(baseDraft, jdData)
generateTailoredResume(providerId, apiKey, modelId, systemPrompt, userPrompt)
```

The AI receives:

- Job title, company, and full description
- Existing structured work-experience entries and bullets

The AI returns:

```js
{
  experience: [
    {
      id: "helixintel-intern",
      bullets: ["Rewritten bullet", "Rewritten bullet"]
    }
  ]
}
```

Rules:

- Rewrite and reorder existing work-experience bullets only.
- Preserve each entry ID.
- Do not add, remove, or move bullets between roles.
- Do not modify research, projects, skills, titles, companies, dates, locations, or fixed template content.
- Do not fabricate facts, metrics, tools, responsibilities, or achievements.
- Use `\textbf{...}` sparingly, usually one or two highlights per bullet.
- Do not bold entire sentences.
- Return valid JSON only.

The service parses the JSON. The popup merges only returned work bullets into a fresh adapter draft.

Pressing **Tailor Resume** again always starts from a new base draft and replaces the current resume draft after successful AI generation. This intentionally discards prior manual edits in the resume tab. Do not add partial-merge heuristics or confirmation flows.

## Persistence

Store one active job workflow record in `chrome.storage.local`. Keep the storage shape simple:

```js
{
  workflowDrafts: {
    jobKey: "...",
    coverLetter: {
      data: {},
      editedText: ""
    },
    resume: {
      draft: {}
    }
  }
}
```

Derive `jobKey` from stable extracted-job values such as source URL, company, and title.

When the popup loads:

- If `jobKey` matches the current extracted job, restore both tab drafts.
- If it does not match, create a fresh workflow record.

When a different job is extracted, replace the workflow record. Do not build migration or compatibility behavior for older draft formats.

## PDF Compilation

Add one compiler module:

```js
compileLatexToPdf(latexSource)
```

Behavior:

1. Render LaTeX through `resumeTemplateAdapter.renderLatex(draft)`.
2. Send the `.tex` source to TeXLive.net using its multipart HTTP `POST` API.
3. If the response is a PDF, trigger a browser download with a clear resume filename.
4. If compilation fails, show TeXLive.net's useful error text in the popup.

Use one compiler path only. Do not add local compilation, alternative services, retries across providers, `.tex` fallback downloads, or automatic LaTeX repair.

Call TeXLive.net directly from the popup and add only the extension host permission needed for that request.

## Error Handling

Keep errors visible and direct:

- AI request or JSON parse failure: show a short popup error and preserve the existing resume draft.
- PDF compilation failure: show the compiler error and preserve the editable draft.
- Missing job, resume profile, API key, or model: reuse the current popup validation style.

## Testing

Add focused tests only:

- Template adapter renders the fixed resume structure.
- Structured values render with adapter-owned LaTeX formatting.
- Bullet text preserves inline snippets such as `\textbf{...}`.
- AI response merge changes only matching work-experience bullets.
- Tab switching preserves separate cover-letter and resume state.
- Matching job keys restore persisted drafts after reopening the popup.
- A different extracted job replaces the active draft record.
- TeXLive.net PDF success and compilation-error responses are handled with mocked fetch calls.
- Existing cover-letter behavior remains intact.

## Explicit Non-Goals

- AI rewriting for research, projects, skills, titles, or companies
- Multiple selectable templates
- User-provided LaTeX templates
- Arbitrary LaTeX parsing
- Full raw-LaTeX editing
- A local LaTeX compiler
- Compiler fallbacks
- `.tex` downloads
- Draft migrations or backward compatibility
- Production hardening for multiple users
