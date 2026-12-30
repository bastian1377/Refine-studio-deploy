import { z } from "zod"

export type Stylist = {
  id: string
  name: string
  role: string | null
  bio: string | null
  phone: string | null
  booking_url: string | null
  booking_platform: string | null
}

const booksy = (path: string) => `https://booksy.com/en-us/${path}`

/** Shown only when no database is connected. Kept in step with supabase/setup.sql. */
export const defaultStylists: Stylist[] = [
  {
    id: "stylist1",
    name: "Yanet Mendoza",
    role: "Senior Stylist",
    bio: "Haircuts, beard trims, kids haircuts",
    phone: "(432) 385-9381",
    booking_url: booksy("92903_yanet-kutz_barber-shop_36585_odessa#ba_s=sh_1"),
    booking_platform: "Booksy",
  },
  {
    id: "stylist2",
    name: "Jose Luis Sanchez",
    role: "Barber",
    bio: "Male haircuts, beard trims, kids haircuts",
    phone: "(432) 813-6873",
    booking_url: booksy("1132148_joseluis-sanchez_barber-shop_36585_odessa#ba_s=sh_1"),
    booking_platform: "Booksy",
  },
  {
    id: "stylist3",
    name: "Lily Gallegos",
    role: "Nail Technician",
    bio: "Manicures, pedicures, nail art",
    phone: null,
    booking_url: booksy("1408726_refine-studio_nail-salon_36585_odessa"),
    booking_platform: "Booksy",
  },
  {
    id: "stylist4",
    name: "Pam Chavez",
    role: "Barber",
    bio: "Male haircuts, beard trims",
    phone: "(432) 853-6030",
    booking_url: booksy("1290693_pam_barber-shop_36585_odessa#ba_s=sr_1"),
    booking_platform: "Booksy",
  },
  {
    id: "stylist5",
    name: "Dahayra Arellano",
    role: "Lash Artist, Cosmetologist",
    bio: "Lash extensions, cosmetology",
    phone: null,
    booking_url: "https://glambydee1993.glossgenius.com/services",
    booking_platform: "GlossGenius",
  },
  {
    id: "stylist6",
    name: "Destanie Bejarano",
    role: "Hair Stylist",
    bio: "Haircuts",
    phone: "(432) 225-2899",
    booking_url: null,
    booking_platform: null,
  },
]

/** Photos that ship with the site, used until the owner uploads one. */
export const defaultStylistPhotos: Record<string, string> = {
  stylist1: "/yanetred.jpg",
  stylist2: "/joseLuis.jpeg",
  stylist3: "/Lily.jpeg",
  stylist4:
    "https://d2zdpiztbgorvt.cloudfront.net/region1/us/1290693/biz_photo/e15a870df7ff4b4da49b6d5eac3888-pam-biz-photo-910db9f2679f40e3b1707a30ba21ba-booksy.jpeg?size=640x427",
  stylist5: "/glam.jpeg",
  stylist6: "/destini.jpeg",
}

export function isHttpsUrl(value: string) {
  if (/\s/.test(value) || !value.startsWith("https://")) return false
  try {
    const url = new URL(value)
    return url.protocol === "https:" && url.hostname.includes(".") && !url.username && !url.password
  } catch {
    return false
  }
}

export function bookingLabel(platform: string | null) {
  return platform ? `Book on ${platform}` : "Book Now"
}

const optionalText = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} can be at most ${max} characters.`)
    .transform((value) => value || null)

export const stylistSchema = z.object({
  name: z.string().trim().min(1, "Enter a name.").max(80, "Name can be at most 80 characters."),
  role: optionalText(80, "Role"),
  bio: optionalText(500, "Bio"),
  phone: z
    .string()
    .trim()
    .refine(
      (value) =>
        value === "" || (/^[0-9+() .-]{7,25}$/.test(value) && value.replace(/\D/g, "").length >= 7),
      "Enter a valid phone number, such as (432) 555-0100, or leave it blank.",
    )
    .transform((value) => value || null),
  booking_url: z
    .string()
    .trim()
    // Phone keyboards may capitalize the first letter
    .transform((value) => value.replace(/^https:\/\//i, "https://"))
    .pipe(
      z
        .string()
        .max(2000, "Booking link is too long.")
        .refine(
          (value) => value === "" || isHttpsUrl(value),
          "Enter a full link that starts with https://, or leave it blank.",
        ),
    )
    .transform((value) => value || null),
  booking_platform: optionalText(40, "Booking platform"),
})
