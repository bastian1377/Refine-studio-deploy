import Link from "next/link"
import { redirect } from "next/navigation"
import { LoginForm } from "@/components/admin/login-form"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { getAdminSession } from "@/lib/admin-auth"
import { supabaseConfig } from "@/lib/supabase/config"

export const dynamic = "force-dynamic"

export default async function LoginPage() {
  let problem: string | null = supabaseConfig ? null : "The dashboard is not connected to its database yet."
  if (supabaseConfig) {
    // A database that cannot be reached should still show the login page, with an explanation.
    const session = await getAdminSession().catch((error) => {
      console.error("Could not check the login", error)
      return null
    })
    if (!session) problem = "The dashboard cannot reach its database right now. Try again in a moment."
    if (session?.status === "admin") redirect("/admin")
    if (session?.status === "not-admin") problem = "This account does not have access to the dashboard."
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-muted/50 p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <h1>
            <CardTitle>Refine Studio dashboard</CardTitle>
          </h1>
          <CardDescription>Log in to manage photos and stylists.</CardDescription>
        </CardHeader>
        <CardContent>
          <LoginForm problem={problem} />
        </CardContent>
      </Card>
      <Link href="/" className="text-sm text-muted-foreground underline-offset-4 hover:underline">
        Back to the website
      </Link>
    </main>
  )
}
