import { z } from 'zod';
import { env } from '../../config/env';
import { ApiError } from '../../utils/ApiError';
import {
  hydrateRecommendationCandidates,
  retrieveRecommendationCandidates,
  type RecommendationCandidate
} from './candidates';

const REQUEST_TIMEOUT_MS = 9_000;
const GEMINI_URL =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

const geminiResponseSchema = z.object({
  candidates: z.array(z.object({
    content: z.object({
      parts: z.array(z.object({ text: z.string().optional() }))
    })
  })).min(1)
});

const recommendationResponseSchema = z.object({
  recommendations: z.array(z.object({
    productId: z.string().min(1),
    reason: z.string().trim().min(1).max(500)
  }).strict()).max(6)
}).strict();

const recommendationJsonSchema = {
  type: 'OBJECT',
  properties: {
    recommendations: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          productId: { type: 'STRING' },
          reason: { type: 'STRING' }
        },
        required: ['productId', 'reason']
      }
    }
  },
  required: ['recommendations']
};

function extractModelText(payload: unknown): string {
  const parsed = geminiResponseSchema.safeParse(payload);
  if (!parsed.success) {
    throw new ApiError(502, 'Recommendation provider returned an invalid response', 'AI_INVALID_RESPONSE');
  }
  const text = parsed.data.candidates[0].content.parts
    .map((part) => part.text ?? '')
    .join('')
    .trim();
  if (!text) {
    throw new ApiError(502, 'Recommendation provider returned an empty response', 'AI_INVALID_RESPONSE');
  }
  return text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
}

async function requestRecommendations(
  query: string,
  candidates: RecommendationCandidate[]
): Promise<z.infer<typeof recommendationResponseSchema>> {
  if (!env.GEMINI_API_KEY) {
    throw new ApiError(503, 'AI recommendations are temporarily unavailable', 'AI_UNAVAILABLE');
  }

  const prompt = [
    'Recommend up to 6 products that best match the user query.',
    'Use only the supplied candidate IDs. Do not invent IDs.',
    'Return only a JSON object with this exact shape:',
    '{"recommendations":[{"productId":"candidate id","reason":"brief reason"}]}',
    `User query: ${query}`,
    `Candidates: ${JSON.stringify(candidates)}`
  ].join('\n');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(GEMINI_URL, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-goog-api-key': env.GEMINI_API_KEY
      },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: recommendationJsonSchema,
          temperature: 0.2,
          maxOutputTokens: 1200
        }
      }),
      signal: controller.signal
    });
    if (!response.ok) {
      if (response.status === 429 || response.status >= 500) {
        throw new ApiError(
          503,
          'AI recommendations are temporarily unavailable',
          'AI_UNAVAILABLE'
        );
      }
      throw new ApiError(502, 'Recommendation provider could not complete the request', 'AI_PROVIDER_ERROR');
    }

    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      throw new ApiError(502, 'Recommendation provider returned an invalid response', 'AI_INVALID_RESPONSE');
    }

    let decoded: string;
    try {
      decoded = extractModelText(payload);
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError(502, 'Recommendation provider returned an invalid response', 'AI_INVALID_RESPONSE');
    }

    let result: unknown;
    try {
      result = JSON.parse(decoded);
    } catch {
      throw new ApiError(502, 'Recommendation provider returned invalid JSON', 'AI_INVALID_RESPONSE');
    }
    const parsed = recommendationResponseSchema.safeParse(result);
    if (!parsed.success) {
      throw new ApiError(502, 'Recommendation provider returned invalid recommendations', 'AI_INVALID_RESPONSE');
    }
    return parsed.data;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    if (controller.signal.aborted) {
      throw new ApiError(503, 'Recommendations took too long to generate', 'AI_TIMEOUT');
    }
    throw new ApiError(503, 'AI recommendations are temporarily unavailable', 'AI_UNAVAILABLE');
  } finally {
    clearTimeout(timeout);
  }
}

export async function recommendProducts(query: string): Promise<Array<
  RecommendationCandidate & { productId: string; reason: string }
>> {
  if (!env.GEMINI_API_KEY) {
    throw new ApiError(503, 'AI recommendations are temporarily unavailable', 'AI_UNAVAILABLE');
  }
  const candidates = await retrieveRecommendationCandidates(query);
  if (candidates.length === 0) {
    return [];
  }

  const response = await requestRecommendations(query, candidates);
  const candidateIds = new Set(candidates.map((candidate) => candidate.id));
  const recommendations = response.recommendations.filter((recommendation) =>
    candidateIds.has(recommendation.productId)
  );
  const hydrated = await hydrateRecommendationCandidates(
    candidates,
    recommendations.map((recommendation) => recommendation.productId)
  );
  const seen = new Set<string>();
  return recommendations.flatMap((recommendation) => {
    if (seen.has(recommendation.productId)) {
      return [];
    }
    seen.add(recommendation.productId);
    const product = hydrated.get(recommendation.productId);
    return product
      ? [{ ...product, productId: product.id, reason: recommendation.reason }]
      : [];
  });
}
