import { createClient } from '@supabase/supabase-js';

// ------------------------------------------------------------------
// CONFIGURATION: Replace these values with your Supabase Project details
// You can find these in Supabase Dashboard -> Project Settings -> API
// ------------------------------------------------------------------

const SUPABASE_URL: string = 'https://xkwkqvxkeqvjqsyxyjgz.supabase.co';
const SUPABASE_ANON_KEY: string = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inhrd2txdnhrZXF2anFzeXh5amd6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njg5ODI5OTksImV4cCI6MjA4NDU1ODk5OX0.DF6X-lmBtBleUrW69MrNGQsf8i3CbAAXYoQwGhGCpUk';

// Check if credentials are set
const isConfigured = SUPABASE_URL !== 'YOUR_SUPABASE_URL' && SUPABASE_ANON_KEY !== 'YOUR_SUPABASE_ANON_KEY';

if (!isConfigured) {
  console.warn('Supabase is not configured. Please update supabaseClient.ts with your URL and Key.');
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export const isSupabaseConfigured = () => isConfigured;
