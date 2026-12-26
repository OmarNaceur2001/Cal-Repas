import { createClient } from 'npm:@supabase/supabase-js@2.120.1';
import { z } from 'npm:zod@4.6.7';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const responseSchema = z.object({
  is_food: z.boolean(),
  meal_name: z.string().max(160),
  meal_type: z.enum(['breakfast', 'lunch', 'dinner', 'snack']),
  items: z.array(z.object({
    name: z.string().trim().min(1).max(120),
    grams: z.number().finite().min(0).max(10000),
    count: z.number().int().min(1).max(100).default(1),
    per_100g: z.object({
      kcal: z.number().finite().min(0).max(1000),
      protein: z.number().finite().min(0).max(100),
      carbs: z.number().finite().min(0).max(100),
      fat: z.number().finite().min(0).max(100),
    }),
  })).max(30),
}).superRefine((value, ctx) => {
  if (value.is_food && (!value.meal_name.trim() || value.items.length === 0)) {
    ctx.addIssue({ code: 'custom', message: 'Food results must include a name and at least one ingredient.' });
  }
  if (!value.is_food && value.items.length > 0) {
    ctx.addIssue({ code: 'custom', message: 'Non-food results must not include ingredients.' });
  }
});

const requestSchema = z.object({
  imageDataUrl: z.string().max(6_000_000).optional(),
  text: z.string().trim().max(3000).optional(),
  correction: z.string().trim().max(1200).optional(),
  purpose: z.enum(['photo', 'description', 'correction']).default('photo'),
  language: z.enum(['fr', 'ar', 'en']).default('fr'),
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json; charset=utf-8' },
  });
}

function fail(error: string, code: string, status: number) {
  // Request text, generated meal data, and provider errors must not enter logs.
  console.error(`[analyze-meal:${code}]`, { status });
  return json({ error, code }, status);
}

class RequestBodyTooLarge extends Error {}

async function readBoundedBody(request: Request, maxBytes: number): Promise<string> {
  const reader = request.body?.getReader();
  if (!reader) return '';
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel().catch(() => undefined);
        throw new RequestBodyTooLarge();
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const body = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder('utf-8', { fatal: true }).decode(body);
}

function parseImageDataUrl(value: string) {
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(value);
  if (!match) throw new Error('La photo doit être au format JPEG, PNG ou WebP.');
  return { mimeType: match[1], data: match[2] };
}

function parseKeySet(name: string): Record<string, string> {
  try {
    const parsed: unknown = JSON.parse(Deno.env.get(name) ?? '{}');
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return Object.fromEntries(
      Object.entries(parsed).filter(([key, value]) => typeof key === 'string' && typeof value === 'string'),
    );
  } catch {
    return {};
  }
}

