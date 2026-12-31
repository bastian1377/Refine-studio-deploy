"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Clock,
  MapPin,
  Phone,
  Mail,
  Instagram,
  Facebook,
  Star,
  MessageSquare,
  ChevronDown,
  ChevronUp,
} from "lucide-react"
import { ServiceCard } from "@/components/service-card"
import { TestimonialCard } from "@/components/testimonial-card"
import { GallerySection } from "@/components/gallery-section"
import { BookingSection } from "@/components/booking-section"
import { LocationSection } from "@/components/location-section"
import { SitePhoto } from "@/components/site-photo"
import { BookingProvider } from "@/contexts/booking-context"
import { SHOP_ADDRESS } from "@/lib/location"
import { serviceCategories } from "@/lib/services"
import type { SiteContent } from "@/lib/site-data"

export function HomePage({ content }: { content: SiteContent }) {
  const [showAllServices, setShowAllServices] = useState(false)

  // Define the number of services to show initially
  const initialServicesToShow = 3

  // Only show services by stylists who still work here, with the names and text set in the dashboard
  const stylistNames = new Map(content.stylists.map((stylist) => [stylist.id, stylist.name]))
  const categories = serviceCategories
    .map((category) => ({
      ...category,
      services: category.services
        .filter((service) => stylistNames.has(service.stylistId))
        .map((service) => ({ ...service, ...content.serviceText[service.id] })),
    }))
    .filter((category) => category.services.length > 0)

  const [activeTab, setActiveTab] = useState(categories[0]?.id)
  const activeCategory = categories.find((category) => category.id === activeTab) ?? categories[0]
  const activeServices = activeCategory?.services ?? []
  const servicesToDisplay = showAllServices ? activeServices : activeServices.slice(0, initialServicesToShow)

  // Toggle function for the "View Full Service Menu" button
  const toggleServiceDisplay = () => {
    setShowAllServices(!showAllServices)
  }

  // Handle tab change
  const handleTabChange = (value: string) => {
    setActiveTab(value)
    setShowAllServices(false) // Reset to show only initial services when changing tabs
  }

  return (
    <BookingProvider>
      <div className="flex min-h-screen flex-col">
        {/* Navigation */}
        <header className="sticky top-0 z-40 w-full border-b bg-background/95 backdrop-blur">
          <div className="container flex h-16 items-center justify-between">
            <div className="flex items-center gap-2">
              {content.logo && (
                <Image
                  src={content.logo}
                  alt="Refine Studio logo"
                  width={32}
                  height={32}
                  className="h-8 w-8 rounded-full object-cover"
                />
              )}
              <span className="text-xl font-semibold tracking-tight">Refine Studio</span>
            </div>
            <nav className="hidden md:flex gap-6">
              <Link href="#services" className="text-sm font-medium hover:text-primary">
                Services
              </Link>
              <Link href="#gallery" className="text-sm font-medium hover:text-primary">
                Gallery
              </Link>
              <Link href="#testimonials" className="text-sm font-medium hover:text-primary">
                Testimonials
              </Link>
              <Link href="#location" className="text-sm font-medium hover:text-primary">
                Location
              </Link>
              <Link href="#contact" className="text-sm font-medium hover:text-primary">
                Contact
              </Link>
            </nav>
            <div>
              <Button asChild>
                <Link href="#booking">Book Now</Link>
              </Button>
            </div>
          </div>
        </header>

        <main className="flex-1">
          {/* Hero Section */}
          <section className="relative">
            <div className="absolute inset-0 bg-black/60 z-10" />
            <div className="relative h-[70vh] overflow-hidden">
              {content.hero ? (
                <Image src={content.hero} alt="" fill className="object-cover" priority />
              ) : (
                <div className="h-full bg-primary" />
              )}
            </div>
            <div className="absolute inset-0 z-20 flex items-center justify-center text-center">
              <div className="container px-4 md:px-6">
                <div className="space-y-4 text-white">
                  <h1 className="text-4xl font-bold tracking-tighter sm:text-5xl md:text-6xl">
                    Welcome to Refine Studio
                  </h1>
                  <p className="mx-auto max-w-[700px] text-lg md:text-xl">
                    Where beauty meets relaxation. Experience premium salon services in an elegant atmosphere.
                  </p>
                  <div className="space-x-4">
                    <Button size="lg" asChild>
                      <Link href="#booking">Book Appointment</Link>
                    </Button>
                    <Button
                      size="lg"
                      variant="outline"
                      className="bg-white/10 hover:bg-white/20 border-white/50"
                      asChild
                    >
                      <Link href="#services">Explore Services</Link>
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* About Section */}
          <section className="py-12 md:py-24 bg-muted/50">
            <div className="container px-4 md:px-6">
              <div className="grid gap-6 lg:grid-cols-2 lg:gap-12 items-center">
                <div className="space-y-4">
                  <h2 className="text-3xl font-bold tracking-tighter md:text-4xl">About Refine Studio</h2>
                  <p className="text-muted-foreground">
                    Refine Studio is a premium salon dedicated to enhancing your natural beauty. Our team of skilled
                    professionals is committed to providing exceptional service in a relaxing environment.
                  </p>
                  <p className="text-muted-foreground">
                    We use only high-quality products and stay updated with the latest trends and techniques to ensure
                    you receive the best care possible.
                  </p>
                  <div className="flex flex-col sm:flex-row gap-4">
                    <div className="flex items-center gap-2">
                      <Clock className="h-5 w-5 text-primary" />
                      <span>Mon-Sat: 9am-7pm</span>
                      <span>Sunday by Appointment</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="h-5 w-5 text-primary" />
                      <Link href="#location" className="underline underline-offset-4 hover:text-primary">
                        {SHOP_ADDRESS}
                      </Link>
                    </div>
                  </div>
                </div>
                <div className="relative aspect-video overflow-hidden rounded-xl lg:aspect-square">
                  <SitePhoto src={content.about} alt="Refine Studio salon" />
                </div>
              </div>
            </div>
          </section>

          {/* Services Section */}
          <section id="services" className="py-12 md:py-24">
            <div className="container px-4 md:px-6">
              <div className="flex flex-col items-center justify-center space-y-4 text-center">
                <div className="space-y-2">
                  <h2 className="text-3xl font-bold tracking-tighter md:text-4xl">Our Services</h2>
                  <p className="mx-auto max-w-[700px] text-muted-foreground md:text-xl">
                    Discover our range of premium beauty and hair services designed to make you look and feel your best.
                  </p>
                </div>
              </div>
              <Tabs value={activeCategory?.id} className="mt-8" onValueChange={handleTabChange}>
                <div className="flex justify-center">
                  <TabsList>
                    {categories.map((category) => (
                      <TabsTrigger key={category.id} value={category.id}>
                        {category.label}
                      </TabsTrigger>
                    ))}
                  </TabsList>
                </div>
                {categories.map((category) => (
                  <TabsContent key={category.id} value={category.id} className="mt-6">
                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                      {servicesToDisplay.map((service) => (
                        <ServiceCard
                          key={service.id}
                          title={service.title}
                          description={service.description}
                          price={service.price}
                          duration={service.duration}
                          imageSrc={content.servicePhotos[service.id]}
                          stylist={stylistNames.get(service.stylistId)}
                          stylistId={service.stylistId}
                        />
                      ))}
                    </div>
                  </TabsContent>
                ))}
              </Tabs>
              {activeServices.length > initialServicesToShow && (
                <div className="mt-10 flex justify-center">
                  <Button
                    variant="outline"
                    size="lg"
                    onClick={toggleServiceDisplay}
                    className="mx-auto flex items-center gap-2"
                  >
                    {showAllServices ? (
                      <>
                        Show Less <ChevronUp className="h-4 w-4" />
                      </>
                    ) : (
                      <>
                        View Full Service Menu <ChevronDown className="h-4 w-4" />
                      </>
                    )}
                  </Button>
                </div>
              )}
            </div>
          </section>

          {/* Gallery Section */}
          <section id="gallery" className="py-12 md:py-24 bg-muted/50">
            <div className="container px-4 md:px-6">
              <div className="flex flex-col items-center justify-center space-y-4 text-center">
                <div className="space-y-2">
                  <h2 className="text-3xl font-bold tracking-tighter md:text-4xl">Our Gallery</h2>
                  <p className="mx-auto max-w-[700px] text-muted-foreground md:text-xl">
                    Browse through our portfolio showcasing our best work and salon atmosphere.
                  </p>
                </div>
              </div>
              <GallerySection photos={content.gallery} />
            </div>
          </section>

         {/* Testimonials Section */}
<section id="testimonials" className="py-12 md:py-24">
  <div className="container px-4 md:px-6">
    <div className="flex flex-col items-center justify-center space-y-4 text-center">
      <div className="space-y-2">
        <h2 className="text-3xl font-bold tracking-tighter md:text-4xl">What Our Clients Say</h2>
        <p className="mx-auto max-w-[700px] text-muted-foreground md:text-xl">
          Read testimonials from our satisfied clients about their experience at Refine Studio.
        </p>
      </div>
    </div>

    {/* Replace the old testimonial cards with these three */}
    <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      <TestimonialCard
        name="Marcella Ruuemau"
        quote="I took my son to Refine Studio and had a pleasant experience! Barber Louis was amazing with my son and very patient! We'll definitely be going there from now on! Great with children."
        rating={5}
        service="Kids Haircut"
      />
      <TestimonialCard
        name="Bianca Palacios"
        quote="Took my girl in for her first-time trim, little to no wait, walk-in, and she loved it! Thank you!"
        rating={5}
        service="Kids Haircut"
      />
      <TestimonialCard
        name="Raul Franco"
        quote="I had an amazing experience at Refine Studio. The staff was incredibly friendly and professional. My barber, Yanet, took the time to understand exactly what I wanted and delivered a fantastic haircut. The shop was clean and had a relaxing atmosphere. I would highly recommend Refine Studio to anyone looking for top-notch service and a great haircut."
        rating={5}
        service="Men's Haircut"
      />
    </div>

    <div className="mt-10 text-center">
      <div className="inline-flex items-center gap-2 text-sm text-muted-foreground">
        <div className="flex">
          {[1, 2, 3, 4, 5].map((star) => (
            <Star key={star} className="h-5 w-5 fill-primary text-primary" />
          ))}
        </div>
        <span>4.8 average rating from 100+ reviews</span>
      </div>
    </div>
  </div>
</section>


          {/* Booking Section */}
          <section id="booking" className="py-12 md:py-24 bg-muted">
            <div className="container px-4 md:px-6">
              <div className="flex flex-col items-center justify-center space-y-4 text-center">
                <div className="space-y-2">
                  <h2 className="text-3xl font-bold tracking-tighter md:text-4xl">Book Your Appointment</h2>
                  <p className="mx-auto max-w-[700px] md:text-xl text-muted-foreground">
                    Choose your stylist and service, then schedule your visit to Refine Studio.
                  </p>
                </div>
              </div>
              <BookingSection stylists={content.stylists} />
            </div>
          </section>

          {/* Location Section */}
          <LocationSection />

          {/* Contact Section */}
          <section id="contact" className="py-12 md:py-24">
            <div className="container px-4 md:px-6">
              <div className="max-w-3xl mx-auto">
                <div className="text-center mb-10">
                  <h2 className="text-3xl font-bold tracking-tighter md:text-4xl">Contact Us</h2>
                  <p className="text-muted-foreground mt-2">
                    Have questions or need more information? Reach out to us using the information below.
                  </p>
                </div>

                <div className="grid gap-8 md:grid-cols-2">
                  <div className="flex items-start gap-4">
                    <MapPin className="h-6 w-6 text-primary mt-1" />
                    <div>
                      <h3 className="font-medium text-lg">Address</h3>
                      <p className="text-muted-foreground">{SHOP_ADDRESS}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-4">
                    <Phone className="h-6 w-6 text-primary mt-1" />
                    <div>
                      <h3 className="font-medium text-lg">Phone</h3>
                      <div className="flex gap-3 mt-1">
                        <Link href="tel:4323859381" className="text-primary hover:underline flex items-center gap-1">
                          <Phone className="h-4 w-4" />
                          Call
                        </Link>
                        <Link
                          href="sms:4323859381?body=Hi%20Refine%20Studio%2C%20I%27d%20like%20to%20inquire%20about%20"
                          className="text-primary hover:underline flex items-center gap-1"
                        >
                          <MessageSquare className="h-4 w-4" />
                          Text
                        </Link>
                      </div>
                      <p className="text-muted-foreground mt-1">(432) 385-9381</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-4">
                    <Mail className="h-6 w-6 text-primary mt-1" />
                    <div>
                      <h3 className="font-medium text-lg">Email</h3>
                      <p className="text-muted-foreground">
                        <Link
                          href="mailto:refinestudio40@gmail.com?subject=Inquiry%20from%20Website&body=Hello%20Refine%20Studio%2C%0A%0AI%20would%20like%20to%20inquire%20about%20your%20services.%0A%0AThank%20you%2C%0A"
                          className="hover:underline text-primary"
                        >
                          refinestudio40@gmail.com
                        </Link>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-4">
                    <Clock className="h-6 w-6 text-primary mt-1" />
                    <div>
                      <h3 className="font-medium text-lg">Hours</h3>
                      <p className="text-muted-foreground">Monday - Friday: 9am - 7pm</p>
                      <p className="text-muted-foreground">Saturday: 10am - 6pm</p>
                      <p className="text-muted-foreground">Sunday: Closed/By Appointment</p>
                    </div>
                  </div>
                </div>

                <div className="flex justify-center gap-4 mt-10">
                  <Button variant="outline" size="lg" asChild>
                    <Link
                      href="https://www.instagram.com/_refine_studio?igsh=dDNsc2VoNjRtZXp5"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2"
                    >
                      <Instagram className="h-5 w-5" />
                      Instagram
                    </Link>
                  </Button>
                  <Button variant="outline" size="lg" asChild>
                    <Link
                      href="https://www.facebook.com/share/151A5Pnamy/?mibextid=wwXIfr"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2"
                    >
                      <Facebook className="h-5 w-5" />
                      Facebook
                    </Link>
                  </Button>
                  <Button variant="outline" size="lg" asChild>
                    <Link
                      href="https://www.yelp.com/biz/refine-studio-odessa"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
                        <path d="M18 14v5a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-5" />
                        <path d="M12 9V3" />
                        <path d="m9 6 3-3 3 3" />
                      </svg>
                      Yelp
                    </Link>
                  </Button>
                </div>
              </div>
            </div>
          </section>
        </main>

        {/* Footer */}
        <footer className="border-t py-6 md:py-0">
          <div className="container flex flex-col items-center justify-between gap-4 md:h-24 md:flex-row">
            <div className="flex items-center gap-2">
              {content.logo && (
                <Image
                  src={content.logo}
                  alt="Refine Studio logo"
                  width={24}
                  height={24}
                  className="h-6 w-6 rounded-full object-cover"
                />
              )}
              <p className="text-sm text-muted-foreground">
                © {new Date().getFullYear()} Refine Studio. All rights reserved.
              </p>
            </div>
            <nav className="flex flex-wrap items-center justify-center gap-4 sm:gap-6">
              <Link href="#location" className="text-sm text-muted-foreground hover:underline underline-offset-4">
                Directions
              </Link>
              <Link href="#" className="text-sm text-muted-foreground hover:underline underline-offset-4">
                Privacy Policy
              </Link>
              <Link href="#" className="text-sm text-muted-foreground hover:underline underline-offset-4">
                Terms of Service
              </Link>
              <Button variant="outline" size="sm" asChild>
                <Link href="/admin" prefetch={false}>
                  Staff Login
                </Link>
              </Button>
            </nav>
          </div>
        </footer>
      </div>
    </BookingProvider>
  )
}