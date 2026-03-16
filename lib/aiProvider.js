// AI Provider module — unified interface for Claude, OpenAI, and Gemini

const AI_PROVIDERS = {
  claude: {
    name: 'Claude (Anthropic)',
    models: [
      { id: 'claude-sonnet-4-20250514', label: 'Claude Sonnet 4' },
      { id: 'claude-3-5-haiku-20241022', label: 'Claude 3.5 Haiku' }
    ],
    endpoint: 'https://api.anthropic.com/v1/messages',
    async generate(apiKey, model, systemPrompt, userPrompt) {
      const response = await fetch(this.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true'
        },
        body: JSON.stringify({
          model: model,
          max_tokens: 4096,
          system: systemPrompt,
          messages: [{ role: 'user', content: userPrompt }]
        })
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.error?.message || `Claude API error: ${response.status}`);
      }

      const data = await response.json();
      return data.content[0].text;
    }
  },

  openai: {
    name: 'OpenAI',
    models: [
      { id: 'gpt-4o', label: 'GPT-4o' },
      { id: 'gpt-4o-mini', label: 'GPT-4o Mini' }
    ],
    endpoint: 'https://api.openai.com/v1/chat/completions',
    async generate(apiKey, model, systemPrompt, userPrompt) {
      const response = await fetch(this.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: model,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
          ],
          temperature: 0.7,
          max_tokens: 4096
        })
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.error?.message || `OpenAI API error: ${response.status}`);
      }

      const data = await response.json();
      return data.choices[0].message.content;
    }
  },

  gemini: {
    name: 'Gemini (Google)',
    models: [
      { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash' },
      { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro' }
    ],
    endpoint: 'https://generativelanguage.googleapis.com/v1beta/models',
    async generate(apiKey, model, systemPrompt, userPrompt) {
      const url = `${this.endpoint}/${model}:generateContent?key=${apiKey}`;
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          system_instruction: {
            parts: [{ text: systemPrompt }]
          },
          contents: [{
            parts: [{ text: userPrompt }]
          }],
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 4096
          }
        })
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.error?.message || `Gemini API error: ${response.status}`);
      }

      const data = await response.json();
      return data.candidates[0].content.parts[0].text;
    }
  }
};

// Validate that an API key works by making a minimal request
async function validateApiKey(providerId, apiKey) {
  const provider = AI_PROVIDERS[providerId];
  if (!provider) throw new Error(`Unknown provider: ${providerId}`);

  try {
    const model = provider.models[1].id; // Use cheaper model for validation
    await provider.generate(apiKey, model, 'Respond with OK', 'Test');
    return { valid: true };
  } catch (err) {
    return { valid: false, error: err.message };
  }
}

// Main generation function
async function generateCoverLetter(providerId, apiKey, modelId, systemPrompt, userPrompt) {
  const provider = AI_PROVIDERS[providerId];
  if (!provider) throw new Error(`Unknown provider: ${providerId}`);

  const rawResponse = await provider.generate(apiKey, modelId, systemPrompt, userPrompt);

  // Parse JSON from the response (AI might wrap it in markdown code blocks)
  let jsonStr = rawResponse;
  const jsonMatch = rawResponse.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (jsonMatch) {
    jsonStr = jsonMatch[1].trim();
  }

  try {
    const parsed = JSON.parse(jsonStr);
    return parsed;
  } catch (e) {
    // If JSON parsing fails, try to extract JSON object from the text
    const objMatch = rawResponse.match(/\{[\s\S]*\}/);
    if (objMatch) {
      const parsed = JSON.parse(objMatch[0]);
      return parsed;
    }
    throw new Error('Failed to parse AI response as JSON. Raw response: ' + rawResponse.substring(0, 200));
  }
}

// Validation, Provider Management, etc. follows

