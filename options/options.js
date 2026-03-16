// CoverCraft AI — Options Logic

document.addEventListener('DOMContentLoaded', init);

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

  // Load Data
  await loadData();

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
  const stored = await chrome.storage.local.get(['resumeData', 'apiKeys']);

  // Load Resume
  if (stored.resumeData) {
    document.getElementById('resName').value = stored.resumeData.name || '';
    document.getElementById('resEmail').value = stored.resumeData.email || '';
    document.getElementById('resPhone').value = stored.resumeData.phone || '';
    document.getElementById('resSkills').value = stored.resumeData.skills || '';
    document.getElementById('resExperience').value = stored.resumeData.experience || '';
    document.getElementById('resEducation').value = stored.resumeData.education || '';
    document.getElementById('resProjects').value = stored.resumeData.projects || '';
  }

  // Load API Keys
  if (stored.apiKeys) {
    document.getElementById('key-claude').value = stored.apiKeys.claude || '';
    document.getElementById('key-openai').value = stored.apiKeys.openai || '';
    document.getElementById('key-gemini').value = stored.apiKeys.gemini || '';
  }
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
    experience: document.getElementById('resExperience').value.trim(),
    education: document.getElementById('resEducation').value.trim(),
    projects: document.getElementById('resProjects').value.trim()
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

  try {
    await chrome.storage.local.set({ apiKeys });
    showToast('API Keys saved successfully', 'success');
  } catch (err) {
    showToast('Failed to save API keys', 'error');
  } finally {
    setTimeout(() => {
      btn.textContent = originalText;
      btn.disabled = false;
    }, 500);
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
