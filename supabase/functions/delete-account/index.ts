import { createClient } from 'npm:@supabase/supabase-js@2.120.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json; charset=utf-8' },
  });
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
  if (!supabaseUrl || !anonKey || !serviceRoleKey) return json({ error: 'Server configuration is incomplete.' }, 500);

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: userData, error: userError } = await userClient.auth.getUser();
  if (userError || !userData.user) return json({ error: 'Invalid or expired session.' }, 401);

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const userId = userData.user.id;

  // Photos are stored directly inside each user's UUID folder.
  for (let page = 0; page < 100; page += 1) {
    const { data: objects, error: listError } = await admin.storage
      .from('meal-photos')
      .list(userId, { limit: 1000, offset: 0, sortBy: { column: 'name', order: 'asc' } });
    if (listError) return json({ error: 'Could not list account photos for deletion.' }, 500);
    const paths = (objects ?? [])
      .filter((object) => object.id && object.name)
      .map((object) => `${userId}/${object.name}`);
    if (paths.length > 0) {
      const { error: removeError } = await admin.storage.from('meal-photos').remove(paths);
      if (removeError) return json({ error: 'Could not delete all account photos. Account was not deleted.' }, 500);
    }
    if (!objects || objects.length === 0 || objects.length < 1000) break;
    if (paths.length === 0) return json({ error: 'Unexpected nested storage content; account deletion was stopped safely.' }, 500);
  }

  const { error: deleteError } = await admin.auth.admin.deleteUser(userId);
  if (deleteError) return json({ error: 'Could not delete the authenticated account.' }, 500);
  return json({ success: true });
});
