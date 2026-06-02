// Resume tailoring prompt, AI response parsing, and work-bullet merge helpers

function buildResumeTailoringPrompt(baseDraft, jdData) {
  const systemPrompt = `You tailor resumes for a specific job description.

Rewrite and reorder existing work-experience bullets only.
Preserve every work-experience entry ID.
Do not add, remove, or move bullets between roles.
Do not fabricate facts, metrics, tools, responsibilities, or achievements.
Do not modify research, projects, skills, titles, companies, dates, locations, or fixed template content.
Use one or two \\textbf{} highlights per bullet. Do not bold entire sentences.
Keep LaTeX-sensitive characters escaped as shown in the existing bullets, including \\%, \\$, and \\&.

Return valid JSON only in this exact shape:
{
  "experience": [
    {
      "id": "existing-entry-id",
      "bullets": ["Rewritten bullet", "Rewritten bullet"]
    }
  ]
}`;

  const userPrompt = `## Job Description

**Job Title:** ${jdData.jobTitle || 'N/A'}
**Company:** ${jdData.company || 'N/A'}

**Full Description:**
${jdData.description || 'N/A'}

## Existing Work Experience

${JSON.stringify(baseDraft.experience || [], null, 2)}

Rewrite the work-experience bullets for this job. Return JSON only.`;

  return { systemPrompt, userPrompt };
}

async function generateTailoredResume(providerId, apiKey, modelId, systemPrompt, userPrompt) {
  const rawResponse = await AI_PROVIDERS[providerId].generate(apiKey, modelId, systemPrompt, userPrompt);
  const fencedJson = rawResponse.match(/```(?:json)?\s*([\s\S]*?)```/);
  return JSON.parse(fencedJson ? fencedJson[1].trim() : rawResponse);
}

function mergeTailoredExperience(baseDraft, tailoredData) {
  const isValidResponse = tailoredData
    && typeof tailoredData === 'object'
    && !Array.isArray(tailoredData)
    && Object.keys(tailoredData).length === 1
    && Array.isArray(tailoredData.experience)
    && tailoredData.experience.every(entry => (
      entry
      && typeof entry === 'object'
      && !Array.isArray(entry)
      && Object.keys(entry).length === 2
      && typeof entry.id === 'string'
      && Array.isArray(entry.bullets)
      && entry.bullets.every(bullet => typeof bullet === 'string')
    ));

  if (!isValidResponse) {
    throw new Error('Invalid tailored experience response');
  }

  const baseExperienceById = new Map(
    baseDraft.experience.map(entry => [entry.id, entry])
  );
  const tailoredIds = new Set();
  const hasExactExperience = tailoredData.experience.length === baseDraft.experience.length
    && tailoredData.experience.every(entry => {
      const baseEntry = baseExperienceById.get(entry.id);
      if (!baseEntry || tailoredIds.has(entry.id) || entry.bullets.length !== baseEntry.bullets.length) {
        return false;
      }

      tailoredIds.add(entry.id);
      return true;
    });

  if (!hasExactExperience) {
    throw new Error('Invalid tailored experience response');
  }

  const tailoredBulletsById = new Map(
    tailoredData.experience.map(entry => [entry.id, entry.bullets])
  );

  return {
    ...baseDraft,
    experience: baseDraft.experience.map(entry => (
      tailoredBulletsById.has(entry.id)
        ? { ...entry, bullets: tailoredBulletsById.get(entry.id) }
        : entry
    ))
  };
}
