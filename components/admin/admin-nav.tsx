"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"

const links = [
  { href: "/admin", label: "Photos" },
  { href: "/admin/stylists", label: "Stylists" },
]

export function AdminNav() {
  const pathname = usePathname()
  return (
    <nav aria-label="Dashboard" className="flex gap-6">
      {links.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          aria-current={pathname === link.href ? "page" : undefined}
          className={cn(
            "flex h-12 items-center border-b-2 text-sm font-medium sm:h-14",
            pathname === link.href
              ? "border-primary"
              : "border-transparent text-muted-foreground hover:text-foreground",
          )}
        >
          {link.label}
        </Link>
      ))}
    </nav>
  )
}
