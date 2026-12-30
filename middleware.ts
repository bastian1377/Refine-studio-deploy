import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"
import { supabaseConfig } from "@/lib/supabase/config"

const LOGIN_PATH = "/admin/login"

export async function middleware(request: NextRequest) {
  const isLogin = request.nextUrl.pathname === LOGIN_PATH
  let response = NextResponse.next({ request })
  let signedIn = false

  if (supabaseConfig) {
    const supabase = createServerClient(supabaseConfig.url, supabaseConfig.anonKey, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          response = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
          Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value))
        },
      },
    })
    // Verifies the login and refreshes it when it is about to expire.
    const { data } = await supabase.auth.getClaims()
    signedIn = Boolean(data?.claims)
  }

  // This only checks for a login. Pages and actions also check that the account is an admin.
  // Actions are let through so they can answer "your login has expired" instead of a silent redirect.
  const isAction = request.method === "POST" && request.headers.has("next-action")
  if (!signedIn && !isLogin && !isAction) {
    const redirect = NextResponse.redirect(new URL(LOGIN_PATH, request.url))
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie))
    return redirect
  }

  return response
}

export const config = { matcher: ["/admin", "/admin/:path*"] }
