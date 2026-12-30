import Link from "next/link"
import { ExternalLink } from "lucide-react"
import { signOut } from "@/app/admin/actions"
import { AdminNav } from "@/components/admin/admin-nav"
import { Button } from "@/components/ui/button"
import { requireAdminPage } from "@/lib/admin-auth"

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  await requireAdminPage()

  return (
    <div className="min-h-screen bg-muted/50">
      <header className="sticky top-0 z-40 border-b bg-background">
        <div className="container flex flex-wrap items-center justify-between gap-x-6 px-4 md:px-8">
          <Link href="/admin" className="flex h-14 items-center text-lg font-semibold tracking-tight">
            Refine Studio
          </Link>
          <div className="order-3 w-full sm:order-none sm:w-auto sm:flex-1">
            <AdminNav />
          </div>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" asChild>
              <a href="/" target="_blank" rel="noopener noreferrer">
                View site
                <ExternalLink aria-hidden="true" />
              </a>
            </Button>
            <form action={signOut}>
              <Button variant="ghost" size="sm" type="submit">
                Log out
              </Button>
            </form>
          </div>
        </div>
      </header>
      <main className="container px-4 py-8 md:px-8">{children}</main>
    </div>
  )
}
