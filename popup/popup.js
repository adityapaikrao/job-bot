// CoverCraft AI - Popup Logic

document.addEventListener('DOMContentLoaded', init);

let currentJD = null;
let currentLetterData = null;
let currentResumeDraft = null;
let currentWorkflowDrafts = null;
let currentResumePdfBlob = null;
let currentResumePdfUrl = null;
let currentResumeDraftVersion = 0;

async function init() {
  const stored = await chrome.storage.local.get(['extractedJD', 'workflowDrafts']);

  if (stored.extractedJD) {
    currentJD = ensureJDJobKey(stored.extractedJD);
    await chrome.storage.local.set({ extractedJD: currentJD });
    showJDPreview(currentJD);
    await restoreWorkflowDrafts(stored.workflowDrafts);
    updateStatus('ready', 'Job description loaded');
  }

  document.getElementById('extractBtn').addEventListener('click', handleExtract);
  document.getElementById('generateBtn').addEventListener('click', handleGenerate);
  document.getElementById('copyBtn').addEventListener('click', handleCopy);
  document.getElementById('downloadBtn').addEventListener('click', handleDownload);
  document.getElementById('tailorResumeBtn').addEventListener('click', handleTailorResume);
  document.getElementById('previewResumeBtn').addEventListener('click', handlePreviewResume);
  document.getElementById('downloadResumeBtn').addEventListener('click', handleDownloadResume);
  document.getElementById('outputPreview').addEventListener('input', handleCoverLetterEdit);
  document.getElementById('settingsBtn').addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
  });

  document.querySelectorAll('[data-workflow-tab]').forEach((button) => {
    button.addEventListener('click', () => switchWorkflowTab(button.dataset.workflowTab));
  });

  ['jdTitle', 'jdCompany', 'jdDesc'].forEach((id) => {
    document.getElementById(id).addEventListener('input', async () => {
      if (!currentJD) return;

      currentJD.jobTitle = document.getElementById('jdTitle').value;
      currentJD.company = document.getElementById('jdCompany').value;
      currentJD.description = document.getElementById('jdDesc').value;
      await chrome.storage.local.set({ extractedJD: currentJD });
      updateActionButtons();
    });
  });

  updateActionButtons();
}

window.addEventListener('unload', clearResumePreview);

// Job description extraction