function getSupabaseKeys() {
  const publishableKeys = parseKeySet('SUPABASE_PUBLISHABLE_KEYS');
  const secretKeys = parseKeySet('SUPABASE_SECRET_KEYS');
  return {
    anonKey: publishableKeys.default || Deno.env.get('SUPABASE_ANON_KEY'),
    serviceRoleKey: secretKeys.default || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),
  };
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (request.method !== 'POST') return fail('Method not allowed.', 'METHOD_NOT_ALLOWED', 405);

  const authorization = request.headers.get('Authorization');
  if (!authorization?.startsWith('Bearer ')) return fail('Authentication required.', 'AUTH_REQUIRED', 401);

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const { anonKey, serviceRoleKey } = getSupabaseKeys();
  const geminiApiKey = Deno.env.get('GEMINI_API_KEY');
  const model = Deno.env.get('GEMINI_MODEL') || 'gemini-3.8-flash';

  if (!supabaseUrl || !anonKey || !serviceRoleKey || !geminiApiKey) {
    const missing = [
      !supabaseUrl && 'SUPABASE_URL',
      !anonKey && 'SUPABASE_PUBLISHABLE_KEYS or SUPABASE_ANON_KEY',
      !serviceRoleKey && 'SUPABASE_SECRET_KEYS or SUPABASE_SERVICE_ROLE_KEY',
      !geminiApiKey && 'GEMINI_API_KEY',
    ].filter(Boolean);
    console.error('analyze-meal missing server configuration:', missing);
    return fail('The server is missing a required secret. Configure Supabase and GEMINI_API_KEY.', 'SERVER_CONFIG_MISSING', 500);
  }

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: userData, error: userError } = await userClient.auth.getUser();
  if (userError || !userData.user) {
    console.error('[analyze-meal:INVALID_SESSION]');
    return fail('Invalid or expired session.', 'INVALID_SESSION', 401);
  }

  let parsedRequest: z.infer<typeof requestSchema>;
  try {
    const contentLength = Number(request.headers.get('content-length'));
    if (Number.isFinite(contentLength) && contentLength > 6_500_000) {
      return fail('Request too large.', 'REQUEST_TOO_LARGE', 413);
    }
    const textBody = await readBoundedBody(request, 6_500_000);
    const validation = requestSchema.safeParse(JSON.parse(textBody));
    if (!validation.success) return fail('Invalid request.', 'INVALID_REQUEST', 400);
    parsedRequest = validation.data;
  } catch (error) {
    if (error instanceof RequestBodyTooLarge) return fail('Request too large.', 'REQUEST_TOO_LARGE', 413);
    return fail('Invalid request.', 'INVALID_REQUEST', 400);
  }

  let image: { mimeType: string; data: string } | null = null;
  try {
    if (parsedRequest.imageDataUrl) image = parseImageDataUrl(parsedRequest.imageDataUrl);
  } catch (error) {
    return fail(error instanceof Error ? error.message : 'Invalid image.', 'INVALID_IMAGE', 400);
  }
  if (!image && !parsedRequest.text) return fail('Provide a meal photo or description.', 'MEAL_INPUT_REQUIRED', 400);

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: subscription, error: subscriptionError } = await admin
    .from('subscriptions')
    .select('status,current_period_end')
    .eq('user_id', userData.user.id)
    .eq('status', 'active')
    .order('updated_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (subscriptionError) {
    console.error('[analyze-meal:SUBSCRIPTION_CHECK_FAILED]');
    return fail('Unable to verify subscription status.', 'SUBSCRIPTION_CHECK_FAILED', 500);
  }
  const premium = Boolean(
    subscription &&
    (!subscription.current_period_end || new Date(subscription.current_period_end).getTime() > Date.now()),
  );

  const configuredLimit = Number(
    Deno.env.get(premium ? 'PREMIUM_DAILY_AI_LIMIT' : 'FREE_DAILY_AI_LIMIT') ||
    (premium ? '100' : '10'),
  );
  const dailyLimit = Number.isFinite(configuredLimit) && configuredLimit > 0
    ? Math.floor(configuredLimit)
    : premium ? 100 : 10;

  const { data: usageId, error: reservationError } = await admin.rpc('reserve_ai_usage', {
    p_user_id: userData.user.id,
    p_purpose: parsedRequest.purpose,
    p_model: model,
    p_daily_limit: dailyLimit,
  });
  if (reservationError) {
    console.error('[analyze-meal:AI_USAGE_CHECK_FAILED]');
    return fail('Unable to verify AI usage.', 'AI_USAGE_CHECK_FAILED', 500);
  }
  if (typeof usageId !== 'string' || !usageId) {
    return fail(`Daily AI analysis limit (${dailyLimit}) reached.`, 'AI_QUOTA_EXHAUSTED', 429);
  }

  const prompt = [
    'You are a careful food identification and nutrition estimation assistant.',
    `Write the user-facing meal name and ingredient names in ${parsedRequest.language === 'fr' ? 'French' : parsedRequest.language === 'ar' ? 'Modern Standard Arabic' : 'English'}.`,
    'Keep the response JSON field names and meal_type enum values exactly as specified by the schema.',
    'Return JSON only, matching the required schema.',
    'If the input is not clearly food, set is_food=false, meal_name="", and items=[].',
    'Identify only visible or explicitly described foods. Do not invent hidden ingredients, sauces, oils, or toppings.',
    'For every ingredient, return count as the number of visually identifiable individual units (for example 3 pasta portions, 4 desserts, or 5 muffins). If no repeated units can be identified confidently, return count=1.',
    'The grams field is the estimated weight of ONE unit only, never the combined weight of all repeated units. Estimate typical nutrition per 100 grams for each ingredient.',
    'Use meal_type breakfast, lunch, dinner, or snack. When uncertain, choose the closest reasonable value.',
    'Nutrition and portion sizes are estimates from limited information. Never claim exact weight or medical certainty.',
    'For Maghreb/Tunisian foods, use the visible/explicitly described dish and do not invent recipe details.',
    parsedRequest.text ? `Meal description: ${parsedRequest.text}` : '',
    parsedRequest.correction ? `User correction: ${parsedRequest.correction}` : '',
  ].filter(Boolean).join('\n');

  const parts: Array<Record<string, unknown>> = [{ text: prompt }];
  if (image) parts.unshift({ inlineData: { mimeType: image.mimeType, data: image.data } });

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25_000);
  let usageCommitted = false;

  try {
    const geminiResponse = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': geminiApiKey,
        },
        body: JSON.stringify({
          contents: [{ role: 'user', parts }],
          generationConfig: {
            temperature: 0.1,
            responseMimeType: 'application/json',
            responseSchema: {
              type: 'OBJECT',
              properties: {
                is_food: { type: 'BOOLEAN' },
                meal_name: { type: 'STRING' },
                meal_type: { type: 'STRING', enum: ['breakfast', 'lunch', 'dinner', 'snack'] },
                items: {
                  type: 'ARRAY',
                  items: {
                    type: 'OBJECT',
                    properties: {
                      name: { type: 'STRING' },
                      grams: { type: 'NUMBER' },
                      count: { type: 'INTEGER' },
                      per_100g: {
                        type: 'OBJECT',
                        properties: {
                          kcal: { type: 'NUMBER' },
                          protein: { type: 'NUMBER' },
                          carbs: { type: 'NUMBER' },
                          fat: { type: 'NUMBER' },
                        },
                        required: ['kcal', 'protein', 'carbs', 'fat'],
                      },
                    },
                    required: ['name', 'grams', 'count', 'per_100g'],
                  },
                },
              },
              required: ['is_food', 'meal_name', 'meal_type', 'items'],
            },
          },
        }),
        signal: controller.signal,
      },
    );

    if (!geminiResponse.ok) {
      console.error('[analyze-meal:GEMINI_API_ERROR]', { status: geminiResponse.status });
      return fail('Gemini could not analyse this meal. Try again with a clearer photo or description.', 'GEMINI_API_ERROR', 502);
    }

    const geminiBody = await geminiResponse.json();
    const responseText = geminiBody.candidates?.[0]?.content?.parts
      ?.map((part: { text?: string }) => part.text ?? '')
      .join('')
      .trim();

    if (!responseText) {
      console.error('[analyze-meal:GEMINI_EMPTY_RESPONSE]');
      return fail('Gemini returned an empty result. Check the photo or description and retry.', 'GEMINI_EMPTY_RESPONSE', 502);
    }

    let decoded: unknown;
    try {
      decoded = JSON.parse(responseText.replace(/^\u0060\u0060\u0060(?:json)?\s*|\s*\u0060\u0060\u0060$/g, ''));
    } catch {
      return fail('Gemini returned invalid JSON. Please retry.', 'GEMINI_INVALID_JSON', 502);
    }

    const result = responseSchema.safeParse(decoded);
    if (!result.success) {
      console.error('[analyze-meal:GEMINI_INVALID_RESULT]');
      return fail('Gemini returned an invalid nutrition result. Please retry.', 'GEMINI_INVALID_RESULT', 502);
    }

    const { data: committedUsage, error: usageError } = await admin.from('ai_usage')
      .update({ success: true })
      .eq('id', usageId)
      .eq('user_id', userData.user.id)
      .eq('success', false)
      .select('id')
      .maybeSingle();
    if (usageError || !committedUsage) {
      console.error('[analyze-meal:AI_USAGE_WRITE_FAILED]');
      return fail('The analysis could not be saved. Please retry.', 'AI_USAGE_WRITE_FAILED', 503);
    }

    usageCommitted = true;
    return json(result.data);
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      return fail('The analysis timed out. Please retry.', 'GEMINI_TIMEOUT', 504);
    }
    console.error('[analyze-meal:ANALYSIS_UNAVAILABLE]');
    return fail('The analysis service is temporarily unavailable.', 'ANALYSIS_UNAVAILABLE', 502);
  } finally {
    if (!usageCommitted) {
      try {
        const { error: releaseError } = await admin.from('ai_usage')
          .delete()
          .eq('id', usageId)
          .eq('user_id', userData.user.id)
          .eq('success', false);
        if (releaseError) console.error('[analyze-meal:AI_USAGE_RELEASE_FAILED]');
      } catch {
        console.error('[analyze-meal:AI_USAGE_RELEASE_FAILED]');
      }
    }
    clearTimeout(timeout);
  }
});
