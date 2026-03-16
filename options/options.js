// CoverCraft AI — Options Logic

document.addEventListener('DOMContentLoaded', init);

const DYNAMIC_FIELDS = {
  experience: {
    containerId: 'experienceContainer',
    addButtonId: 'addExperienceBtn',
    placeholder: 'Describe one role. Include impact, metrics, and technologies used.',
    rows: 6,
    ariaLabel: 'Work experience entry'
  },
  projects: {
    containerId: 'projectsContainer',
    addButtonId: 'addProjectBtn',
    placeholder: 'Describe one project and why it is relevant.',
    rows: 4,
    ariaLabel: 'Project entry'
  }
};

async function init() {
  // Navigation
  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // Password toggles
  document.querySelectorAll('.toggle-visibility').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const input = btn.previousElementSibling;
      const type = input.getAttribute('type') === 'password' ? 'text' : 'password';
      input.setAttribute('type', type);
      
      const svg = btn.querySelector('svg');
      if (type === 'text') {
        svg.innerHTML = '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/>';
      } else {
        svg.innerHTML = '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>';
      }
    });
  });

  setupProviderSelector();
  document.getElementById('providerSelect').addEventListener('change', handleProviderChange);

  // Load Data
  await loadData();

  document.getElementById('resAttendingUniversity').addEventListener('change', handleAttendingToggle);

  // Dynamic field add buttons
  Object.keys(DYNAMIC_FIELDS).forEach((fieldKey) => {
    const { addButtonId } = DYNAMIC_FIELDS[fieldKey];
    document.getElementById(addButtonId).addEventListener('click', () => {
      appendDynamicEntry(fieldKey, '');
    });
  });

  // Save Buttons
  document.getElementById('saveResumeBtn').addEventListener('click', saveResume);
  document.getElementById('saveKeysBtn').addEventListener('click', saveAPIKeys);
}

function switchTab(tabId) {
  // Update nav
  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tabId);
  });

  // Update panes
  document.querySelectorAll('.tab-pane').forEach(pane => {
    pane.classList.toggle('active', pane.id === `tab-${tabId}`);
  });
}

async function loadData() {
  const stored = await chrome.storage.local.get(['resumeData', 'apiKeys', 'aiSettings']);
  const resumeData = stored.resumeData || {};

  // Load Resume
  document.getElementById('resName').value = resumeData.name || '';
  document.getElementById('resEmail').value = resumeData.email || '';
  document.getElementById('resPhone').value = resumeData.phone || '';
  document.getElementById('resSkills').value = resumeData.skills || '';
  document.getElementById('resUniversity').value = resumeData.universityName || '';
  document.getElementById('resGpa').value = resumeData.gpa || '';
  document.getElementById('resAttendingUniversity').checked = resumeData.isAttendingUniversity !== false;
  document.getElementById('resJobTitle').value = resumeData.jobTitle || '';
  document.getElementById('resEducation').value = resumeData.education || '';

  handleAttendingToggle();

  renderDynamicEntries('experience', normalizeEntries(resumeData.experience));
  renderDynamicEntries('projects', normalizeEntries(resumeData.projects));

  // Load API Keys
  if (stored.apiKeys) {
    document.getElementById('key-claude').value = stored.apiKeys.claude || '';
    document.getElementById('key-openai').value = stored.apiKeys.openai || '';
    document.getElementById('key-gemini').value = stored.apiKeys.gemini || '';
  }

  const savedProvider = stored.aiSettings?.provider;
  const fallbackProvider = AI_PROVIDERS[savedProvider] ? savedProvider : 'gemini';
  const savedModel = stored.aiSettings?.model;
  document.getElementById('providerSelect').value = fallbackProvider;
  updateModelOptions(fallbackProvider, savedModel);
}

async function saveResume() {
  const btn = document.getElementById('saveResumeBtn');
  const originalText = btn.textContent;
  btn.textContent = 'Saving...';
  btn.disabled = true;

  const resumeData = {
    name: document.getElementById('resName').value.trim(),
    email: document.getElementById('resEmail').value.trim(),
    phone: document.getElementById('resPhone').value.trim(),
    skills: document.getElementById('resSkills').value.trim(),
    universityName: document.getElementById('resUniversity').value.trim(),
    gpa: document.getElementById('resGpa').value.trim(),
    isAttendingUniversity: document.getElementById('resAttendingUniversity').checked,
    jobTitle: document.getElementById('resJobTitle').value.trim(),
    experience: collectDynamicEntries('experience'),
    education: document.getElementById('resEducation').value.trim(),
    projects: collectDynamicEntries('projects')
  };

  try {
    await chrome.storage.local.set({ resumeData });
    showToast('Resume saved successfully', 'success');
  } catch (err) {
    showToast('Failed to save resume', 'error');
  } finally {
    setTimeout(() => {
      btn.textContent = originalText;
      btn.disabled = false;
    }, 500);
  }
}

