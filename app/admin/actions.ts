"use server"

import { randomUUID } from "node:crypto"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import type { SupabaseClient } from "@supabase/supabase-js"
import type { ZodError } from "zod"
import { getAdminSession } from "@/lib/admin-auth"
import { fixedSlots, serviceSlotKey, stylistSlotKey, type SlotSection } from "@/lib/image-slots"
import { serviceCategories, serviceTextSchema } from "@/lib/services"
import { sniffImage } from "@/lib/sniff-image"
import { stylistSchema } from "@/lib/stylists"
import { IMAGE_BUCKET, supabaseConfig } from "@/lib/supabase/config"
import { createSessionClient } from "@/lib/supabase/server"
import { MAX_UPLOAD_BYTES } from "@/lib/upload-rules"

export type ActionResult =
  | { ok: true; warning?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> }

/** An error whose message is written for the owner to read. */
class UserError extends Error {}

/** Every change goes through here: it confirms the admin, then turns failures into readable messages. */
async function asAdmin(
  work: (supabase: SupabaseClient) => Promise<ActionResult | void>,
): Promise<ActionResult> {
  try {
    const { status, supabase } = await getAdminSession()
    if (status === "signed-out" || !supabase) {
      return { ok: false, error: "Your login has expired. Log in again to continue." }
    }
    if (status !== "admin") return { ok: false, error: "This account is not allowed to make changes." }

    const result = await work(supabase)
    revalidatePath("/")
    revalidatePath("/admin", "layout")
    return result ?? { ok: true }
  } catch (error) {
    if (error instanceof UserError) return { ok: false, error: error.message }
    console.error("Admin action failed", error)
    return { ok: false, error: "Something went wrong and the change was not saved. Try again in a moment." }
  }
}

function check(error: { message: string } | null) {
  if (error) throw new Error(error.message)
}

// ---------------------------------------------------------------- Login

export async function signIn(_previous: string | null, formData: FormData): Promise<string | null> {
  if (!supabaseConfig) return "The dashboard is not connected to its database yet."
  const email = String(formData.get("email") ?? "").trim()
  const password = String(formData.get("password") ?? "")
  if (!email || !password) return "Enter your email and password."

  const supabase = await createSessionClient()
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) {
    if (error.code === "invalid_credentials") return "That email or password is not right."
    if (error.status === 429) return "Too many attempts. Wait a few minutes and try again."
    console.error("Sign in failed", error)
    return "Could not log in right now. Try again in a moment."
  }

  const { data: isAdmin, error: adminError } = await supabase.rpc("is_admin")
  if (adminError || !isAdmin) {
    await supabase.auth.signOut({ scope: "local" })
    if (adminError) console.error("Admin check failed", adminError)
    return adminError
      ? "Could not log in right now. Try again in a moment."
      : "This account does not have access to the dashboard."
  }
  redirect("/admin")
}

export async function signOut() {
  const supabase = await createSessionClient()
  await supabase.auth.signOut({ scope: "local" })
  redirect("/admin/login")
}

// ---------------------------------------------------------------- Photos

type SlotTarget = { key: string; section: SlotSection; position: number; stylist_id: string | null }

/** Looks a spot up by key, so a request cannot invent new ones. */
async function findSlot(supabase: SupabaseClient, key: string): Promise<SlotTarget> {
  const fixed = fixedSlots.find((slot) => slot.key === key)
  if (fixed) return { key, section: fixed.section, position: fixed.position, stylist_id: null }

  if (key.startsWith("stylist:")) {
    const id = key.slice("stylist:".length)
    const { data, error } = await supabase.from("stylists").select("id, sort_order").eq("id", id).maybeSingle()
    check(error)
    if (data) return { key, section: "stylists", position: data.sort_order, stylist_id: data.id }
  } else if (key.startsWith("gallery:")) {
    const { data, error } = await supabase
      .from("image_slots")
      .select("position")
      .eq("key", key)
      .eq("section", "gallery")
      .maybeSingle()
    check(error)
    if (data) return { key, section: "gallery", position: data.position, stylist_id: null }
  }
  throw new UserError("That photo spot no longer exists. Refresh the page and try again.")
}

async function newGallerySlot(supabase: SupabaseClient): Promise<SlotTarget> {
  const { data, error } = await supabase
    .from("image_slots")
    .select("position")
    .eq("section", "gallery")
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle()
  check(error)
  const lastFixed = Math.max(...fixedSlots.filter((slot) => slot.section === "gallery").map((slot) => slot.position))
  const position = Math.max(lastFixed, data?.position ?? 0) + 1
  return { key: `gallery:${randomUUID()}`, section: "gallery", position, stylist_id: null }
}

