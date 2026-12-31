"use client"

import { Clock, User } from "lucide-react"
import { Card, CardContent, CardFooter } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { SitePhoto } from "@/components/site-photo"
import { useBooking } from "@/contexts/booking-context"
import { useRouter } from "next/navigation"

interface ServiceCardProps {
  title: string
  description: string
  price: string
  duration: string
  imageSrc: string | null
  stylist?: string
  stylistId?: string
}

export function ServiceCard({ title, description, price, duration, imageSrc, stylist, stylistId }: ServiceCardProps) {
  const { setSelectedStylistId } = useBooking()
  const router = useRouter()

  const handleBookClick = () => {
    if (stylistId) {
      setSelectedStylistId(stylistId)

      // Navigate to the booking section
      const bookingSection = document.getElementById("booking")
      if (bookingSection) {
        bookingSection.scrollIntoView({ behavior: "smooth" })
      }
    } else {
      // If no stylist ID, just navigate to the booking section
      router.push("#booking")
    }
  }

  return (
    <Card className="overflow-hidden transition-all duration-200 hover:shadow-md">
      <div className="relative h-48 overflow-hidden">
        <SitePhoto
          src={imageSrc}
          alt={title}
          className="transition-transform duration-300 hover:scale-105"
        />
      </div>
      <CardContent className="p-6">
        <div className="space-y-2">
          <h3 className="font-bold text-xl break-words">{title}</h3>
          {description && <p className="whitespace-pre-line break-words text-muted-foreground">{description}</p>}

          {/* Display stylist if provided */}
          {stylist && (
            <div className="flex items-center gap-1 text-sm mt-2">
              <User className="h-3.5 w-3.5 text-primary" />
              <span>By {stylist}</span>
            </div>
          )}
        </div>
      </CardContent>
      <CardFooter className="flex justify-between gap-4 p-6 pt-0">
        <div className="min-w-0 break-words">
          {price && <p className="font-medium text-lg">{price}</p>}
          {duration && (
            <div className="flex items-center gap-1 text-sm text-muted-foreground">
              <Clock className="h-3.5 w-3.5 flex-shrink-0" />
              <span className="min-w-0">{duration}</span>
            </div>
          )}
        </div>
        <Button onClick={handleBookClick}>Book</Button>
      </CardFooter>
    </Card>
  )
}