async function saveAPIKeys() {
  const btn = document.getElementById('saveKeysBtn');
  const originalText = btn.textContent;
  btn.textContent = 'Saving...';
  btn.disabled = true;

  const apiKeys = {
    claude: document.getElementById('key-claude').value.trim(),
    openai: document.getElementById('key-openai').value.trim(),
    gemini: document.getElementById('key-gemini').value.trim()
  };

  const aiSettings = {
    provider: document.getElementById('providerSelect').value,
    model: document.getElementById('modelSelect').value
  };

  if (!aiSettings.provider || !aiSettings.model) {
    showToast('Choose a default provider and model', 'error');
    btn.textContent = originalText;
    btn.disabled = false;
    return;
  }

  try {
    await chrome.storage.local.set({ apiKeys, aiSettings });
    showToast('Settings saved successfully', 'success');
  } catch (err) {
    showToast('Failed to save settings', 'error');
  } finally {
    setTimeout(() => {
      btn.textContent = originalText;
      btn.disabled = false;
    }, 500);
  }
}

function setupProviderSelector() {
  const providerSelect = document.getElementById('providerSelect');

  providerSelect.innerHTML = '';
  Object.entries(AI_PROVIDERS).forEach(([id, provider]) => {
    const option = document.createElement('option');
    option.value = id;
    option.textContent = provider.name;
    providerSelect.appendChild(option);
  });
}

function handleProviderChange() {
  const providerId = document.getElementById('providerSelect').value;
  updateModelOptions(providerId);
}

function updateModelOptions(providerId, savedModel) {
  const modelSelect = document.getElementById('modelSelect');
  const provider = AI_PROVIDERS[providerId];

  modelSelect.innerHTML = '';
  if (!provider) return;

  provider.models.forEach((model) => {
    const option = document.createElement('option');
    option.value = model.id;
    option.textContent = model.label;
    modelSelect.appendChild(option);
  });

  if (savedModel && provider.models.some(m => m.id === savedModel)) {
    modelSelect.value = savedModel;
  }
}

function showToast(message, type = '') {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.className = 'toast show';
  if (type) toast.classList.add(`toast-${type}`);
  
  setTimeout(() => {
    toast.className = 'toast hidden';
  }, 3000);
}

function normalizeEntries(value) {
  if (Array.isArray(value)) {
    return value.map(v => (v || '').trim()).filter(Boolean);
  }

  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed ? [trimmed] : [];
  }

  return [];
}

function handleAttendingToggle() {
  const isAttending = document.getElementById('resAttendingUniversity').checked;
  const jobTitleGroup = document.getElementById('resJobTitleGroup');
  jobTitleGroup.classList.toggle('hidden', isAttending);
}

function createDynamicEntryElement(fieldKey, value = '') {
  const config = DYNAMIC_FIELDS[fieldKey];
  const item = document.createElement('div');
  item.className = 'dynamic-item';

  const textarea = document.createElement('textarea');
  textarea.rows = config.rows;
  textarea.placeholder = config.placeholder;
  textarea.value = value;
  textarea.setAttribute('aria-label', config.ariaLabel);

  const actions = document.createElement('div');
  actions.className = 'dynamic-item-actions';

  const removeBtn = document.createElement('button');
  removeBtn.type = 'button';
  removeBtn.className = 'btn btn-secondary btn-sm';
  removeBtn.textContent = 'Remove';
  removeBtn.addEventListener('click', () => {
    const container = document.getElementById(config.containerId);
    const items = container.querySelectorAll('.dynamic-item');

    if (items.length <= 1) {
      textarea.value = '';
      return;
    }

    item.remove();
  });

  actions.appendChild(removeBtn);
  item.appendChild(textarea);
  item.appendChild(actions);

  return item;
}

function renderDynamicEntries(fieldKey, entries) {
  const { containerId } = DYNAMIC_FIELDS[fieldKey];
  const container = document.getElementById(containerId);
  container.innerHTML = '';

  const values = entries.length ? entries : [''];
  values.forEach(value => {
    container.appendChild(createDynamicEntryElement(fieldKey, value));
  });
}

function appendDynamicEntry(fieldKey, value) {
  const { containerId } = DYNAMIC_FIELDS[fieldKey];
  const container = document.getElementById(containerId);
  const entry = createDynamicEntryElement(fieldKey, value);
  container.appendChild(entry);

  const textarea = entry.querySelector('textarea');
  textarea.focus();
}

function collectDynamicEntries(fieldKey) {
  const { containerId } = DYNAMIC_FIELDS[fieldKey];
  const container = document.getElementById(containerId);

  return Array.from(container.querySelectorAll('textarea'))
    .map(textarea => textarea.value.trim())
    .filter(Boolean);
}
