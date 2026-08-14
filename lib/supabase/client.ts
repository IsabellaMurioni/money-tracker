import { createBrowserClient } from '@supabase/ssr'

// Browser-side Supabase client, for use in 'use client' components/hooks.
// Only ever reads NEXT_PUBLIC_* env vars - safe to ship to the browser.
// Row Level Security in the database is what actually protects data, not
// secrecy of these values.
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}
