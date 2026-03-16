// CoverCraft AI — Popup Logic

document.addEventListener('DOMContentLoaded', init);

// ── State ─────────────────────────────────────────────
let currentJD = null;
let currentLetterData = null;

// ── Init ──────────────────────────────────────────────
async function init() {
  // Load saved settings
  const stored = await chrome.storage.local.get(['extractedJD', 'aiSettings', 'resumeData']);

  // Populate provider/model selectors
  setupProviderSelector(stored.aiSettings);

  // Check for previously extracted JD
  if (stored.extractedJD) {
    currentJD = stored.extractedJD;
    showJDPreview(currentJD);
    updateStatus('ready', 'Job description loaded');
    updateGenerateButton();
  }

  // Event listeners
  document.getElementById('extractBtn').addEventListener('click', handleExtract);
  document.getElementById('generateBtn').addEventListener('click', handleGenerate);
  document.getElementById('copyBtn').addEventListener('click', handleCopy);
  document.getElementById('downloadBtn').addEventListener('click', handleDownload);
  document.getElementById('settingsBtn').addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
  });
  document.getElementById('providerSelect').addEventListener('change', handleProviderChange);
  document.getElementById('modelSelect').addEventListener('change', saveAISettings);

  // Enable generate if resume is set
  updateGenerateButton();

  // Make JD fields editable and auto-save
  ['jdTitle', 'jdCompany', 'jdDesc'].forEach(id => {
    document.getElementById(id).addEventListener('input', () => {
      if (currentJD) {
        currentJD.jobTitle = document.getElementById('jdTitle').value;
        currentJD.company = document.getElementById('jdCompany').value;
        currentJD.description = document.getElementById('jdDesc').value;
        chrome.storage.local.set({ extractedJD: currentJD });
        updateGenerateButton();
      }
    });
  });
}

// ── Provider/Model Setup ──────────────────────────────
function setupProviderSelector(savedSettings) {
  const providerSelect = document.getElementById('providerSelect');
  const modelSelect = document.getElementById('modelSelect');

  if (savedSettings?.provider) {
    providerSelect.value = savedSettings.provider;
  }

  updateModelOptions(providerSelect.value, savedSettings?.model);
}

function handleProviderChange() {
  const provider = document.getElementById('providerSelect').value;
  updateModelOptions(provider);
  saveAISettings();
}

function updateModelOptions(providerId, savedModel) {
  const modelSelect = document.getElementById('modelSelect');
  const provider = AI_PROVIDERS[providerId];

  modelSelect.innerHTML = '';
  provider.models.forEach(m => {
    const opt = document.createElement('option');
    opt.value = m.id;
    opt.textContent = m.label;
    modelSelect.appendChild(opt);
  });

  if (savedModel && provider.models.some(m => m.id === savedModel)) {
    modelSelect.value = savedModel;
  }
}

function saveAISettings() {
  const settings = {
    provider: document.getElementById('providerSelect').value,
    model: document.getElementById('modelSelect').value
  };
  chrome.storage.local.set({ aiSettings: settings });
}