async function currentImageId(supabase: SupabaseClient, key: string): Promise<string | null> {
  const { data, error } = await supabase.from("image_slots").select("image_id").eq("key", key).maybeSingle()
  check(error)
  return data?.image_id ?? null
}

async function storeImage(supabase: SupabaseClient, file: FormDataEntryValue | null) {
  if (!(file instanceof File) || file.size === 0) throw new UserError("Choose a photo first.")
  if (file.size > MAX_UPLOAD_BYTES) throw new UserError("That photo is too large to upload. Try a smaller one.")

  const bytes = new Uint8Array(await file.arrayBuffer())
  const type = sniffImage(bytes)
  if (!type) throw new UserError("Choose a JPG, PNG or WebP photo.")

  const path = `${randomUUID()}.${type.extension}`
  const { error } = await supabase.storage
    .from(IMAGE_BUCKET)
    .upload(path, bytes, { contentType: type.mimeType, cacheControl: "31536000" })
  check(error)

  const { data, error: rowError } = await supabase
    .from("images")
    .insert({ storage_path: path, mime_type: type.mimeType, size_bytes: bytes.byteLength })
    .select("id")
    .single()
  if (rowError) {
    await supabase.storage.from(IMAGE_BUCKET).remove([path])
    throw new Error(rowError.message)
  }
  return data.id as string
}

async function assignImage(supabase: SupabaseClient, slot: SlotTarget, imageId: string | null) {
  const { error } = await supabase
    .from("image_slots")
    .upsert({ ...slot, image_id: imageId, updated_at: new Date().toISOString() })
  check(error)
}

/**
 * Deletes a photo from storage once no spot uses it. The owner's change is already saved by now,
 * so a failure here is reported as a warning.
 */
async function removeIfUnused(supabase: SupabaseClient, imageId: string | null): Promise<string | undefined> {
  if (!imageId) return
  const warning = "Your change was saved, but the old photo file could not be removed from storage."

  const { data: uses, error: usesError } = await supabase.from("image_slots").select("key").eq("image_id", imageId).limit(1)
  if (usesError) return warning
  if (uses.length > 0) return

  const { data: image, error: imageError } = await supabase
    .from("images")
    .select("storage_path")
    .eq("id", imageId)
    .maybeSingle()
  if (imageError) return warning
  if (!image) return

  // File first: if this fails, the record stays and still points at the leftover file.
  const { error: fileError } = await supabase.storage.from(IMAGE_BUCKET).remove([image.storage_path])
  const { error: rowError } = fileError ? { error: null } : await supabase.from("images").delete().eq("id", imageId)
  if (fileError || rowError) {
    console.error("Photo cleanup failed", imageId, fileError ?? rowError)
    return warning
  }
}

async function uploadToSlot(supabase: SupabaseClient, slot: SlotTarget, file: FormDataEntryValue | null) {
  const previous = await currentImageId(supabase, slot.key)
  const imageId = await storeImage(supabase, file)
  try {
    await assignImage(supabase, slot, imageId)
  } catch (error) {
    await removeIfUnused(supabase, imageId)
    throw error
  }
  return removeIfUnused(supabase, previous)
}

/** Uploads a photo to a spot. Without a spot, it is added to the end of the gallery. */
export async function uploadPhoto(formData: FormData): Promise<ActionResult> {
  return asAdmin(async (supabase) => {
    const key = formData.get("slot")
    const slot = key ? await findSlot(supabase, String(key)) : await newGallerySlot(supabase)
    return { ok: true, warning: await uploadToSlot(supabase, slot, formData.get("file")) }
  })
}

/** Puts a photo that is already uploaded into a spot. */
export async function assignExistingPhoto(slotKey: string | null, imageId: string): Promise<ActionResult> {
  return asAdmin(async (supabase) => {
    const { data: image, error } = await supabase.from("images").select("id").eq("id", imageId).maybeSingle()
    check(error)
    if (!image) throw new UserError("That photo no longer exists. Refresh the page and choose another.")

    const slot = slotKey ? await findSlot(supabase, slotKey) : await newGallerySlot(supabase)
    const previous = await currentImageId(supabase, slot.key)
    await assignImage(supabase, slot, imageId)
    return { ok: true, warning: previous === imageId ? undefined : await removeIfUnused(supabase, previous) }
  })
}

