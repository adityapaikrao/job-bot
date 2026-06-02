# Resume PDF Preview Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a scrollable in-popup preview for the compiled tailored-resume PDF and make the resume editor easier to navigate with default-collapsed section accordions.

**Architecture:** Keep the existing fixed LaTeX adapter and TeXLive.net compiler unchanged. Update the resume popup panel so compilation stores one in-memory PDF blob and object URL, renders that URL in a viewer below the accordion editor, and downloads only the currently previewed blob. Reuse the existing resume form renderer and turn each existing group into a native `<details>` accordion.

**Tech Stack:** Manifest V3 Chrome extension, plain JavaScript, HTML, CSS, browser `Blob` object URLs, Node's built-in test runner.

---

## Minimalism Rules

- Reuse the existing TeXLive.net compiler.
- Keep exactly one in-memory preview blob and one object URL.
- Use native `<details>` accordions for the five existing field groups.
- Do not persist PDFs or object URLs.
- Do not add a fallback compiler, alternate download path, compatibility layer, migration logic, or new abstraction module.

### Task 1: Resume Preview Markup And Accordion Structure

**Files:**
- Modify: `test/popup-tailored-resume.test.js`
- Modify: `popup/popup.html`
- Modify: `popup/popup.css`
- Modify: `popup/popup.js`

- [x] Add static popup tests asserting:
  - the resume panel contains `previewResumeBtn`, followed by `resumeDraftForm`, followed by `resumePreviewSection`;
  - the preview section contains `downloadResumeBtn` and `resumePdfPreview`;
  - `createResumeGroup()` creates a `<details>` element with a `<summary>` and does not set `open`;
  - the popup styles define a fixed-height `.resume-pdf-preview`.
- [x] Run `node --test test/popup-tailored-resume.test.js` and confirm failure because the preview markup and accordion rendering do not exist.
- [x] Replace the current compile button with **Preview Resume PDF** above `resumeDraftForm`. Add a hidden preview section below the form with a **Download PDF** button and PDF iframe.
- [x] Change `createResumeGroup()` to render native default-collapsed `<details>` accordions with `<summary>` headings.
- [x] Add compact accordion and fixed-height PDF viewer styles.
- [x] Run `node --test test/popup-tailored-resume.test.js` and confirm the structure tests pass.

### Task 2: Preview Blob Lifecycle And Download

**Files:**
- Modify: `test/popup-tailored-resume.test.js`
- Modify: `popup/popup.js`

- [x] Add static popup tests asserting:
  - the popup stores `currentResumePdfBlob` and `currentResumePdfUrl`;
  - preview compilation calls `compileLatexToPdf()`, stores the returned blob, creates an object URL, assigns it to `resumePdfPreview`, and reveals `resumePreviewSection`;
  - preview compilation does not call `downloadBlob()`;
  - `handleDownloadResume()` downloads `currentResumePdfBlob` without compiling;
  - resume field edits call `clearResumePreview()`;
  - `clearResumePreview()` revokes the prior URL and hides the preview;
  - popup unload calls `clearResumePreview()`.
  - late compilation responses are ignored if the resume changes while compilation is pending.
- [x] Run `node --test test/popup-tailored-resume.test.js` and confirm failure because the blob lifecycle does not exist.
- [x] Add `currentResumePdfBlob`, `currentResumePdfUrl`, `showResumePreview()`, and `clearResumePreview()`.
- [x] Wire **Preview Resume PDF** to compile and render the current draft without downloading.
- [x] Wire **Download PDF** to download the current preview blob.
- [x] Clear the preview after any resume field edit and on popup unload.
- [x] Ignore late compilation responses after resume edits with one draft-version counter.
- [x] Run `node --test test/popup-tailored-resume.test.js` and confirm the lifecycle tests pass.

### Task 3: Verification

**Files:**
- Modify only files required by concrete verification findings.

- [x] Run syntax checks:

```bash
node --check popup/popup.js
```

- [x] Run the full test suite:

```bash
node --test test/*.test.js
```

- [x] Run whitespace validation:

```bash
git diff --check
```

- [x] Open the popup through a local server in the in-app browser and verify:
  - the Tailor Resume tab shows the preview action above the editor;
  - the five resume sections are collapsed by default once a draft form is rendered;
  - the preview area is positioned below the accordion editor;
  - the PDF viewer has a fixed height and the download action is visually grouped with the preview.
- [x] Review the final diff against `docs/superpowers/specs/2026-06-02-resume-pdf-preview-design.md`.
- [x] Commit the implementation.
