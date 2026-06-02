# Resume PDF Preview Design

## Goal

Let the user review a compiled tailored resume inside the extension popup before downloading it. Make the resume editor easier to navigate by collapsing its field groups.

Keep the change intentionally small. Reuse the existing resume draft, LaTeX adapter, and TeXLive.net compiler. Do not add a second compiler, alternate download path, persisted PDF storage, or fallback behavior.

## User Flow

In the **Tailor Resume** tab:

1. The user tailors a resume and edits its fields.
2. The user clicks **Preview Resume PDF**.
3. The popup renders the current draft with the existing adapter and compiles it through the existing TeXLive.net integration.
4. On success, the popup immediately shows the compiled PDF in a fixed-height, vertically scrollable embedded viewer below the accordion editor.
5. The popup shows a **Download PDF** button next to the preview heading above that viewer.
6. The user reviews the PDF and optionally downloads the exact blob displayed in the viewer.

The compile action must not download a file automatically.

## Resume Editor

Place **Preview Resume PDF** above the editable resume form so it remains easy to reach. Place the compiled preview area below the accordion editor so the viewer does not interrupt navigation between the action and editable sections.

Render these existing form groups as section-level accordions:

- Header
- Research Experience
- Work Experience
- Projects
- Technical Skills

All five accordions start collapsed whenever the draft form is rendered. Opening an accordion reveals its existing editable fields. Do not make individual fields collapsible.

## PDF Preview State

Keep the current compiled PDF as one in-memory blob and one object URL owned by the popup:

```js
let currentResumePdfBlob = null;
let currentResumePdfUrl = null;
```

When compilation succeeds:

- Revoke the previous object URL, if one exists.
- Save the returned blob.
- Create an object URL for the blob.
- Assign the URL to the embedded PDF viewer.
- Reveal the preview area and **Download PDF** button.

When the user clicks **Download PDF**, download `currentResumePdfBlob`. Do not compile again.

When any resume field changes:

- Clear the current preview blob.
- Revoke its object URL.
- Hide the preview area.
- Require the user to click **Preview Resume PDF** again before downloading.

When the popup unloads, revoke any remaining object URL.

Do not persist generated PDF blobs or URLs in `chrome.storage.local`.

## Errors

Reuse the existing resume error area. If compilation fails, show the TeXLive.net error and do not reveal a new preview or download button.

## Testing

Add focused tests that verify:

- The resume form groups render as default-collapsed section accordions.
- The preview action appears above the editable form.
- Preview compilation renders a PDF without automatically downloading it.
- Download uses the already-previewed blob.
- Editing any resume field invalidates and hides the current preview.
- A successful preview revokes the prior object URL before replacing it.
- Popup unload revokes the current object URL.

Smoke-test the popup layout in the in-app browser after implementation.
