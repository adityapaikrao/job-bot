// Prompt Builder — constructs system + user prompts for cover letter generation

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
      "header": "Short, specific skill/experience area header (e.g., 'Experience writing production software (Python, SQL, AWS, GCP)')",
      "desc": "2-3 sentences describing specific achievements and experience relevant to this job. Include specific technologies, metrics, and outcomes where possible. Bold key technical terms by wrapping them in **double asterisks**."
    }
  ],
  "broadDomain1": "Broad area of expertise for closing paragraph",
  "broadDomain2": "Second broad area for closing paragraph"
}

RULES:
1. Generate 4-6 bullets. Each bullet should directly align with a requirement from the job description.
2. Bullet headers should be concise and specific — include key technologies in parentheses when relevant (e.g., "Full-stack ML-powered experiences" or "Experience writing production software (Python, SQL, AWS, GCP)").
3. Bullet descriptions should reference SPECIFIC projects, roles, and achievements from the resume. Be concrete, not generic.
4. Bold key technical terms in descriptions using **double asterisks** (e.g., "**Python, SQL, AWS**").
5. The domains should be tailored to match the job description's focus areas.
6. DO NOT fabricate experiences. Only use information from the provided resume.
7. Keep each bullet description to 2-3 sentences max.`;

  const userPrompt = `## Resume Information

**Name:** ${resumeData.name || 'N/A'}
**Email:** ${resumeData.email || 'N/A'}
**Phone:** ${resumeData.phone || 'N/A'}

**Skills:**
${resumeData.skills || 'N/A'}

**Experience:**
${resumeData.experience || 'N/A'}

**Education:**
${resumeData.education || 'N/A'}

**Projects:**
${resumeData.projects || 'N/A'}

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
