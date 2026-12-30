import "server-only"

import { cache } from "react"
import { redirect } from "next/navigation"
import { supabaseConfig } from "@/lib/supabase/config"
import { createSessionClient } from "@/lib/supabase/server"

export type AdminStatus = "signed-out" | "not-admin" | "admin"

export const getAdminSession = cache(async () => {
  if (!supabaseConfig) return { status: "signed-out" as AdminStatus, supabase: null }

  const supabase = await createSessionClient()
  const { data } = await supabase.auth.getClaims()
  if (!data?.claims) return { status: "signed-out" as AdminStatus, supabase }

  // Asked of the database on every request, so removing an admin takes effect at once.
  const { data: isAdmin, error } = await supabase.rpc("is_admin")
  if (error) throw new Error(`Could not check admin access: ${error.message}`)
  return { status: (isAdmin === true ? "admin" : "not-admin") as AdminStatus, supabase }
})

/** For pages: returns a client for the signed-in admin, or sends the visitor to the login page. */
export async function requireAdminPage() {
  const { status, supabase } = await getAdminSession()
  if (status !== "admin" || !supabase) redirect("/admin/login")
  return supabase
}
