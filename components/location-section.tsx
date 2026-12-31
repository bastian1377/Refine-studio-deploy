import { MapPin, Navigation } from "lucide-react"
import { Button } from "@/components/ui/button"
import { APPLE_MAPS_URL, GOOGLE_MAPS_URL, SHOP_CITY, SHOP_STREET } from "@/lib/location"

const mapLinks = [
  { label: "Open in Apple Maps", href: APPLE_MAPS_URL },
  { label: "Open in Google Maps", href: GOOGLE_MAPS_URL },
]

export function LocationSection() {
  return (
    <section id="location" className="scroll-mt-16 py-12 md:py-24 bg-muted/50">
      <div className="container px-4 md:px-6">
        <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
          <h2 className="text-3xl font-bold tracking-tighter md:text-4xl">Location</h2>
          <p className="mt-2 text-muted-foreground">Tap a map below for directions to the shop.</p>
          <p className="mt-8 flex items-center gap-2 text-lg font-medium">
            <MapPin className="h-6 w-6 shrink-0 text-primary" aria-hidden="true" />
            <span className="text-left">
              {SHOP_STREET}, <br className="sm:hidden" />
              {SHOP_CITY}
            </span>
          </p>
          <div className="mt-6 flex w-full flex-col justify-center gap-4 sm:w-auto sm:flex-row">
            {mapLinks.map(({ label, href }) => (
              <Button key={label} size="lg" asChild>
                <a href={href} target="_blank" rel="noopener noreferrer">
                  <Navigation aria-hidden="true" />
                  {label}
                </a>
              </Button>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
