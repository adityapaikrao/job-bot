const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const popupHtml = fs.readFileSync(path.join(root, 'popup/popup.html'), 'utf8');
const popupJs = fs.readFileSync(path.join(root, 'popup/popup.js'), 'utf8');
const popupCss = fs.readFileSync(path.join(root, 'popup/popup.css'), 'utf8');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));

test('places two workflow tabs after the extracted job section', () => {
  const jdSection = popupHtml.indexOf('id="jdSection"');
  const tabs = popupHtml.indexOf('class="workflow-tabs"');

  assert.ok(jdSection >= 0, 'expected extracted job section');
  assert.ok(tabs > jdSection, 'expected workflow tabs after the extracted job section');
  assert.match(popupHtml, /data-workflow-tab="cover-letter"/);
  assert.match(popupHtml, /data-workflow-tab="resume"/);
});

test('keeps cover letter and tailored resume in separate panels', () => {
  assert.match(popupHtml, /id="coverLetterPanel"[^>]*class="workflow-panel"/);
  assert.match(popupHtml, /id="resumePanel"[^>]*class="workflow-panel hidden"/);
  assert.match(popupHtml, /id="tailorResumeBtn"/);
  assert.match(popupHtml, /id="resumeDraftForm"/);
});

test('places the resume preview action above the form and the viewer below it', () => {
  const previewButton = popupHtml.indexOf('id="previewResumeBtn"');
  const draftForm = popupHtml.indexOf('id="resumeDraftForm"');
  const previewSection = popupHtml.indexOf('id="resumePreviewSection"');

  assert.ok(previewButton >= 0, 'expected Preview Resume PDF action');
  assert.ok(previewButton < draftForm, 'expected preview action above editable form');
  assert.ok(draftForm < previewSection, 'expected compiled preview below accordion editor');
  assert.match(popupHtml, /id="downloadResumeBtn"/);
  assert.match(popupHtml, /id="resumePdfPreview"/);
});

test('renders default-collapsed resume section accordions and a fixed-height PDF viewer', () => {
  assert.match(popupJs, /document\.createElement\('details'\)/);
  assert.match(popupJs, /document\.createElement\('summary'\)/);
  assert.doesNotMatch(popupJs, /\.open\s*=/);
  assert.match(popupCss, /\.resume-pdf-preview\s*\{[\s\S]*?height:\s*\d+px;/);
});

test('loads resume workflow scripts before popup logic', () => {
  const adapter = popupHtml.indexOf('../lib/resumeTemplateAdapter.js');
  const service = popupHtml.indexOf('../lib/resumeTailoringService.js');
  const store = popupHtml.indexOf('../lib/workflowDraftStore.js');
  const compiler = popupHtml.indexOf('../lib/latexCompiler.js');
  const popup = popupHtml.indexOf('src="popup.js"');

  assert.ok(adapter >= 0 && adapter < popup);
  assert.ok(service >= 0 && service < popup);
  assert.ok(store >= 0 && store < popup);
  assert.ok(compiler >= 0 && compiler < popup);
});

test('wires resume tailoring, editable form persistence, and preview compilation', () => {
  assert.match(popupJs, /tailorResumeBtn'\)\.addEventListener\('click', handleTailorResume\)/);
  assert.match(popupJs, /previewResumeBtn'\)\.addEventListener\('click', handlePreviewResume\)/);
  assert.match(popupJs, /downloadResumeBtn'\)\.addEventListener\('click', handleDownloadResume\)/);
  assert.match(popupJs, /renderResumeDraftForm/);
  assert.match(popupJs, /persistWorkflowDrafts/);
  assert.match(popupJs, /compileLatexToPdf/);
});

test('previews one compiled resume blob and downloads that existing preview only', () => {
  const previewHandler = popupJs.slice(
    popupJs.indexOf('async function handlePreviewResume()'),
    popupJs.indexOf('function handleDownloadResume()')
  );
  const downloadHandler = popupJs.slice(
    popupJs.indexOf('function handleDownloadResume()'),
    popupJs.indexOf('function renderResumeDraftForm')
  );

  assert.match(popupJs, /let currentResumePdfBlob = null;/);
  assert.match(popupJs, /let currentResumePdfUrl = null;/);
  assert.match(previewHandler, /compileLatexToPdf\(latexSource\)/);
  assert.match(previewHandler, /showResumePreview\(pdfBlob\)/);
  assert.doesNotMatch(previewHandler, /downloadBlob\(/);
  assert.match(downloadHandler, /downloadBlob\(currentResumePdfBlob, buildResumeFilename\(\)\)/);
  assert.doesNotMatch(downloadHandler, /compileLatexToPdf/);
});

test('invalidates the resume preview on edits and revokes its object URL', () => {
  assert.match(popupJs, /currentResumePdfUrl = URL\.createObjectURL\(pdfBlob\)/);
  assert.match(popupJs, /document\.getElementById\('resumePdfPreview'\)\.src = currentResumePdfUrl/);
  assert.match(popupJs, /document\.getElementById\('resumePreviewSection'\)\.classList\.remove\('hidden'\)/);
  assert.match(popupJs, /function clearResumePreview\(\)/);
  assert.match(popupJs, /URL\.revokeObjectURL\(currentResumePdfUrl\)/);
  assert.match(popupJs, /if \(section\) section\.classList\.add\('hidden'\)/);
  assert.match(popupJs, /onChange\(input\.value\);\s*currentResumeDraftVersion \+= 1;\s*clearResumePreview\(\);/);
  assert.match(popupJs, /window\.addEventListener\('unload', clearResumePreview\)/);
});

test('ignores a compiled preview if the resume changes while compilation is pending', () => {
  assert.match(popupJs, /let currentResumeDraftVersion = 0;/);
  assert.match(popupJs, /const previewDraftVersion = currentResumeDraftVersion;/);
  assert.match(popupJs, /if \(currentResumeDraftVersion !== previewDraftVersion\) return;/);
  assert.match(popupJs, /currentResumeDraftVersion \+= 1;/);
});

test('preserves same-job drafts and ignores stale AI results', () => {
  assert.match(popupJs, /ensureJDJobKey/);
  assert.match(popupJs, /loadWorkflowDrafts\(currentJD, currentWorkflowDrafts\)/);
  assert.match(popupJs, /const requestJobKey = currentWorkflowDrafts\.jobKey/);
  assert.match(popupJs, /if \(currentWorkflowDrafts\.jobKey !== requestJobKey\) return;/);
  assert.doesNotMatch(popupJs, /restoreWorkflowDrafts\(currentWorkflowDrafts\)/);
  assert.match(popupJs, /Object\.keys\(currentWorkflowDrafts\.coverLetter\.data \|\| \{\}\)\.length/);
});

test('grants only the TeXLive.net host permission needed for compilation', () => {
  assert.deepEqual(manifest.host_permissions, ['https://texlive.net/*']);
});
