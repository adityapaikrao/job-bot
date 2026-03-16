// Service to handle cover letter generation activities

/**
 * Generates a cover letter using the selected AI provider.
 * @param {string} providerId - The ID of the AI provider.
 * @param {string} apiKey - The API key for the provider.
 * @param {string} modelId - The ID of the model to use.
 * @param {string} systemPrompt - The system prompt for the AI.
 * @param {string} userPrompt - The user prompt for the AI.
 * @returns {Promise<Object>} - The parsed JSON response from the AI.
 */
async function generateCoverLetter(providerId, apiKey, modelId, systemPrompt, userPrompt) {
  // Use AI Provider to get the raw response
  const rawResponse = await AI_PROVIDERS[providerId].generate(apiKey, modelId, systemPrompt, userPrompt);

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
      try {
        const parsed = JSON.parse(objMatch[0]);
        return parsed;
      } catch (innerError) {
        throw new Error('Failed to parse extracted JSON from AI response: ' + rawResponse.substring(0, 200));
      }
    }
    throw new Error('Failed to parse AI response as JSON. Raw response: ' + rawResponse.substring(0, 200));
  }
}
