import { StylistManager } from "@/components/admin/stylist-manager"
import { requireAdminPage } from "@/lib/admin-auth"
import { resolveSlot, stylistSlot } from "@/lib/image-slots"
import { serviceCategories } from "@/lib/services"
import { fetchContent } from "@/lib/site-data"

export default async function StylistsPage() {
  const { stylists, rows: slotRows } = await fetchContent(await requireAdminPage())
  const rows = new Map(slotRows.map((row) => [row.key, row]))
  const services = serviceCategories.flatMap((category) => category.services)

  return (
    <StylistManager
      stylists={stylists.map((stylist, index) => ({
        ...stylist,
        photo: resolveSlot(stylistSlot(stylist, index), rows),
        serviceCount: services.filter((service) => service.stylistId === stylist.id).length,
      }))}
    />
  )
}