// ── Extract JD ────────────────────────────────────────
async function handleExtract() {
  const btn = document.getElementById('extractBtn');
  btn.disabled = true;
  btn.textContent = 'Extracting...';
  updateStatus('loading', 'Scanning page for job description...');

  try {
    const response = await chrome.runtime.sendMessage({ type: 'EXTRACT_JD' });

    if (response && response.success) {
      currentJD = response.data || await getStoredJD();
      showJDPreview(currentJD);
      updateStatus('ready', 'Job description extracted successfully');
      updateGenerateButton();
    } else {
      updateStatus('error', response?.error || 'Failed to extract. Try a job listing page.');
    }
  } catch (err) {
    updateStatus('error', 'Extraction failed: ' + err.message);
  } finally {
    btn.disabled = false;
    btn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg> Extract`;
  }
}

async function getStoredJD() {
  const result = await chrome.storage.local.get('extractedJD');
  return result.extractedJD;
}

function showJDPreview(jd) {
  document.getElementById('jdTitle').value = jd.jobTitle || '';
  document.getElementById('jdCompany').value = jd.company || '';
  document.getElementById('jdDesc').value = jd.description || '';
  document.getElementById('jdPreview').classList.remove('hidden');
}

// ── Generate Cover Letter ─────────────────────────────
async function handleGenerate() {
  const generateBtn = document.getElementById('generateBtn');
  const loadingState = document.getElementById('loadingState');
  const outputSection = document.getElementById('outputSection');

  // Get resume and API settings
  const stored = await chrome.storage.local.get(['resumeData', 'aiSettings', 'apiKeys']);
  const resumeData = stored.resumeData;
  const aiSettings = stored.aiSettings || {};
  const apiKeys = stored.apiKeys || {};

  const providerId = aiSettings.provider || document.getElementById('providerSelect').value;
  const modelId = aiSettings.model || document.getElementById('modelSelect').value;
  const apiKey = apiKeys[providerId];

  // Validations
  if (!resumeData || !resumeData.name) {
    showToast('Please fill in your resume in Settings first', 'error');
    return;
  }

  if (!apiKey) {
    showToast(`Please add your ${AI_PROVIDERS[providerId].name} API key in Settings`, 'error');
    return;
  }

  if (!currentJD || !currentJD.description) {
    showToast('Please extract a job description first', 'error');
    return;
  }

  // Show loading
  generateBtn.disabled = true;
  loadingState.classList.remove('hidden');
  outputSection.classList.add('hidden');
  updateStatus('loading', 'Generating personalized cover letter...');

  try {
    // Build prompt
    const { systemPrompt, userPrompt } = buildPrompt(resumeData, currentJD);

    // Call AI
    currentLetterData = await generateCoverLetter(providerId, apiKey, modelId, systemPrompt, userPrompt);

    // Show preview
    showLetterPreview(resumeData, currentLetterData);
    outputSection.classList.remove('hidden');
    updateStatus('ready', 'Cover letter generated successfully!');
    showToast('Cover letter generated!', 'success');
  } catch (err) {
    updateStatus('error', 'Generation failed: ' + err.message);
    showToast('Error: ' + err.message, 'error');
  } finally {
    generateBtn.disabled = false;
    loadingState.classList.add('hidden');
    updateGenerateButton();
  }
}

function showLetterPreview(resumeData, letter) {
  const preview = document.getElementById('outputPreview');

  let html = `<strong>${resumeData.name}</strong>\n`;
  html += `${resumeData.phone}\n`;
  html += `${resumeData.email}\n\n`;
  html += `Dear ${letter.company} Hiring Team,\n\n`;
  html += `I am ${resumeData.name}, a current Master's student in Computer Science and Engineering at the University at Buffalo (GPA: 4.0/4.0), with experience across ${letter.domain1}, ${letter.domain2}, ${letter.domain3} and ${letter.domain4}. I am writing to apply for the ${letter.role} at ${letter.company}. Here's a brief overview of my experience that has strong alignment with the requirements of this role:\n\n`;

  for (const bullet of letter.bullets) {
    const desc = bullet.desc.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    html += `  • <strong><u>${bullet.header}</u></strong>: ${desc}\n\n`;
  }

  html += `Thank you for your time and consideration. I am eager to bring the breadth of my experience in ${letter.broadDomain1} and ${letter.broadDomain2} to your team at ${letter.company} and look forward to hearing from you!\n\n`;
  html += `Best regards,\n${resumeData.name}`;

  preview.innerHTML = html;
}

// ── Copy & Download ───────────────────────────────────
async function handleCopy() {
  const preview = document.getElementById('outputPreview');
  const text = preview.innerText;

  try {
    await navigator.clipboard.writeText(text);
    showToast('Copied to clipboard!', 'success');
  } catch (err) {
    // Fallback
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
  const resumeData = stored.resumeData;

  if (!resumeData) return;

  try {
    const filename = generatePDF(resumeData, currentLetterData);
    showToast(`Downloaded: ${filename}`, 'success');
  } catch (err) {
    showToast('PDF error: ' + err.message, 'error');
  }
}

// ── Helpers ───────────────────────────────────────────
function updateStatus(type, message) {
  const bar = document.getElementById('statusBar');
  const text = document.getElementById('statusText');
  bar.className = 'status-bar status-' + type;
  text.textContent = message;
}

async function updateGenerateButton() {
  const btn = document.getElementById('generateBtn');
  const stored = await chrome.storage.local.get(['resumeData', 'apiKeys', 'aiSettings']);
  const hasResume = stored.resumeData && stored.resumeData.name;
  const providerId = stored.aiSettings?.provider || 'claude';
  const hasKey = stored.apiKeys && stored.apiKeys[providerId];
  const hasJD = currentJD && currentJD.description;

  btn.disabled = !(hasResume && hasKey && hasJD);

  if (!hasResume) {
    btn.title = 'Set up your resume in Settings first';
  } else if (!hasKey) {
    btn.title = 'Add your API key in Settings';
  } else if (!hasJD) {
    btn.title = 'Extract a job description first';
  } else {
    btn.title = 'Generate a personalized cover letter';
  }
}

function showToast(message, type = '') {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.className = 'toast show' + (type ? ` toast-${type}` : '');
  setTimeout(() => {
    toast.className = 'toast hidden';
  }, 3000);
}
