import { createClient } from '@supabase/supabase-js'

/**
 * Supabase browser client.
 *
 * The app has no login screen: the first visit calls signInAnonymously(),
 * which Supabase turns into a real user with a stable UUID. That UUID is what
 * the RLS policies in supabase/schema.sql compare against, so the public anon
 * key can only ever reach the current visitor's own rows.
 */

const url = import.meta.env.VITE_SUPABASE_URL?.trim()
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()

export const isSupabaseConfigured = Boolean(url && anonKey)

export const supabase = isSupabaseConfigured
  ? createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
        storageKey: 'studyflow:supabase-auth',
      },
    })
  : null

let userPromise = null

function readableAuthError(message) {
  const text = String(message || '')
  if (/anonymous.*(disabled|not enabled|not allowed)/i.test(text) || /anonymous sign-?ins? (are|is) (disabled|not)/i.test(text)) {
    return 'Anonymous sign-ins are turned off for this Supabase project. Enable them in Authentication → Sign In / Providers.'
  }
  if (/invalid api key|no api key|jwt/i.test(text)) {
    return 'Supabase rejected the API key. Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.'
  }
  return text || 'Could not start a Supabase session.'
}

/** Resolves to the anonymous user, creating it once per browser if needed. */
export function ensureAnonymousUser() {
  if (!supabase) return Promise.resolve(null)
  if (!userPromise) {
    userPromise = (async () => {
      const { data: existing, error: sessionError } = await supabase.auth.getSession()
      if (sessionError) throw new Error(readableAuthError(sessionError.message))
      if (existing?.session?.user) return existing.session.user

      const { data, error } = await supabase.auth.signInAnonymously()
      if (error) throw new Error(readableAuthError(error.message))
      if (!data?.user) throw new Error('Could not create a guest workspace.')
      return data.user
    })().catch((error) => {
      userPromise = null
      throw error
    })
  }
  return userPromise
}
