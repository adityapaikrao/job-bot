// Prompt Builder — constructs system + user prompts for cover letter generation

function formatResumeSection(value) {
  if (Array.isArray(value)) {
    const entries = value.map(item => (item || '').trim()).filter(Boolean);
    return entries.length ? entries.join('\n\n---\n\n') : 'N/A';
  }

  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed || 'N/A';
  }

  return 'N/A';
}

function buildPrompt(resumeData, jdData) {
  const systemPrompt = `You are a professional cover letter writer. You will be given a person's resume information and a job description. You must generate content to fill in a cover letter template.

IMPORTANT: You must respond with ONLY a valid JSON object (no markdown, no code blocks, no explanation). The JSON must have exactly these fields:

{
  "company": "Company name",
  "role": "Job title/role",
  "domain1": "First relevant domain of experience",
  "domain2": "Second relevant domain of experience",
  "domain3": "Third relevant domain of experience",
  "domain4": "Fourth relevant domain of experience",
  "bullets": [
    {
      "header": "Short, specific skill/experience area header (e.g., 'Experience writing production software (**Python**, SQL, **AWS**)'). Use **bold** ONLY for technologies that are directly relevant to the job description.",
      "desc": "Resume-bullet style achievement statement(s), max 40 words total. Include specific technologies, metrics, and outcomes where possible. Bold key technical terms by wrapping them in **double asterisks** only when directly relevant to the role."
    }
  ],
  "broadDomain1": "Broad area of expertise for closing paragraph",
  "broadDomain2": "Second broad area for closing paragraph"
}

RULES:
1. Generate 4-6 bullets. Each bullet should directly align with a requirement from the job description.
2. Bullet headers should be concise and specific — include key technologies in parentheses when relevant (e.g., "Full-stack ML-powered experiences" or "Experience writing production software (**Python**, SQL, **AWS**)").
3. Use **bold** in headers only for technologies directly required or preferred by the job description. Do NOT bold the entire header and do NOT bold unrelated technologies.
4. Bullet descriptions should reference SPECIFIC projects, roles, and achievements from the resume. Be concrete, not generic.
5. Keep each bullet description to 40 words maximum.
6. Bullet descriptions should read like resume bullets: concise, outcome-focused, and specific.
7. Bold key technical terms in descriptions using **double asterisks** only when directly relevant to this role.
8. The domains should be tailored to match the job description's focus areas.
9. DO NOT fabricate experiences. Only use information from the provided resume.
10. Keep each bullet description to 1-2 sentences max.
11. For domain fields (domain1-domain4, broadDomain1-broadDomain2), use natural sentence casing instead of Title Case. Example: "generative AI solutions", "scalable data engineering", "MLOps & production deployment".
12. domain1, domain2, domain3, and domain4 must each be exactly one compact domain phrase (1-3 words) and MUST NOT contain the word "and".
13. broadDomain1 and broadDomain2 must each be a single compact phrase (1-3 words), and should avoid internal conjunctions like "and" whenever possible.`;

  const userPrompt = `## Resume Information

**Name:** ${resumeData.name || 'N/A'}
**Email:** ${resumeData.email || 'N/A'}
**Phone:** ${resumeData.phone || 'N/A'}

**Skills:**
${resumeData.skills || 'N/A'}

**Experience:**
${formatResumeSection(resumeData.experience)}

**Education:**
${resumeData.education || 'N/A'}

**Projects:**
${formatResumeSection(resumeData.projects)}

---

## Job Description

**Job Title:** ${jdData.jobTitle || 'N/A'}
**Company:** ${jdData.company || 'N/A'}
**Location:** ${jdData.location || 'N/A'}

**Full Description:**
${jdData.description || 'N/A'}

---

Generate the cover letter JSON now. Remember: respond with ONLY the JSON object, no other text.`;

  return { systemPrompt, userPrompt };
}
