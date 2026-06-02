# Tailored Resume Workflow Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a second popup workflow that rewrites work-experience bullets for the active job, lets the user edit selected resume fields, and compiles the fixed LaTeX template to PDF through TeXLive.net.

**Architecture:** Keep the implementation intentionally small. Add four plain browser scripts: one fixed template adapter, one AI tailoring service with its prompt builder, one TeXLive.net compiler, and one job-keyed draft store. The existing popup wires those scripts into two independent tabs and persists each draft in `chrome.storage.local`.

**Tech Stack:** Manifest V3 Chrome extension, plain JavaScript, `chrome.storage.local`, existing AI provider abstraction, TeXLive.net multipart HTTP API, Node's built-in test runner.

---

## Minimalism Rules

- One fixed resume template adapter based on the provided LaTeX resume.
- One TeXLive.net compiler path.
- One active job-scoped workflow record.
- No template upload, arbitrary LaTeX parser, raw `.tex` editor, `.tex` download, fallback compiler, migration layer, or backward-compatibility branches.
- AI rewrites only work-experience bullets. Manual editing handles the other exposed fields.

### Task 1: Fixed Resume Template Adapter

**Files:**
- Create: `lib/resumeTemplateAdapter.js`
- Test: `test/resume-template-adapter.test.js`

- [x] Write tests that load the browser script through `vm`, call `createBaseDraft()`, render a modified draft, and assert:
  - fixed name, contact details, education, dates, and locations remain present;
  - headline, research title/organization/keywords, work role/company, project name/keywords, and technical skills render from structured draft fields;
  - plain fields escape LaTeX-sensitive characters;
  - bullet bodies preserve inline `\textbf{...}`.
- [x] Run `node --test test/resume-template-adapter.test.js` and confirm failure because the adapter does not exist.
- [x] Implement a single `resumeTemplateAdapter` global with `createBaseDraft()` and `renderLatex(draft)`.
- [x] Run `node --test test/resume-template-adapter.test.js` and confirm pass.

### Task 2: Resume AI Service, Compiler, And Draft Store

**Files:**
- Create: `lib/resumeTailoringService.js`
- Create: `lib/latexCompiler.js`
- Create: `lib/workflowDraftStore.js`
- Test: `test/resume-services.test.js`

- [x] Write tests that assert:
  - the tailoring prompt includes work entries and the JD, requests one or two `\textbf{}` highlights per bullet, and forbids fabricated facts or non-work changes;
  - tailoring JSON wrapped in a Markdown fence is parsed;
  - `mergeTailoredExperience()` replaces only bullets for matching work-entry IDs and rejects malformed shapes;
  - `createJobKey()` is stable for the same URL/company/title and `loadWorkflowDrafts()` resets on a different job;
  - `compileLatexToPdf()` sends multipart source to TeXLive.net, returns a PDF blob, and throws useful text errors.
- [x] Run `node --test test/resume-services.test.js` and confirm failure because the scripts do not exist.
- [x] Implement the smallest browser globals needed by those tests.
- [x] Run `node --test test/resume-services.test.js` and confirm pass.

### Task 3: Two-Tab Popup Integration

**Files:**
- Modify: `manifest.json`
- Modify: `popup/popup.html`
- Modify: `popup/popup.css`
- Modify: `popup/popup.js`
- Test: `test/popup-tailored-resume.test.js`

- [x] Write static popup tests asserting:
  - workflow tabs exist below the JD section;
  - cover-letter and resume panels are separate;
  - new browser scripts load before `popup.js`;
  - resume tailoring, editable-form, and compile handlers are wired;
  - manifest grants only the TeXLive.net host permission needed for compilation.
- [x] Run `node --test test/popup-tailored-resume.test.js` and confirm failure before editing production files.
- [x] Add the tab controls and panels. Keep the existing cover-letter markup inside its panel.
- [x] Add compact styles for active tabs, grouped resume fields, editable keyword inputs, bullet textareas, and compilation errors.
- [x] Wire popup state:
  - restore or reset one `workflowDrafts` record for the active job;
  - persist cover-letter data and edited text;
  - persist resume edits on input;
  - start each AI tailoring request from `resumeTemplateAdapter.createBaseDraft()`;
  - merge AI work bullets only after a successful response;
  - render the editable resume form;
  - compile and download the PDF through `compileLatexToPdf()`.
- [x] Run `node --test test/popup-tailored-resume.test.js test/popup-jd-preview.test.js` and confirm pass.

### Task 4: Verification And One Review Cycle

**Files:**
- Modify only files required by concrete reviewer findings.

- [x] Run syntax checks for all browser scripts with `node --check`.
- [x] Run `git diff --check`.
- [x] Run `node --test test/*.test.js`.
- [x] Dispatch one high-reasoning reviewer against the complete feature and approved design.
- [x] Fix concrete functional, simplicity, or requirement gaps found by the reviewer.
- [x] Re-run syntax checks, `git diff --check`, and `node --test test/*.test.js`.
- [x] Inspect the final diff against every approved-spec requirement and commit the implementation.
