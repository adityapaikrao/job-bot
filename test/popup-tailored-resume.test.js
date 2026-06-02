const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const popupHtml = fs.readFileSync(path.join(root, 'popup/popup.html'), 'utf8');
const popupJs = fs.readFileSync(path.join(root, 'popup/popup.js'), 'utf8');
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
  assert.match(popupHtml, /id="compileResumeBtn"/);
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

test('wires resume tailoring, editable form persistence, and compilation', () => {
  assert.match(popupJs, /tailorResumeBtn'\)\.addEventListener\('click', handleTailorResume\)/);
  assert.match(popupJs, /compileResumeBtn'\)\.addEventListener\('click', handleCompileResume\)/);
  assert.match(popupJs, /renderResumeDraftForm/);
  assert.match(popupJs, /persistWorkflowDrafts/);
  assert.match(popupJs, /compileLatexToPdf/);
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
