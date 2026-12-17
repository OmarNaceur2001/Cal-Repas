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
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json; charset=utf-8' },
  });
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
  if (request.method !== 'POST') return json({ error: 'Method not allowed.' }, 405);

  const authorization = request.headers.get('Authorization');
  if (!authorization?.startsWith('Bearer ')) return json({ error: 'Authentication required.' }, 401);

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const { anonKey, serviceRoleKey } = getSupabaseKeys();
  const geminiApiKey = Deno.env.get('GEMINI_API_KEY');
  const model = Deno.env.get('GEMINI_MODEL') || 'gemini-3.8-flash';

  if (!supabaseUrl || !anonKey || !serviceRoleKey || !geminiApiKey) {
    return json({ error: 'The server is missing a required secret. Configure Supabase and GEMINI_API_KEY.' }, 500);
  }

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: userData, error: userError } = await userClient.auth.getUser();
  if (userError || !userData.user) return json({ error: 'Invalid or expired session.' }, 401);

  let parsedRequest: z.infer<typeof requestSchema>;
  try {
    const textBody = await request.text();
    if (textBody.length > 6_500_000) return json({ error: 'Request too large.' }, 413);
    parsedRequest = requestSchema.parse(JSON.parse(textBody));
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : 'Invalid request.' }, 400);
  }

  let image: { mimeType: string; data: string } | null = null;
  try {
    if (parsedRequest.imageDataUrl) image = parseImageDataUrl(parsedRequest.imageDataUrl);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : 'Invalid image.' }, 400);
  }
  if (!image && !parsedRequest.text) return json({ error: 'Provide a meal photo or description.' }, 400);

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

  if (subscriptionError) return json({ error: 'Unable to verify subscription status.' }, 500);
  const premium = Boolean(
    subscription &&
    (!subscription.current_period_end || new Date(subscription.current_period_end).getTime() > Date.now()),
  );

  const startOfDay = new Date();
  startOfDay.setUTCHours(0, 0, 0, 0);
  const configuredLimit = Number(
    Deno.env.get(premium ? 'PREMIUM_DAILY_AI_LIMIT' : 'FREE_DAILY_AI_LIMIT') ||
    (premium ? '100' : '10'),
  );
  const dailyLimit = Number.isFinite(configuredLimit) && configuredLimit > 0
    ? Math.floor(configuredLimit)
    : premium ? 100 : 10;

  const { count, error: usageReadError } = await admin
    .from('ai_usage')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userData.user.id)
    .eq('success', true)
    .gte('created_at', startOfDay.toISOString());
  if (usageReadError) return json({ error: 'Unable to verify AI usage.' }, 500);
  if ((count ?? 0) >= dailyLimit) {
    return json({
      code: 'AI_QUOTA_EXHAUSTED',
      error: `Daily AI analysis limit (${dailyLimit}) reached.`,
    }, 429);
  }

  const prompt = [
    'You are a careful food identification and nutrition estimation assistant.',
    'Return JSON only, matching the required schema.',
    'If the input is not clearly food, set is_food=false, meal_name="", and items=[].',
    'Identify only visible or explicitly described foods. Do not invent hidden ingredients, sauces, oils, or toppings.',
    'Estimate the edible portion in grams and typical nutrition per 100 grams for each ingredient.',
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
                    required: ['name', 'grams', 'per_100g'],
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
      const failure = await geminiResponse.text();
      console.error('Gemini API error:', geminiResponse.status, failure.slice(0, 1200));
      return json({ error: 'Gemini could not analyse this meal. Try again with a clearer photo or description.' }, 502);
    }

    const geminiBody = await geminiResponse.json();
    const responseText = geminiBody.candidates?.[0]?.content?.parts
      ?.map((part: { text?: string }) => part.text ?? '')
      .join('')
      .trim();

    if (!responseText) return json({ error: 'Gemini returned an empty result.' }, 502);

    let decoded: unknown;
    try {
      decoded = JSON.parse(responseText.replace(/^\u0060\u0060\u0060(?:json)?\s*|\s*\u0060\u0060\u0060$/g, ''));
    } catch {
      return json({ error: 'Gemini returned invalid JSON. Please retry.' }, 502);
    }

    const result = responseSchema.safeParse(decoded);
    if (!result.success) {
      console.error('Gemini response validation failed:', result.error.flatten());
      return json({ error: 'Gemini returned an invalid nutrition result. Please retry.' }, 502);
    }

    const { error: usageError } = await admin.from('ai_usage').insert({
      user_id: userData.user.id,
      purpose: parsedRequest.purpose,
      model,
      success: true,
    });
    if (usageError) {
      console.error('AI usage could not be recorded:', usageError.message);
      return json({ error: 'The analysis could not be saved. Please retry.' }, 503);
    }

    return json(result.data);
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      return json({ error: 'The analysis timed out. Please retry.' }, 504);
    }
    console.error('analyze-meal failed:', error);
    return json({ error: 'The analysis service is temporarily unavailable.' }, 502);
  } finally {
    clearTimeout(timeout);
  }
});
