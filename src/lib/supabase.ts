import { createClient } from '@supabase/supabase-js';

const rawUrl = (import.meta as any).env?.VITE_SUPABASE_URL || 'https://huvfsngqfnxzshsolrso.supabase.co';
// Clean URL in case /rest/v1/ was included
const supabaseUrl = rawUrl.replace(/\/rest\/v1\/?$/, '').replace(/\/$/, '');

const supabaseAnonKey =
  (import.meta as any).env?.VITE_SUPABASE_ANON_KEY ||
  'sb_publishable_xJ1ur8-kEuzNu9b0yDxJoQ_0vAYlBZC';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
