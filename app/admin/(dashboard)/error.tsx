"use client"

import { Button } from "@/components/ui/button"

export default function DashboardError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <h1 className="text-xl font-semibold">The dashboard could not load</h1>
      <p className="mt-2 text-muted-foreground">
        The database may be paused or briefly unavailable. Your website is still up, and nothing was changed.
      </p>
      <Button className="mt-6" onClick={reset}>
        Try again
      </Button>
    </div>
  )
}
