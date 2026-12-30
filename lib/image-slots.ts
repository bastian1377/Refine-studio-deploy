import { serviceCategories } from "@/lib/services"
import { defaultStylistPhotos, type Stylist } from "@/lib/stylists"

export type SlotSection = "logo" | "hero" | "about" | "services" | "gallery" | "stylists"

export type SlotDefinition = {
  key: string
  section: SlotSection
  position: number
  label: string
  detail?: string
  /** Photo that ships with the site. Null when the site never had one. */
  defaultSrc: string | null
  stylistId?: string
}

/** A photo spot the owner has changed, as stored in the database. */
export type SlotRow = {
  key: string
  section: SlotSection
  position: number
  image: { id: string; url: string } | null
}

export const LOGO_SLOT = "logo"
export const HERO_SLOT = "hero"
export const ABOUT_SLOT = "about"
export const serviceSlotKey = (serviceId: string) => `service:${serviceId}`
export const stylistSlotKey = (stylistId: string) => `stylist:${stylistId}`

const pageSlots: SlotDefinition[] = [
  { key: LOGO_SLOT, section: "logo", position: 0, label: "Logo", detail: "Top bar and footer", defaultSrc: "/refinelogo.jpeg" },
  { key: HERO_SLOT, section: "hero", position: 0, label: "Hero background", detail: "Large picture at the top of the page", defaultSrc: "/refinelogo.jpeg" },
  { key: ABOUT_SLOT, section: "about", position: 0, label: "About photo", detail: "Beside the About Refine Studio text", defaultSrc: "/outside.jpeg" },
]

const gallerySlots: SlotDefinition[] = [null, "/inside.jpeg", "/chair.jpeg", null].map((defaultSrc, index) => ({
  key: `gallery:${index + 1}`,
  section: "gallery",
  position: index + 1,
  label: `Gallery photo ${index + 1}`,
  defaultSrc,
}))

const serviceSlots: SlotDefinition[] = serviceCategories.flatMap((category) =>
  category.services.map((service, index) => ({
    key: serviceSlotKey(service.id),
    section: "services" as const,
    position: index,
    label: service.title,
    detail: category.label,
    defaultSrc: service.defaultImage,
  })),
)

/** Spots that always exist. Stylist spots and extra gallery photos are added from the database. */
export const fixedSlots = [...pageSlots, ...serviceSlots, ...gallerySlots]

export function stylistSlot(stylist: Pick<Stylist, "id" | "name">, position: number): SlotDefinition {
  return {
    key: stylistSlotKey(stylist.id),
    section: "stylists",
    position,
    label: stylist.name,
    defaultSrc: defaultStylistPhotos[stylist.id] ?? null,
    stylistId: stylist.id,
  }
}

export function gallerySlotsWith(rows: SlotRow[]): SlotDefinition[] {
  const fixedKeys = new Set(gallerySlots.map((slot) => slot.key))
  const added = rows
    .filter((row) => row.section === "gallery" && !fixedKeys.has(row.key))
    .sort((a, b) => a.position - b.position)
  return [
    ...gallerySlots,
    ...added.map((row, index) => ({
      key: row.key,
      section: "gallery" as const,
      position: row.position,
      label: `Gallery photo ${gallerySlots.length + index + 1}`,
      defaultSrc: null,
    })),
  ]
}

/** The picture a spot shows now: the owner's choice if they made one, otherwise the built-in photo. */
export function resolveSlot(slot: SlotDefinition, rows: Map<string, SlotRow>): string | null {
  const row = rows.get(slot.key)
  return row ? (row.image?.url ?? null) : slot.defaultSrc
}