async function handleExtract() {
  const btn = document.getElementById('extractBtn');
  btn.disabled = true;
  btn.textContent = 'Extracting...';
  updateStatus('loading', 'Scanning page for job description...');

  try {
    const response = await chrome.runtime.sendMessage({ type: 'EXTRACT_JD' });

    if (response && response.success) {
      currentJD = ensureJDJobKey(response.data || await getStoredJD());
      showJDPreview(currentJD);
      const previousJobKey = currentWorkflowDrafts?.jobKey;
      currentWorkflowDrafts = loadWorkflowDrafts(currentJD, currentWorkflowDrafts);
      if (currentWorkflowDrafts.jobKey !== previousJobKey) {
        clearWorkflowViews();
      } else {
        restoreWorkflowViews();
      }
      await persistWorkflowDrafts();
      updateStatus('ready', 'Job description extracted successfully');
      updateActionButtons();
    } else {
      updateStatus('error', response?.error || 'Failed to extract. Try a job listing page.');
    }
  } catch (err) {
    updateStatus('error', 'Extraction failed: ' + err.message);
  } finally {
    btn.disabled = false;
    btn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg> Extract`;
  }
}

async function getStoredJD() {
  const result = await chrome.storage.local.get('extractedJD');
  return result.extractedJD;
}

function ensureJDJobKey(jd) {
  return jd.jobKey ? jd : { ...jd, jobKey: createJobKey(jd) };
}

function showJDPreview(jd) {
  document.getElementById('jdTitle').value = jd.jobTitle || '';
  document.getElementById('jdCompany').value = jd.company || '';
  document.getElementById('jdDesc').value = jd.description || '';
  document.getElementById('jdPreview').classList.remove('hidden');
}

// Workflow drafts

async function restoreWorkflowDrafts(storedWorkflowDrafts) {
  currentWorkflowDrafts = loadWorkflowDrafts(currentJD, storedWorkflowDrafts);
  restoreWorkflowViews();
  await persistWorkflowDrafts();
}

function restoreWorkflowViews() {
  currentLetterData = currentWorkflowDrafts.coverLetter.data;
  currentResumeDraft = currentWorkflowDrafts.resume.draft;

  document.getElementById('outputPreview').value = currentWorkflowDrafts.coverLetter.editedText;
  if (Object.keys(currentWorkflowDrafts.coverLetter.data || {}).length) {
    document.getElementById('outputSection').classList.remove('hidden');
  } else {
    document.getElementById('outputSection').classList.add('hidden');
  }

  if (currentResumeDraft) {
    renderResumeDraftForm(currentResumeDraft);
  } else {
    document.getElementById('resumeDraftSection').classList.add('hidden');
  }
}

async function persistWorkflowDrafts() {
  if (!currentWorkflowDrafts) return;
  await chrome.storage.local.set({ workflowDrafts: currentWorkflowDrafts });
}

function clearWorkflowViews() {
  currentLetterData = null;
  currentResumeDraft = null;
  document.getElementById('outputPreview').value = '';
  document.getElementById('outputSection').classList.add('hidden');
  document.getElementById('resumeDraftForm').innerHTML = '';
  document.getElementById('resumeDraftSection').classList.add('hidden');
  currentResumeDraftVersion += 1;
  clearResumePreview();
  showResumeError('');
}

function switchWorkflowTab(tabId) {
  const showResume = tabId === 'resume';
  document.getElementById('coverLetterPanel').classList.toggle('hidden', showResume);
  document.getElementById('resumePanel').classList.toggle('hidden', !showResume);

  document.querySelectorAll('[data-workflow-tab]').forEach((button) => {
    const isActive = button.dataset.workflowTab === tabId;
    button.classList.toggle('active', isActive);
    button.setAttribute('aria-selected', String(isActive));
  });
}

// Cover letter

async function handleGenerate() {
  const generateBtn = document.getElementById('generateBtn');
  const loadingState = document.getElementById('loadingState');
  const outputSection = document.getElementById('outputSection');
  const context = await getAIContext(true);

  if (!context) return;
  const requestJobKey = currentWorkflowDrafts.jobKey;

  generateBtn.disabled = true;
  loadingState.classList.remove('hidden');
  outputSection.classList.add('hidden');
  updateStatus('loading', 'Generating personalized cover letter...');

  try {
    const { systemPrompt, userPrompt } = buildPrompt(context.resumeData, currentJD);
    const rawLetterData = await generateCoverLetter(
      context.providerId,
      context.apiKey,
      context.modelId,
      systemPrompt,
      userPrompt
    );
    if (currentWorkflowDrafts.jobKey !== requestJobKey) return;

    currentLetterData = sanitizeLetterData(rawLetterData);
    showLetterPreview(context.resumeData, currentLetterData);
    outputSection.classList.remove('hidden');
    currentWorkflowDrafts.coverLetter.data = currentLetterData;
    currentWorkflowDrafts.coverLetter.editedText = document.getElementById('outputPreview').value;
    await persistWorkflowDrafts();
    updateStatus('ready', 'Cover letter generated successfully!');
    showToast('Cover letter generated!', 'success');
  } catch (err) {
    updateStatus('error', 'Generation failed: ' + err.message);
    showToast('Error: ' + err.message, 'error');
  } finally {
    loadingState.classList.add('hidden');
    updateActionButtons();
  }
}

function showLetterPreview(resumeData, letter) {
  const preview = document.getElementById('outputPreview');
  const closingDomains = formatClosingDomains(letter.broadDomain1, letter.broadDomain2);

  let text = `${resumeData.name}\n`;
  text += `${resumeData.phone}\n`;
  text += `${resumeData.email}\n\n`;
  text += `Dear ${letter.company} Hiring Team,\n\n`;
  text += `I am ${resumeData.name}, a current Master's student in Computer Science and Engineering at the University at Buffalo (GPA: 4.0/4.0), with experience across ${letter.domain1}, ${letter.domain2}, ${letter.domain3} and ${letter.domain4}. I am writing to apply for the ${letter.role} role at ${letter.company}. Here's a brief overview of my experience that has strong alignment with the requirements of this role:\n\n`;

  for (const bullet of letter.bullets) {
    const header = stripMarkdownBoldMarkers(bullet.header || '');
    const desc = stripMarkdownBoldMarkers(bullet.desc || '');
    text += `• ${header}: ${desc}\n\n`;
  }

  text += `Thank you for your time and consideration. I am eager to bring the breadth of my experience in ${closingDomains} to your team at ${letter.company} and look forward to hearing from you!\n\n`;
  text += `Best regards,\n${resumeData.name}`;

  preview.value = text;
}

function stripMarkdownBoldMarkers(text) {
  return String(text).replace(/\*\*(.*?)\*\*/g, '$1');
}

async function handleCoverLetterEdit() {
  if (!currentWorkflowDrafts) return;
  currentWorkflowDrafts.coverLetter.editedText = document.getElementById('outputPreview').value;
  await persistWorkflowDrafts();
}

async function handleCopy() {
  const text = document.getElementById('outputPreview').value;

  try {
    await navigator.clipboard.writeText(text);
    showToast('Copied to clipboard!', 'success');
  } catch (err) {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    showToast('Copied to clipboard!', 'success');
  }
}

async function handleDownload() {
  if (!currentLetterData) return;

  const stored = await chrome.storage.local.get('resumeData');
  if (!stored.resumeData) return;

  try {
    const editedText = document.getElementById('outputPreview').value;
    const filename = generatePDF(stored.resumeData, currentLetterData, editedText);
    showToast(`Downloaded: ${filename}`, 'success');
  } catch (err) {
    showToast('PDF error: ' + err.message, 'error');
  }
}

// Resume tailoring

async function handleTailorResume() {
  const tailorBtn = document.getElementById('tailorResumeBtn');
  const loadingState = document.getElementById('resumeLoadingState');
  const context = await getAIContext(false);

  if (!context) return;
  const requestJobKey = currentWorkflowDrafts.jobKey;

  tailorBtn.disabled = true;
  loadingState.classList.remove('hidden');
  showResumeError('');
  updateStatus('loading', 'Tailoring work-experience bullets...');

  try {
    const baseDraft = resumeTemplateAdapter.createBaseDraft();
    const { systemPrompt, userPrompt } = buildResumeTailoringPrompt(baseDraft, currentJD);
    const tailoredData = await generateTailoredResume(
      context.providerId,
      context.apiKey,
      context.modelId,
      systemPrompt,
      userPrompt
    );
    if (currentWorkflowDrafts.jobKey !== requestJobKey) return;

    currentResumeDraft = mergeTailoredExperience(baseDraft, tailoredData);
    currentWorkflowDrafts.resume.draft = currentResumeDraft;
    currentResumeDraftVersion += 1;
    clearResumePreview();
    renderResumeDraftForm(currentResumeDraft);
    await persistWorkflowDrafts();
    updateStatus('ready', 'Resume tailored successfully!');
    showToast('Resume tailored!', 'success');
  } catch (err) {
    showResumeError(err.message);
    updateStatus('error', 'Resume tailoring failed');
  } finally {
    loadingState.classList.add('hidden');
    updateActionButtons();
  }
}

async function handlePreviewResume() {
  if (!currentResumeDraft) return;

  const btn = document.getElementById('previewResumeBtn');
  const previewDraftVersion = currentResumeDraftVersion;
  btn.disabled = true;
  btn.textContent = 'Compiling Preview...';
  clearResumePreview();
  showResumeError('');

  try {
    const latexSource = resumeTemplateAdapter.renderLatex(currentResumeDraft);
    const pdfBlob = await compileLatexToPdf(latexSource);
    if (currentResumeDraftVersion !== previewDraftVersion) return;

    showResumePreview(pdfBlob);
    showToast('Resume preview ready!', 'success');
  } catch (err) {
    showResumeError(err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Preview Resume PDF';
  }
}

function handleDownloadResume() {
  if (!currentResumePdfBlob) return;

  downloadBlob(currentResumePdfBlob, buildResumeFilename());
  showToast('Resume PDF downloaded!', 'success');
}

function showResumePreview(pdfBlob) {
  clearResumePreview();
  currentResumePdfBlob = pdfBlob;
  currentResumePdfUrl = URL.createObjectURL(pdfBlob);
  document.getElementById('resumePdfPreview').src = currentResumePdfUrl;
  document.getElementById('resumePreviewSection').classList.remove('hidden');
}

function clearResumePreview() {
  if (currentResumePdfUrl) {
    URL.revokeObjectURL(currentResumePdfUrl);
  }

  currentResumePdfBlob = null;
  currentResumePdfUrl = null;

  const preview = document.getElementById('resumePdfPreview');
  const section = document.getElementById('resumePreviewSection');
  if (preview) preview.removeAttribute('src');
  if (section) section.classList.add('hidden');
}

function renderResumeDraftForm(draft) {
  const form = document.getElementById('resumeDraftForm');
  form.innerHTML = '';

  form.appendChild(createResumeGroup('Header', [
    createResumeField('Resume headline', draft.headline, (value) => {
      draft.headline = value;
    })
  ]));

  form.appendChild(createResumeGroup('Research Experience', [
    createResumeEntry([
      createResumeField('Title', draft.research.title, (value) => {
        draft.research.title = value;
      }),
      createResumeField('Organization', draft.research.organization, (value) => {
        draft.research.organization = value;
      }),
      createKeywordsField('Keywords', draft.research.keywords, (keywords) => {
        draft.research.keywords = keywords;
      }),
      ...createBulletFields(draft.research.bullets)
    ])
  ]));

  form.appendChild(createResumeGroup(
    'Work Experience',
    draft.experience.map((entry) => createResumeEntry([
      createResumeField('Role title', entry.roleTitle, (value) => {
        entry.roleTitle = value;
      }),
      createResumeField('Company', entry.company, (value) => {
        entry.company = value;
      }),
      ...createBulletFields(entry.bullets)
    ]))
  ));

  form.appendChild(createResumeGroup(
    'Projects',
    draft.projects.map((project) => createResumeEntry([
      createResumeField('Project name', project.name, (value) => {
        project.name = value;
      }),
      createKeywordsField('Keywords', project.keywords, (keywords) => {
        project.keywords = keywords;
      }),
      ...createBulletFields(project.bullets)
    ]))
  ));

  form.appendChild(createResumeGroup(
    'Technical Skills',
    draft.technicalSkills.map((skill) => createResumeEntry([
      createResumeField('Category', skill.category, (value) => {
        skill.category = value;
      }),
      createResumeField('Skills', skill.value, (value) => {
        skill.value = value;
      }, true)
    ]))
  ));

  document.getElementById('resumeDraftSection').classList.remove('hidden');
}

function createResumeGroup(title, children) {
  const section = document.createElement('details');
  section.className = 'section resume-group';

  const heading = document.createElement('summary');
  heading.textContent = title;
  section.appendChild(heading);

  children.forEach((child) => section.appendChild(child));
  return section;
}

function createResumeEntry(fields) {
  const entry = document.createElement('div');
  entry.className = 'resume-entry';
  fields.forEach((field) => entry.appendChild(field));
  return entry;
}

function createKeywordsField(label, keywords, onChange) {
  return createResumeField(label, keywords.join(', '), (value) => {
    onChange(value.split(',').map((keyword) => keyword.trim()).filter(Boolean));
  });
}

function createBulletFields(bullets) {
  return bullets.map((bullet, index) => createResumeField(`Bullet ${index + 1}`, bullet, (value) => {
    bullets[index] = value;
  }, true));
}

function createResumeField(label, value, onChange, multiline = false) {
  const wrapper = document.createElement('div');
  wrapper.className = 'resume-field';

  const fieldLabel = document.createElement('label');
  fieldLabel.textContent = label;

  const input = document.createElement(multiline ? 'textarea' : 'input');
  if (multiline) input.rows = 3;
  input.value = value || '';
  input.addEventListener('input', async () => {
    onChange(input.value);
    currentResumeDraftVersion += 1;
    clearResumePreview();
    currentWorkflowDrafts.resume.draft = currentResumeDraft;
    await persistWorkflowDrafts();
  });

  wrapper.appendChild(fieldLabel);
  wrapper.appendChild(input);
  return wrapper;
}

function showResumeError(message) {
  const error = document.getElementById('resumeError');
  error.textContent = message;
  error.classList.toggle('hidden', !message);
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function buildResumeFilename() {
  const company = filenamePart(currentJD?.company || 'Company');
  const role = filenamePart(currentJD?.jobTitle || 'Role');
  return `Aditya_Paikrao_${company}-${role}_Resume.pdf`;
}

function filenamePart(value) {
  return String(value).trim().replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, '') || 'Resume';
}

// Shared helpers

async function getAIContext(requireResumeProfile) {
  const stored = await chrome.storage.local.get(['resumeData', 'aiSettings', 'apiKeys']);
  const providerId = stored.aiSettings?.provider;
  const modelId = stored.aiSettings?.model;
  const apiKey = providerId && stored.apiKeys?.[providerId];

  if (!providerId || !modelId || !AI_PROVIDERS[providerId]) {
    showToast('Select your default provider and model in Settings first', 'error');
    return null;
  }

  if (requireResumeProfile && (!stored.resumeData || !stored.resumeData.name)) {
    showToast('Please fill in your resume in Settings first', 'error');
    return null;
  }

  if (!apiKey) {
    showToast(`Please add your ${AI_PROVIDERS[providerId].name} API key in Settings`, 'error');
    return null;
  }

  if (!currentJD || !currentJD.description) {
    showToast('Please extract a job description first', 'error');
    return null;
  }

  return { resumeData: stored.resumeData, providerId, modelId, apiKey };
}

async function updateActionButtons() {
  const stored = await chrome.storage.local.get(['resumeData', 'apiKeys', 'aiSettings']);
  const providerId = stored.aiSettings?.provider;
  const hasModel = Boolean(stored.aiSettings?.model);
  const hasKey = Boolean(providerId && stored.apiKeys?.[providerId]);
  const hasJD = Boolean(currentJD?.description);
  const hasResumeProfile = Boolean(stored.resumeData?.name);

  const generateBtn = document.getElementById('generateBtn');
  generateBtn.disabled = !(hasResumeProfile && hasModel && hasKey && hasJD);

  const tailorBtn = document.getElementById('tailorResumeBtn');
  tailorBtn.disabled = !(hasModel && hasKey && hasJD);
}

function updateStatus(type, message) {
  const bar = document.getElementById('statusBar');
  const text = document.getElementById('statusText');
  bar.className = 'status-bar status-' + type;
  text.textContent = message;
}

function showToast(message, type = '') {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.className = 'toast show' + (type ? ` toast-${type}` : '');
  setTimeout(() => {
    toast.className = 'toast hidden';
  }, 3000);
}
