import "server-only"

import { createClient, type SupabaseClient } from "@supabase/supabase-js"
import {
  ABOUT_SLOT,
  HERO_SLOT,
  LOGO_SLOT,
  fixedSlots,
  gallerySlotsWith,
  resolveSlot,
  serviceSlotKey,
  stylistSlot,
  type SlotRow,
} from "@/lib/image-slots"
import { serviceCategories, type ServiceText } from "@/lib/services"
import { defaultStylists, type Stylist } from "@/lib/stylists"
import { IMAGE_BUCKET, supabaseConfig } from "@/lib/supabase/config"

export type PublicStylist = Stylist & { photo: string | null }

export type SiteContent = {
  logo: string | null
  hero: string | null
  about: string | null
  gallery: { key: string; src: string }[]
  stylists: PublicStylist[]
  /** Photo for each service, by service id. */
  servicePhotos: Record<string, string | null>
  /** Service details the owner has changed, by service id. */
  serviceText: Record<string, Partial<ServiceText>>
}

export async function fetchContent(supabase: SupabaseClient) {
  const [stylists, slots, details] = await Promise.all([
    supabase
      .from("stylists")
      .select("id, name, role, bio, phone, booking_url, booking_platform")
      .order("sort_order")
      .order("created_at"),
    supabase.from("image_slots").select("key, section, position, image:images(id, storage_path)"),
    supabase.from("service_details").select("service_id, title, description, price, duration"),
  ])
  if (stylists.error) throw new Error(`Could not load stylists: ${stylists.error.message}`)
  if (slots.error) throw new Error(`Could not load photos: ${slots.error.message}`)
  if (details.error) throw new Error(`Could not load service details: ${details.error.message}`)

  const bucket = supabase.storage.from(IMAGE_BUCKET)
  const rows = slots.data.map((row): SlotRow => {
    const image = row.image as unknown as { id: string; storage_path: string } | null
    return {
      key: row.key,
      section: row.section,
      position: row.position,
      image: image && { id: image.id, url: bucket.getPublicUrl(image.storage_path).data.publicUrl },
    }
  })
  const serviceText: Record<string, Partial<ServiceText>> = Object.fromEntries(
    details.data.map(({ service_id, ...text }) => [
      service_id,
      Object.fromEntries(Object.entries(text).filter(([, value]) => value !== null)),
    ]),
  )
  return { stylists: stylists.data as Stylist[], rows, serviceText }
}

function buildSiteContent(
  stylists: Stylist[],
  slotRows: SlotRow[],
  serviceText: Record<string, Partial<ServiceText>>,
): SiteContent {
  const rows = new Map(slotRows.map((row) => [row.key, row]))
  const photos = new Map(fixedSlots.map((slot) => [slot.key, resolveSlot(slot, rows)]))

  return {
    logo: photos.get(LOGO_SLOT) ?? null,
    hero: photos.get(HERO_SLOT) ?? null,
    about: photos.get(ABOUT_SLOT) ?? null,
    gallery: gallerySlotsWith(slotRows).flatMap((slot) => {
      const src = resolveSlot(slot, rows)
      return src ? [{ key: slot.key, src }] : []
    }),
    stylists: stylists.map((stylist, index) => ({
      ...stylist,
      photo: resolveSlot(stylistSlot(stylist, index), rows),
    })),
    servicePhotos: Object.fromEntries(
      serviceCategories.flatMap((category) =>
        category.services.map((service) => [service.id, photos.get(serviceSlotKey(service.id)) ?? null]),
      ),
    ),
    serviceText,
  }
}

export async function getSiteContent(): Promise<SiteContent> {
  if (!supabaseConfig) return buildSiteContent(defaultStylists, [], {})

  const supabase = createClient(supabaseConfig.url, supabaseConfig.anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(8000) }),
    },
  })

  try {
    const { stylists, rows, serviceText } = await fetchContent(supabase)
    return buildSiteContent(stylists, rows, serviceText)
  } catch (error) {
    // While building, fall back to the built-in content so a paused database cannot block a deploy.
    // On the live site, fail instead: Next.js then keeps serving the last good version of the page.
    if (process.env.NEXT_PHASE !== "phase-production-build") throw error
    console.error("Using built-in content because the database could not be read.", error)
    return buildSiteContent(defaultStylists, [], {})
  }
}
