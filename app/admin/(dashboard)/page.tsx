import { PhotoManager, type PhotoGroup, type PhotoSpot } from "@/components/admin/photo-manager"
import { requireAdminPage } from "@/lib/admin-auth"
import { fixedSlots, gallerySlotsWith, resolveSlot, stylistSlot, type SlotDefinition } from "@/lib/image-slots"
import { serviceCategories } from "@/lib/services"
import { fetchContent } from "@/lib/site-data"

export default async function PhotosPage() {
  const { stylists, rows: slotRows, serviceText } = await fetchContent(await requireAdminPage())
  const rows = new Map(slotRows.map((row) => [row.key, row]))
  const stylistNames = new Map(stylists.map((stylist) => [stylist.id, stylist.name]))
  const services = new Map(
    serviceCategories.flatMap((category) => category.services.map((service) => [`service:${service.id}`, service])),
  )

  const toSpot = (slot: SlotDefinition): PhotoSpot => {
    const row = rows.get(slot.key)
    const service = services.get(slot.key)
    const text = service && { ...service, ...serviceText[service.id] }
    return {
      key: slot.key,
      label: text?.title ?? slot.label,
      detail: service ? stylistNames.get(service.stylistId) ?? "Hidden: stylist deleted" : slot.detail,
      src: resolveSlot(slot, rows),
      imageId: row?.image?.id ?? null,
      service: text && {
        id: text.id,
        title: text.title,
        description: text.description,
        price: text.price,
        duration: text.duration,
      },
      canRestore: Boolean(row && slot.defaultSrc),
    }
  }

  const groups: PhotoGroup[] = [
    {
      id: "page",
      label: "Main page",
      sections: [{ spots: fixedSlots.filter((slot) => ["logo", "hero", "about"].includes(slot.section)).map(toSpot) }],
    },
    {
      id: "services",
      label: "Services",
      sections: serviceCategories.map((category) => ({
        title: category.label,
        spots: fixedSlots.filter((slot) => slot.section === "services" && slot.detail === category.label).map(toSpot),
      })),
    },
    { id: "gallery", label: "Gallery", canAdd: true, sections: [{ spots: gallerySlotsWith(slotRows).map(toSpot) }] },
    {
      id: "stylists",
      label: "Stylists",
      sections: [{ spots: stylists.map((stylist, index) => toSpot(stylistSlot(stylist, index))) }],
    },
  ]

  const uploaded = new Map(slotRows.flatMap((row) => (row.image ? [[row.image.id, row.image]] : [])))

  return <PhotoManager groups={groups} uploaded={[...uploaded.values()]} />
}
