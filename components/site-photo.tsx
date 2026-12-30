import Image from "next/image"
import { Scissors } from "lucide-react"
import { cn } from "@/lib/utils"

/** Fills its container with a photo, or with a plain placeholder when there is none. */
export function SitePhoto({ src, alt, className }: { src: string | null; alt: string; className?: string }) {
  if (!src) {
    return (
      <div aria-hidden="true" className="flex h-full w-full items-center justify-center bg-muted">
        <Scissors className="h-8 w-8 text-muted-foreground/50" />
      </div>
    )
  }
  return <Image src={src} alt={alt} fill className={cn("object-cover", className)} />
}
