/**
 * Data Sanitization and Normalization utilities for Cover Letter generation.
 */

/**
 * Sanitizes and normalizes the AI-generated letter data.
 * @param {Object} letterData - The raw JSON from the AI.
 * @returns {Object} The sanitized letter data.
 */
function sanitizeLetterData(letterData) {
  if (!letterData || typeof letterData !== 'object') {
    return letterData;
  }

  const domainFields = ['domain1', 'domain2', 'domain3', 'domain4', 'broadDomain1', 'broadDomain2'];
  for (const field of domainFields) {
    if (letterData[field]) {
      letterData[field] = normalizeDomainPhrase(letterData[field]);
    }
  }

  if (Array.isArray(letterData.bullets)) {
    letterData.bullets = letterData.bullets.map((bullet) => {
      if (!bullet) return bullet;
      
      const header = normalizeBoldMarkers(String(bullet.header || '').trim());
      const desc = normalizeBoldMarkers(String(bullet.desc || '').trim());

      return {
        ...bullet,
        header,
        desc
      };
    });
  }

  return letterData;
}

/**
 * Removes spaces inside markdown bold delimiters (e.g., ** Python ** -> **Python**).
 * @param {string} text 
 * @returns {string}
 */
function normalizeBoldMarkers(text) {
  if (!text) return text;
  return text.replace(/\*\*\s*(.*?)\s*\*\*/g, '**$1**');
}

/**
 * Normalizes domain phrases: fixes typos, handles casing for tech terms, and cleans whitespace.
 * @param {any} value 
 * @returns {any}
 */
function normalizeDomainPhrase(value) {
  if (typeof value !== 'string') {
    return value;
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return trimmed;
  }

  // Common typo fixes
  const typoFixed = trimmed.replace(/\bproductioon\b/gi, 'production');
  
  // Split by whitespace and common separators to handle casing per token
  const tokens = typoFixed.split(/(\s+|[/,&()-])/);

  const normalized = tokens.map((token) => {
    // Keep separators exactly as-is.
    if (!token || /^(\s+|[/,&()-])$/.test(token)) {
      return token;
    }

    // Preserve acronyms and mixed-case technical terms such as AI, NLP, MLOps, LLMs.
    // Also handle digits within terms (e.g. GPT4, Web3)
    if (/^[A-Z0-9]{2,}s?$/.test(token) || /[A-Z].*[a-z]|[a-z].*[A-Z]/.test(token)) {
      return token;
    }

    return token.toLowerCase();
  }).join('');

  return normalized.replace(/\s{2,}/g, ' ').trim();
}