export async function deletePhoto(slotKey: string): Promise<ActionResult> {
  return asAdmin(async (supabase) => {
    const slot = await findSlot(supabase, slotKey)
    const previous = await currentImageId(supabase, slotKey)
    const isAddedGalleryPhoto = slot.section === "gallery" && !fixedSlots.some((fixed) => fixed.key === slotKey)
    if (isAddedGalleryPhoto) {
      const { error } = await supabase.from("image_slots").delete().eq("key", slotKey)
      check(error)
    } else {
      // Remembered as empty, so the built-in photo does not come back.
      await assignImage(supabase, slot, null)
    }
    return { ok: true, warning: await removeIfUnused(supabase, previous) }
  })
}

/** Goes back to the photo that ships with the site. */
export async function restoreOriginalPhoto(slotKey: string): Promise<ActionResult> {
  return asAdmin(async (supabase) => {
    const previous = await currentImageId(supabase, slotKey)
    const { error } = await supabase.from("image_slots").delete().eq("key", slotKey)
    check(error)
    return { ok: true, warning: await removeIfUnused(supabase, previous) }
  })
}

// ---------------------------------------------------------------- Forms

function invalidFields(error: ZodError): ActionResult {
  const fieldErrors: Record<string, string> = {}
  for (const issue of error.issues) fieldErrors[String(issue.path[0])] ??= issue.message
  return { ok: false, error: "Check the highlighted fields.", fieldErrors }
}

/**
 * Saves the optional photo of a form whose details are already saved. A failure is a warning,
 * because reporting an error would invite saving (or adding a stylist) twice.
 */
async function saveFormPhoto(
  supabase: SupabaseClient,
  slotKey: string,
  photo: FormDataEntryValue | null,
): Promise<ActionResult> {
  if (!(photo instanceof File) || photo.size === 0) return { ok: true }
  try {
    return { ok: true, warning: await uploadToSlot(supabase, await findSlot(supabase, slotKey), photo) }
  } catch (error) {
    console.error("Form photo failed", error)
    const reason = error instanceof UserError ? ` ${error.message}` : ""
    return { ok: true, warning: `The details were saved, but the photo was not.${reason} Edit it again to retry.` }
  }
}

// ---------------------------------------------------------------- Services

export async function saveService(formData: FormData): Promise<ActionResult> {
  return asAdmin(async (supabase) => {
    const id = String(formData.get("id") ?? "")
    if (!serviceCategories.some((category) => category.services.some((service) => service.id === id))) {
      throw new UserError("That service no longer exists. Refresh the page.")
    }
    const parsed = serviceTextSchema.safeParse({
      title: String(formData.get("title") ?? ""),
      description: String(formData.get("description") ?? ""),
      price: String(formData.get("price") ?? ""),
      duration: String(formData.get("duration") ?? ""),
    })
    if (!parsed.success) return invalidFields(parsed.error)

    const { error } = await supabase
      .from("service_details")
      .upsert({ service_id: id, ...parsed.data, updated_at: new Date().toISOString() })
    check(error)
    return saveFormPhoto(supabase, serviceSlotKey(id), formData.get("photo"))
  })
}

// ---------------------------------------------------------------- Stylists

export async function saveStylist(formData: FormData): Promise<ActionResult> {
  return asAdmin(async (supabase) => {
    const field = (name: string) => String(formData.get(name) ?? "")
    const parsed = stylistSchema.safeParse({
      name: field("name"),
      role: field("role"),
      bio: field("bio"),
      phone: field("phone"),
      booking_url: field("booking_url"),
      booking_platform: field("booking_platform"),
    })
    if (!parsed.success) return invalidFields(parsed.error)

    let id = field("id")
    if (id) {
      const { data, error } = await supabase
        .from("stylists")
        .update({ ...parsed.data, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select("id")
      check(error)
      if (!data?.length) throw new UserError("That stylist no longer exists. Refresh the page.")
    } else {
      const { data: last, error: lastError } = await supabase
        .from("stylists")
        .select("sort_order")
        .order("sort_order", { ascending: false })
        .limit(1)
        .maybeSingle()
      check(lastError)
      const { data, error } = await supabase
        .from("stylists")
        .insert({ ...parsed.data, sort_order: (last?.sort_order ?? 0) + 1 })
        .select("id")
        .single()
      check(error)
      id = data!.id
    }

    return saveFormPhoto(supabase, stylistSlotKey(id), formData.get("photo"))
  })
}

export async function deleteStylist(id: string): Promise<ActionResult> {
  return asAdmin(async (supabase) => {
    const photo = await currentImageId(supabase, stylistSlotKey(id))
    const { data, error } = await supabase.from("stylists").delete().eq("id", id).select("id")
    check(error)
    if (!data?.length) throw new UserError("That stylist was already deleted. Refresh the page.")
    return { ok: true, warning: await removeIfUnused(supabase, photo) }
  })
}
