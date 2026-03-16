// Background service worker for CoverCraft AI

// Store extracted JD data when received from content script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'JD_EXTRACTED') {
    chrome.storage.local.set({ extractedJD: message.data }, () => {
      // Set badge to indicate JD is available
      chrome.action.setBadgeText({ text: '✓', tabId: sender.tab.id });
      chrome.action.setBadgeBackgroundColor({ color: '#10B981', tabId: sender.tab.id });
      sendResponse({ success: true });
    });
    return true; // Keep message channel open for async response
  }

  if (message.type === 'EXTRACT_JD') {
    // Inject content script into the active tab and extract JD
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        chrome.scripting.executeScript({
          target: { tabId: tabs[0].id },
          files: ['content/content.js']
        }, () => {
          // After injection, send a message to the content script to extract
          chrome.tabs.sendMessage(tabs[0].id, { type: 'EXTRACT' }, (response) => {
            if (chrome.runtime.lastError) {
              sendResponse({ success: false, error: chrome.runtime.lastError.message });
            } else {
              sendResponse(response);
            }
          });
        });
      }
    });
    return true;
  }

  if (message.type === 'CLEAR_JD') {
    chrome.storage.local.remove('extractedJD', () => {
      chrome.action.setBadgeText({ text: '' });
      sendResponse({ success: true });
    });
    return true;
  }
});

// Clear badge when tab changes
chrome.tabs.onActivated.addListener(() => {
  chrome.action.setBadgeText({ text: '' });
});
