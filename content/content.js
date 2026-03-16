// Content script for extracting job description data from web pages

(function() {
  'use strict';

  // Prevent double-injection
  if (window.__covercraft_injected) return;
  window.__covercraft_injected = true;

  // Listen for extraction requests
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'EXTRACT') {
      try {
        const data = extractJobData();
        // Send to background
        chrome.runtime.sendMessage({ type: 'JD_EXTRACTED', data }, (response) => {
          sendResponse({ success: true, data });
        });
      } catch (err) {
        sendResponse({ success: false, error: err.message });
      }
      return true;
    }
  });

  function extractJobData() {
    const url = window.location.href;
    const hostname = window.location.hostname;

    let extractor = getGenericExtractor;

    if (hostname.includes('linkedin.com')) {
      extractor = getLinkedInExtractor;
    } else if (hostname.includes('indeed.com')) {
      extractor = getIndeedExtractor;
    } else if (hostname.includes('greenhouse.io') || hostname.includes('boards.greenhouse.io')) {
      extractor = getGreenhouseExtractor;
    } else if (hostname.includes('lever.co') || hostname.includes('jobs.lever.co')) {
      extractor = getLeverExtractor;
    }

    const data = extractor();
    data.sourceUrl = url;
    data.extractedAt = new Date().toISOString();

    return data;
  }

  // ── LinkedIn ──────────────────────────────────────────────
  function getLinkedInExtractor() {
    const result = { jobTitle: '', company: '', description: '', location: '' };

    // Job title
    const titleEl = document.querySelector('.job-details-jobs-unified-top-card__job-title h1') ||
                    document.querySelector('.top-card-layout__title') ||
                    document.querySelector('.jobs-unified-top-card__job-title') ||
                    document.querySelector('h1.t-24');
    if (titleEl) result.jobTitle = titleEl.textContent.trim();

    // Company
    const companyEl = document.querySelector('.job-details-jobs-unified-top-card__company-name a') ||
                      document.querySelector('.top-card-layout__second-subline a') ||
                      document.querySelector('.jobs-unified-top-card__company-name a') ||
                      document.querySelector('.topcard__org-name-link');
    if (companyEl) result.company = companyEl.textContent.trim();

    // Location
    const locationEl = document.querySelector('.job-details-jobs-unified-top-card__bullet') ||
                       document.querySelector('.top-card-layout__second-subline .topcard__flavor--bullet') ||
                       document.querySelector('.jobs-unified-top-card__bullet');
    if (locationEl) result.location = locationEl.textContent.trim();

    // Description
    const descEl = document.querySelector('.jobs-description__content') ||
                   document.querySelector('.jobs-box__html-content') ||
                   document.querySelector('.show-more-less-html__markup') ||
                   document.querySelector('.description__text');
    if (descEl) {
      result.description = descEl.innerText.trim();
    }

    // Fallback
    if (!result.jobTitle) result.jobTitle = extractTitleFromPage();
    if (!result.description) result.description = extractBodyText();

    return result;
  }

  // ── Indeed ────────────────────────────────────────────────
  function getIndeedExtractor() {
    const result = { jobTitle: '', company: '', description: '', location: '' };

    const titleEl = document.querySelector('.jobsearch-JobInfoHeader-title') ||
                    document.querySelector('h1.icl-u-xs-mb--xs') ||
                    document.querySelector('[data-testid="jobsearch-JobInfoHeader-title"]');
    if (titleEl) result.jobTitle = titleEl.textContent.trim();

    const companyEl = document.querySelector('[data-testid="inlineHeader-companyName"]') ||
                      document.querySelector('.icl-u-lg-mr--sm a') ||
                      document.querySelector('.jobsearch-InlineCompanyRating a');
    if (companyEl) result.company = companyEl.textContent.trim();

    const locationEl = document.querySelector('[data-testid="job-location"]') ||
                       document.querySelector('.icl-u-xs-mt--xs .icl-u-textColor--secondary');
    if (locationEl) result.location = locationEl.textContent.trim();

    const descEl = document.querySelector('#jobDescriptionText') ||
                   document.querySelector('.jobsearch-jobDescriptionText');
    if (descEl) result.description = descEl.innerText.trim();

    if (!result.jobTitle) result.jobTitle = extractTitleFromPage();
    if (!result.description) result.description = extractBodyText();

    return result;
  }

  // ── Greenhouse ────────────────────────────────────────────
  function getGreenhouseExtractor() {
    const result = { jobTitle: '', company: '', description: '', location: '' };

    const titleEl = document.querySelector('.app-title') ||
                    document.querySelector('h1.heading');
    if (titleEl) result.jobTitle = titleEl.textContent.trim();

    const companyEl = document.querySelector('.company-name') ||
                      document.querySelector('.heading .company');
    if (companyEl) result.company = companyEl.textContent.trim();

    const locationEl = document.querySelector('.location') ||
                       document.querySelector('.body--metadata');
    if (locationEl) result.location = locationEl.textContent.trim();

    const descEl = document.querySelector('#content') ||
                   document.querySelector('.content');
    if (descEl) result.description = descEl.innerText.trim();

    if (!result.jobTitle) result.jobTitle = extractTitleFromPage();
    if (!result.description) result.description = extractBodyText();

    return result;
  }

  // ── Lever ─────────────────────────────────────────────────
  function getLeverExtractor() {
    const result = { jobTitle: '', company: '', description: '', location: '' };

    const titleEl = document.querySelector('.posting-headline h2') ||
                    document.querySelector('h2[data-qa="posting-name"]');
    if (titleEl) result.jobTitle = titleEl.textContent.trim();

    const companyEl = document.querySelector('.posting-headline .company-name') ||
                      document.querySelector('.postings-group .posting-title');
    if (companyEl) result.company = companyEl.textContent.trim();

    const locationEl = document.querySelector('.posting-headline .location') ||
                       document.querySelector('.posting-categories .sort-by-time');
    if (locationEl) result.location = locationEl.textContent.trim();

    const sections = document.querySelectorAll('.section-wrapper');
    let desc = '';
    sections.forEach(s => {
      desc += s.innerText + '\n\n';
    });
    result.description = desc.trim() || extractBodyText();

    if (!result.jobTitle) result.jobTitle = extractTitleFromPage();

    return result;
  }

  // ── Generic Fallback ──────────────────────────────────────
  function getGenericExtractor() {
    const result = { jobTitle: '', company: '', description: '', location: '' };

    // Try h1 for job title
    const h1 = document.querySelector('h1');
    if (h1) result.jobTitle = h1.textContent.trim();

    // Try title tag
    if (!result.jobTitle) result.jobTitle = extractTitleFromPage();

    // Try finding company in common patterns
    const metaCompany = document.querySelector('meta[property="og:site_name"]') ||
                        document.querySelector('meta[name="author"]');
    if (metaCompany) result.company = metaCompany.getAttribute('content');

    // Get main content area or full body
    const mainContent = document.querySelector('main') ||
                        document.querySelector('[role="main"]') ||
                        document.querySelector('article') ||
                        document.querySelector('.job-description') ||
                        document.querySelector('.description');
    if (mainContent) {
      result.description = mainContent.innerText.trim();
    } else {
      result.description = extractBodyText();
    }

    return result;
  }

  // ── Helpers ───────────────────────────────────────────────
  function extractTitleFromPage() {
    const title = document.title || '';
    // Clean common suffixes
    return title.replace(/\s*[-|–—]\s*(LinkedIn|Indeed|Greenhouse|Lever|Careers|Jobs).*$/i, '').trim();
  }

  function extractBodyText() {
    // Get visible body text, limited to first 5000 chars
    const body = document.body;
    if (!body) return '';
    const text = body.innerText || '';
    return text.substring(0, 5000).trim();
  }
})();
