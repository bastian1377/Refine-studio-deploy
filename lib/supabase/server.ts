import "server-only"

import { cookies } from "next/headers"
import { createServerClient } from "@supabase/ssr"
import { supabaseConfig } from "@/lib/supabase/config"

/** Client that acts as the signed-in visitor, so the database's own rules apply to every call. */
export async function createSessionClient() {
  if (!supabaseConfig) throw new Error("Supabase is not configured")
  const cookieStore = await cookies()

  return createServerClient(supabaseConfig.url, supabaseConfig.anonKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
        } catch {
          // Pages cannot set cookies. The middleware refreshes the session instead.
        }
      },
    },
  })
}
