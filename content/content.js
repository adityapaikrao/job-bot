// Content script for extracting job description data from web pages

(function() {
  'use strict';

  // Prevent double-injection
  if (window.__covercraft_injected) return;
  window.__covercraft_injected = true;

  const MAX_DESCRIPTION_CHARS = 12000;
  const EXTRACTION_ATTEMPTS = 6;
  const EXTRACTION_RETRY_MS = 250;

  // Listen for extraction requests
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type !== 'EXTRACT') return;

    extractJobDataWithRetries()
      .then((data) => {
        // Send to background for persistence and badge update
        chrome.runtime.sendMessage({ type: 'JD_EXTRACTED', data }, () => {
          // Ignore missing-receiver race; popup still receives extracted data below.
          void chrome.runtime.lastError;
          sendResponse({ success: true, data });
        });
      })
      .catch((err) => {
        sendResponse({ success: false, error: err.message });
      });

    return true;
  });

  async function extractJobDataWithRetries() {
    let best = null;
    let bestScore = -Infinity;

    for (let i = 0; i < EXTRACTION_ATTEMPTS; i++) {
      const candidate = extractJobDataOnce();
      const score = scoreExtractedData(candidate);
      if (score > bestScore) {
        best = candidate;
        bestScore = score;
      }

      if (hasStrongCoreData(candidate)) break;
      if (i < EXTRACTION_ATTEMPTS - 1) await sleep(EXTRACTION_RETRY_MS);
    }

    return best || extractJobDataOnce();
  }

  function extractJobDataOnce() {
    const data = {
      jobTitle: cleanJobTitle(extractJobTitle()),
      company: cleanCompanyName(extractCompany()),
      description: extractJobDescription(),
      location: compactText(extractLocation()),
    };

    if (!data.jobTitle) data.jobTitle = cleanJobTitle(extractTitleFromPage());
    if (!data.description) data.description = extractBodyText(5000);

    if (!data.company) data.company = companyFromTitle(document.title || '');

    data.jobTitle = cleanJobTitle(data.jobTitle);
    data.company = cleanCompanyName(data.company);
    if (data.jobTitle && data.company) {
      data.jobTitle = stripCompanySuffixFromTitle(data.jobTitle, data.company);
    }
    data.location = compactText(data.location);
    data.description = clampText(normalizeMultilineText(data.description), MAX_DESCRIPTION_CHARS);
    data.sourceUrl = window.location.href;
    data.extractedAt = new Date().toISOString();

    return data;
  }

  // ── Description extraction (ported and adapted from JobMatchAI) ──
  function extractJobDescription() {
    const selectors = [
      // Greenhouse
      '#content .job-post-content',
      '#content',
      '.job__description',
      '.content',

      // Lever
      '.posting-page .content',
      '.section-wrapper.page-full-width',
      '.section-wrapper',

      // Workday
      '[data-automation-id="jobPostingDescription"]',
      '.job-description',

      // LinkedIn
      '.jobs-description__content',
      '.jobs-box__html-content',
      '.show-more-less-html__markup',
      '.description__text',

      // Indeed
      '#jobDescriptionText',
      '.jobsearch-jobDescriptionText',

      // Generic
      '[class*="job-description"]',
      '[class*="jobDescription"]',
      '[id*="job-description"]',
      '[id*="jobDescription"]',
      '[class*="posting-description"]',
      'article[class*="job"]',
      '.job-details',
      '.job-content',
      'main',
      '[role="main"]',
      'article',
    ];

    for (const sel of selectors) {
      let el = null;
      try {
        el = document.querySelector(sel);
      } catch (_) {
        continue;
      }

      if (!el) continue;
      const text = normalizeMultilineText(el.innerText || '');
      if (text.length >= 120) return text;
    }

    // Fallback: choose the largest likely content block.
    const blocks = document.querySelectorAll('main, article, [role="main"], .content, #content');
    let bestText = '';
    for (const block of blocks) {
      const text = normalizeMultilineText(block.innerText || '');
      if (text.length > bestText.length) bestText = text;
    }
    if (bestText.length >= 200) return bestText;

    // Last resort: visible page text.
    return extractBodyText(10000);
  }

  function extractJobTitle() {
    const selectors = [
      // LinkedIn
      '.job-details-jobs-unified-top-card__job-title h1',
      '.jobs-unified-top-card__job-title',
      '.top-card-layout__title',
      'h1.t-24',

      // Indeed
      '.jobsearch-JobInfoHeader-title',
      '[data-testid="jobsearch-JobInfoHeader-title"]',
      'h1.icl-u-xs-mb--xs',

      // Greenhouse
      '.app-title',
      'h1.heading',

      // Lever
      '.posting-headline h2',
      'h2[data-qa="posting-name"]',

      // Workday + generic
      '[data-automation-id="jobTitle"]',
      'h1.job-title',
      'h1.posting-headline',
      '.job-title h1',
      'h1[class*="title"]',
      'h1',
      'h2.job-title',
    ];

    for (const sel of selectors) {
      let el = null;
      try {
        el = document.querySelector(sel);
      } catch (_) {
        continue;
      }

      if (!el) continue;
      const text = cleanJobTitle(el.innerText);
      if (isValidJobTitle(text)) return text;
    }

    const titleFromLd = extractJobTitleFromJsonLd();
    if (isValidJobTitle(titleFromLd)) {
      return titleFromLd;
    }

    return extractTitleFromPage();
  }

  function extractCompany() {
    const locationWords = /multiple locations|remote|hybrid|on-?site|united states|worldwide/i;
    const stateAbbr = /^[A-Z]{2},?\s/;

    function isValidCompany(text) {
      if (!text || text.length < 2 || text.length > 100) return false;
      if (locationWords.test(text) || stateAbbr.test(text)) return false;
      return true;
    }

    // Strategy 1: CSS selectors
    const selectors = [
      // LinkedIn
      '.jobs-unified-top-card__company-name',
      '.job-details-jobs-unified-top-card__company-name a',
      '.top-card-layout__second-subline a',
      '.topcard__org-name-link',

      // Indeed
      '[data-testid="inlineHeader-companyName"]',
      '.jobsearch-InlineCompanyRating-companyHeader a',
      '.jobsearch-InlineCompanyRating a',
      '.icl-u-lg-mr--sm a',

      // Glassdoor
      '[data-test="employer-name"]',

      // Greenhouse
      '.company-name',
      '.heading .company',

      // Lever
      '.posting-headline .company-name',
      '.posting-categories .sort-by-team.posting-category:first-child',

      // Workday
      '[data-automation-id="company"]',

      // Structured markup + generic
      '[itemprop="hiringOrganization"] [itemprop="name"]',
      '.employer-name',
    ];

    for (const sel of selectors) {
      let el = null;
      try {
        el = document.querySelector(sel);
      } catch (_) {
        continue;
      }

      if (!el) continue;
      const text = cleanCompanyName(el.innerText);
      if (isValidCompany(text)) return text;
    }

    // Strategy 2: JSON-LD
    const scripts = document.querySelectorAll('script[type="application/ld+json"]');
    for (const script of scripts) {
      const raw = script.textContent || '';
      if (!raw.trim()) continue;

      try {
        const data = JSON.parse(raw);
        const payloads = Array.isArray(data) ? data : [data];

        for (const payload of payloads) {
          const org = payload?.hiringOrganization?.name
            || payload?.employerOverview?.name
            || (payload?.['@type'] === 'JobPosting' ? payload?.hiringOrganization?.name : null);
          const text = cleanCompanyName(org || '');
          if (isValidCompany(text)) return text;
        }
      } catch (_) {
        // ignore invalid JSON-LD blocks
      }
    }

    // Strategy 3: Meta tags
    const ogSiteName = cleanCompanyName(document.querySelector('meta[property="og:site_name"]')?.content || '');
    if (isValidCompany(ogSiteName)
        && !/greenhouse|lever|workday|linkedin|indeed/i.test(ogSiteName)) {
      return ogSiteName;
    }

    // Strategy 4: Page title patterns
    const title = document.title || '';
    const atMatch = title.match(/\bat\s+([A-Z][A-Za-z0-9\s&.,']+?)(?:\s*[-|]|\s*$)/);
    if (atMatch) {
      const company = cleanCompanyName(atMatch[1]);
      if (isValidCompany(company)) return company;
    }

    const parts = title.split(/\s*[-|]\s*/);
    if (parts.length >= 2) {
      for (let i = parts.length - 1; i >= 1; i--) {
        const candidate = cleanCompanyName(parts[i]);
        if (/careers|jobs|apply|hiring|job board|greenhouse|lever|workday/i.test(candidate)) continue;
        if (isValidCompany(candidate) && candidate.length < 50) return candidate;
      }
    }

    // Strategy 5: Hostname-derived fallback
    const host = window.location.hostname || '';
    const hostParts = host.split('.');
    const skip = new Set([
      'jobs', 'careers', 'apply', 'hire', 'www', 'com', 'org', 'net', 'io', 'co', 'uk', 'boards', 'app',
      'greenhouse', 'lever', 'workday', 'myworkday', 'smartrecruiters', 'ashbyhq', 'ashby', 'workable',
      'breezy', 'icims', 'taleo', 'jobvite', 'bamboohr', 'recruitee', 'teamtailor', 'pinpointhq',
      'rippling', 'gusto', 'comeet', 'jazzhr',
      'linkedin', 'indeed', 'glassdoor', 'ziprecruiter', 'monster', 'simplyhired', 'angel', 'wellfound',
      'dice', 'builtin'
    ]);

    for (const part of hostParts) {
      if (!skip.has(part) && part.length > 2) {
        return part.charAt(0).toUpperCase() + part.slice(1);
      }
    }

    return '';
  }

  function extractLocation() {
    const selectors = [
      // LinkedIn
      '.jobs-unified-top-card__bullet',
      '.job-details-jobs-unified-top-card__primary-description-container .tvm__text',

      // Indeed
      '[data-testid="job-location"]',
      '.jobsearch-JobInfoHeader-subtitle > div:last-child',

      // Glassdoor
      '[data-test="emp-location"]',

      // Greenhouse
      '.location',
      '.job-post-location',

      // Lever
      '.posting-categories .sort-by-team.posting-category:nth-child(2)',
      '.posting-categories .location',
      '.posting-headline .location',

      // Workday
      '[data-automation-id="locations"]',

      // Generic
      '[class*="location"]',
      '[class*="job-location"]',
      '[data-field="location"]',
      '[itemprop="jobLocation"]',
    ];

    for (const sel of selectors) {
      let el = null;
      try {
        el = document.querySelector(sel);
      } catch (_) {
        continue;
      }

      if (!el) continue;
      const text = compactText(el.innerText);
      if (text.length > 1 && text.length < 180) return text;
    }

    return '';
  }

  // ── Helpers ───────────────────────────────────────────────
  function extractTitleFromPage() {
    const title = document.title || '';
    return cleanJobTitle(
      title.replace(/\s*[-|–—]\s*(LinkedIn|Indeed|Glassdoor|Greenhouse|Lever|Workday|Careers|Jobs).*$/i, '')
    );
  }

  function extractJobTitleFromJsonLd() {
    const scripts = document.querySelectorAll('script[type="application/ld+json"]');
    for (const script of scripts) {
      const raw = script.textContent || '';
      if (!raw.trim()) continue;

      try {
        const data = JSON.parse(raw);
        const payloads = Array.isArray(data) ? data : [data];
        for (const payload of payloads) {
          const title = payload?.title
            || (payload?.['@type'] === 'JobPosting' ? payload?.title : null);
          const cleaned = cleanJobTitle(title || '');
          if (isValidJobTitle(cleaned)) return cleaned;
        }
      } catch (_) {
        // ignore invalid JSON-LD blocks
      }
    }
    return '';
  }

  function extractBodyText(maxChars) {
    const bodyText = document.body?.innerText || '';
    return clampText(normalizeMultilineText(bodyText), maxChars);
  }

  function clampText(text, maxChars) {
    if (!text || maxChars <= 0) return '';
    if (text.length <= maxChars) return text;
    return text.slice(0, maxChars).trim();
  }

  function compactText(text) {
    return String(text || '').replace(/\s+/g, ' ').trim();
  }

  function cleanJobTitle(text) {
    let s = compactText(text);
    if (!s) return '';

    s = s
      .replace(/\s*[-|–—]\s*(LinkedIn|Indeed|Glassdoor|Greenhouse|Lever|Workday|Careers?|Jobs?).*$/i, '')
      .replace(/\s+\((remote|hybrid|on-?site|united states|usa)\)$/i, '')
      .trim();

    return s;
  }

  function stripCompanySuffixFromTitle(title, company) {
    const t = cleanJobTitle(title);
    const c = cleanCompanyName(company);
    if (!t || !c) return t;

    const escaped = c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return t
      .replace(new RegExp(`\\s+at\\s+${escaped}$`, 'i'), '')
      .replace(new RegExp(`\\s*[-|–—]\\s*${escaped}$`, 'i'), '')
      .trim();
  }

  function cleanCompanyName(text) {
    let s = compactText(text);
    if (!s) return '';

    // Drop trailing ratings/review fragments from some boards.
    s = s
      .replace(/\s+\d(?:\.\d+)?\s*(?:★|stars?)\b.*$/i, '')
      .replace(/\s+\d[\d,]*\s+(?:reviews?|ratings?)\b.*$/i, '')
      .replace(/\s*\((?:\d+)\s+(?:jobs?|openings?)\)\s*$/i, '')
      .trim();

    // "Company · Remote" / "Company | New York, NY" → "Company"
    const delimiters = [' · ', ' • ', ' | '];
    for (const delimiter of delimiters) {
      if (!s.includes(delimiter)) continue;
      const parts = s.split(delimiter).map(compactText).filter(Boolean);
      if (parts.length < 2) continue;
      const trailer = parts.slice(1).join(' ');
      if (looksLikeLocationOrMeta(trailer)) {
        s = parts[0];
        break;
      }
    }

    return compactText(s.replace(/^[|•·\s]+|[|•·\s]+$/g, ''));
  }

  function looksLikeLocationOrMeta(text) {
    const s = compactText(text);
    if (!s) return false;
    return /remote|hybrid|on-?site|united states|usa|global|worldwide|hiring|careers|jobs?|reviews?|ratings?/i.test(s)
      || /^[A-Z]{2}(?:\s|,|$)/.test(s)
      || /\b[A-Z][a-z]+,\s*[A-Z]{2}\b/.test(s)
      || /\d/.test(s);
  }

  function companyFromTitle(title) {
    const s = compactText(title);
    if (!s) return '';

    const atMatch = s.match(/\bat\s+([A-Z][A-Za-z0-9\s&.,']+?)(?:\s*[-|]|\s*$)/);
    if (atMatch) return cleanCompanyName(atMatch[1]);

    const parts = s.split(/\s*[-|]\s*/);
    if (parts.length >= 2) {
      const candidate = cleanCompanyName(parts[parts.length - 1]);
      if (candidate && !/careers|jobs|apply|hiring|greenhouse|lever|workday|linkedin|indeed/i.test(candidate)) {
        return candidate;
      }
    }

    return '';
  }

  function isValidJobTitle(text) {
    const s = cleanJobTitle(text);
    if (!s || s.length < 3 || s.length > 220) return false;
    return !/^(jobs?|careers?|apply now|job details|opportunities)$/i.test(s);
  }

  function scoreExtractedData(data) {
    let score = 0;
    if (isValidJobTitle(data.jobTitle)) score += 3;
    if (data.company && data.company.length >= 2) score += 3;
    if (data.location && data.location.length >= 2) score += 1;
    if (data.description) {
      if (data.description.length >= 250) score += 6;
      else if (data.description.length >= 120) score += 4;
      else score += 1;
    }
    return score;
  }

  function hasStrongCoreData(data) {
    return isValidJobTitle(data.jobTitle)
      && Boolean(data.company && data.company.length >= 2)
      && Boolean(data.description && data.description.length >= 250);
  }

  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function normalizeMultilineText(text) {
    return String(text || '')
      .replace(/\u00a0/g, ' ')
      .replace(/\r/g, '')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .replace(/[ \t]{2,}/g, ' ')
      .trim();
  }
})();
