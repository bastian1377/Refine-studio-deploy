"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Calendar, MessageSquare, Phone, User } from "lucide-react"
import { SitePhoto } from "@/components/site-photo"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { useBooking } from "@/contexts/booking-context"
import { bookingLabel } from "@/lib/stylists"
import type { PublicStylist } from "@/lib/site-data"

const callLink = (phone: string) => `tel:${phone.replace(/[^0-9+]/g, "")}`
const textLink = (phone: string, name: string) =>
  `sms:${phone.replace(/[^0-9+]/g, "")}?body=${encodeURIComponent(`Hi, I'd like to book an appointment with ${name}.`)}`

export function BookingSection({ stylists }: { stylists: PublicStylist[] }) {
  const { selectedStylistId, setSelectedStylistId } = useBooking()
  const [selectedId, setSelectedId] = useState(stylists[0]?.id)

  // A service card's Book button picks its stylist here
  useEffect(() => {
    if (selectedStylistId) {
      setSelectedId(selectedStylistId)
      setSelectedStylistId(null)
    }
  }, [selectedStylistId, setSelectedStylistId])

  const selected = stylists.find((stylist) => stylist.id === selectedId) ?? stylists[0]

  if (!selected) {
    return (
      <p className="mt-8 text-center text-muted-foreground">
        Please{" "}
        <Link href="#contact" className="text-primary underline">
          contact the salon
        </Link>{" "}
        to book an appointment.
      </p>
    )
  }

  return (
    <div className="mt-8 max-w-4xl mx-auto">
      <Card className="bg-white shadow-lg border-primary/10">
        <CardContent className="p-6">
          <h3 className="text-xl font-bold mb-4">Select Your Stylist</h3>
          <RadioGroup value={selected.id} onValueChange={setSelectedId} className="grid gap-4 md:grid-cols-2">
            {stylists.map((stylist) => (
              <div key={stylist.id} className="relative">
                <RadioGroupItem value={stylist.id} id={stylist.id} className="peer sr-only" />
                <Label
                  htmlFor={stylist.id}
                  className="flex h-full gap-4 p-4 border rounded-lg cursor-pointer hover:bg-secondary peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-secondary/50"
                >
                  <div className="relative h-16 w-16 rounded-full overflow-hidden flex-shrink-0">
                    {stylist.photo ? (
                      <SitePhoto src={stylist.photo} alt={stylist.name} />
                    ) : (
                      <div className="flex h-full items-center justify-center bg-muted">
                        <User aria-hidden="true" className="h-7 w-7 text-muted-foreground" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-medium break-words">{stylist.name}</h4>
                    {stylist.role && <p className="text-sm text-muted-foreground break-words">{stylist.role}</p>}
                    {stylist.bio && (
                      <p className="mt-1 text-xs font-normal leading-relaxed text-muted-foreground break-words">
                        {stylist.bio}
                      </p>
                    )}
                    {stylist.phone && (
                      <div className="mt-2 flex gap-2">
                        <Link
                          href={callLink(stylist.phone)}
                          className="text-xs flex items-center gap-1 text-primary hover:underline"
                        >
                          <Phone className="h-3 w-3" />
                          Call
                        </Link>
                        <Link
                          href={textLink(stylist.phone, stylist.name)}
                          className="text-xs flex items-center gap-1 text-primary hover:underline"
                        >
                          <MessageSquare className="h-3 w-3" />
                          Text
                        </Link>
                      </div>
                    )}
                  </div>
                </Label>
              </div>
            ))}
          </RadioGroup>

          <div className="mt-6 pt-6 border-t">
            <h3 className="font-medium mb-3">Book with {selected.name}</h3>
            <div className="flex flex-col gap-3 sm:flex-row">
              {selected.booking_url && (
                <Button asChild className="flex-1">
                  <a href={selected.booking_url} target="_blank" rel="noopener noreferrer">
                    <Calendar className="h-4 w-4" />
                    {bookingLabel(selected.booking_platform)}
                  </a>
                </Button>
              )}
              {selected.phone && (
                <>
                  <Button asChild variant={selected.booking_url ? "outline" : "default"} className="flex-1">
                    <a href={callLink(selected.phone)}>
                      <Phone className="h-4 w-4" />
                      Call
                    </a>
                  </Button>
                  <Button asChild variant="outline" className="flex-1">
                    <a href={textLink(selected.phone, selected.name)}>
                      <MessageSquare className="h-4 w-4" />
                      Text
                    </a>
                  </Button>
                </>
              )}
              {!selected.booking_url && !selected.phone && (
                <Button asChild className="flex-1">
                  <Link href="#contact">Contact the salon to book</Link>
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
