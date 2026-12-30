"use client"

import { useEffect, useState } from "react"
import { ExternalLink, Loader2, Pencil, Plus, Trash2, User } from "lucide-react"
import { deleteStylist, saveStylist } from "@/app/admin/actions"
import { ConfirmDelete } from "@/components/admin/confirm-delete"
import { PhotoError, useAdminAction } from "@/components/admin/use-admin-action"
import { SitePhoto } from "@/components/site-photo"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { checkImageFile, prepareImage } from "@/lib/prepare-image"
import { bookingLabel, stylistSchema } from "@/lib/stylists"
import type { PublicStylist } from "@/lib/site-data"
import { ACCEPTED_IMAGE_TYPES } from "@/lib/upload-rules"

type StylistRow = PublicStylist & { serviceCount: number }

export function StylistManager({ stylists }: { stylists: StylistRow[] }) {
  const [editing, setEditing] = useState<StylistRow | "new" | null>(null)
  const [deleting, setDeleting] = useState<StylistRow | null>(null)
  const { pending, run } = useAdminAction()

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Stylists</h1>
          <p className="mt-1 text-muted-foreground">The people clients can book on the website.</p>
        </div>
        <Button onClick={() => setEditing("new")}>
          <Plus />
          Add stylist
        </Button>
      </div>

      {stylists.length === 0 ? (
        <p className="mt-6 rounded-lg border border-dashed bg-card p-10 text-center text-muted-foreground">
          No stylists yet. Add the first one to let clients book.
        </p>
      ) : (
        <ul className="mt-6 divide-y rounded-lg border bg-card">
          {stylists.map((stylist) => (
            <li key={stylist.id} className="flex flex-wrap items-center gap-4 p-4">
              <Avatar src={stylist.photo} name={stylist.name} />
              <div className="min-w-0 flex-1 basis-48">
                <h2 className="break-words font-medium">{stylist.name}</h2>
                {stylist.role && <p className="break-words text-sm text-muted-foreground">{stylist.role}</p>}
                {stylist.booking_url ? (
                  <a
                    href={stylist.booking_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-flex items-center gap-1 text-sm underline-offset-4 hover:underline"
                  >
                    {bookingLabel(stylist.booking_platform)}
                    <ExternalLink aria-hidden="true" className="h-3 w-3" />
                  </a>
                ) : (
                  <p className="mt-1 text-sm text-muted-foreground">
                    {stylist.phone ? "Books by phone, no booking link" : "No booking link or phone number"}
                  </p>
                )}
              </div>
              <div className="flex gap-2">
                <Button variant="outline" aria-label={`Edit ${stylist.name}`} onClick={() => setEditing(stylist)}>
                  <Pencil />
                  Edit
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  aria-label={`Delete ${stylist.name}`}
                  title="Delete stylist"
                  onClick={() => setDeleting(stylist)}
                >
                  <Trash2 className="text-destructive" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          {editing && <StylistForm stylist={editing === "new" ? null : editing} onDone={() => setEditing(null)} />}
        </DialogContent>
      </Dialog>

      <ConfirmDelete
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Delete ${deleting?.name ?? "stylist"}?`}
        description={
          deleting?.serviceCount
            ? `They will be removed from booking, and ${
                deleting.serviceCount === 1 ? "their service card" : `their ${deleting.serviceCount} service cards`
              } will be hidden from the website. This cannot be undone.`
            : "They will be removed from booking on the website. This cannot be undone."
        }
        confirmLabel="Delete stylist"
        pending={pending}
        onConfirm={async () => {
          if (!deleting) return
          await run(() => deleteStylist(deleting.id), `${deleting.name} was deleted.`)
          setDeleting(null)
        }}
      />
    </>
  )
}

function Avatar({ src, name }: { src: string | null; name: string }) {
  return (
    <div className="relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-full bg-muted">
      {src ? (
        <SitePhoto src={src} alt={name} />
      ) : (
        <div className="flex h-full items-center justify-center">
          <User aria-hidden="true" className="h-7 w-7 text-muted-foreground" />
        </div>
      )}
    </div>
  )
}

function StylistForm({ stylist, onDone }: { stylist: StylistRow | null; onDone: () => void }) {
  const { pending, run } = useAdminAction()
  const [values, setValues] = useState({
    name: stylist?.name ?? "",
    role: stylist?.role ?? "",
    bio: stylist?.bio ?? "",
    phone: stylist?.phone ?? "",
    booking_url: stylist?.booking_url ?? "",
    booking_platform: stylist?.booking_platform ?? "",
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [photo, setPhoto] = useState<{ file: File; preview: string } | null>(null)

  useEffect(() => () => void (photo && URL.revokeObjectURL(photo.preview)), [photo])

  const field = (name: keyof typeof values) => ({
    id: name,
    value: values[name],
    disabled: pending,
    "aria-invalid": Boolean(errors[name]),
    "aria-describedby": errors[name] ? `${name}-error` : undefined,
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setValues({ ...values, [name]: event.target.value })
      setErrors({ ...errors, [name]: "" })
    },
  })

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    const parsed = stylistSchema.safeParse(values)
    if (!parsed.success) {
      const found: Record<string, string> = {}
      for (const issue of parsed.error.issues) found[String(issue.path[0])] ??= issue.message
      setErrors(found)
      document.getElementById(Object.keys(found)[0])?.focus()
      return
    }

    const result = await run(async () => {
      const formData = new FormData()
      if (stylist) formData.set("id", stylist.id)
      for (const [name, value] of Object.entries(values)) formData.set(name, value)
      if (photo) {
        const file = await prepareImage(photo.file).catch((error: Error) => {
          throw new PhotoError(error.message)
        })
        formData.set("photo", file)
      }
      return saveStylist(formData)
    }, stylist ? "Changes saved." : `${values.name.trim()} was added.`)

    if (result.ok) onDone()
    else if (result.fieldErrors) setErrors(result.fieldErrors)
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <DialogHeader>
        <DialogTitle>{stylist ? `Edit ${stylist.name}` : "Add stylist"}</DialogTitle>
        <DialogDescription>Changes appear on the website as soon as you save.</DialogDescription>
      </DialogHeader>

      <div className="flex items-center gap-4">
        <Avatar src={photo?.preview ?? stylist?.photo ?? null} name={values.name || "New stylist"} />
        <div className="min-w-0 flex-1 space-y-2">
          <Label htmlFor="photo">Profile photo</Label>
          <Input
            id="photo"
            type="file"
            accept={ACCEPTED_IMAGE_TYPES.join(",")}
            disabled={pending}
            aria-invalid={Boolean(errors.photo)}
            aria-describedby={errors.photo ? "photo-error" : undefined}
            onChange={(event) => {
              const file = event.target.files?.[0]
              const problem = file ? checkImageFile(file) : null
              setErrors({ ...errors, photo: problem ?? "" })
              setPhoto(file && !problem ? { file, preview: URL.createObjectURL(file) } : null)
              if (problem) event.target.value = ""
            }}
          />
          <FieldError name="photo" message={errors.photo} />
        </div>
      </div>

      <Field name="name" label="Name" error={errors.name}>
        <Input {...field("name")} maxLength={80} required />
      </Field>
      <Field name="role" label="Role or title" optional error={errors.role}>
        <Input {...field("role")} maxLength={80} />
      </Field>
      <Field name="bio" label="Bio or specialty" optional error={errors.bio}>
        <Textarea {...field("bio")} maxLength={500} rows={3} />
      </Field>
      <Field name="booking_url" label="Booking link" optional error={errors.booking_url}>
        <Input {...field("booking_url")} type="url" inputMode="url" placeholder="https://" />
      </Field>
      <Field name="booking_platform" label="Booking platform" optional error={errors.booking_platform}>
        <Input {...field("booking_platform")} maxLength={40} />
        <p className="text-sm text-muted-foreground">
          The button will say “{bookingLabel(values.booking_platform.trim())}”.
        </p>
      </Field>
      <Field name="phone" label="Phone" optional error={errors.phone}>
        <Input {...field("phone")} type="tel" />
        <p className="text-sm text-muted-foreground">Shown on the website as Call and Text buttons.</p>
      </Field>

      <DialogFooter className="gap-2 sm:gap-0">
        <Button type="button" variant="outline" disabled={pending} onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          {pending && <Loader2 className="animate-spin" />}
          {pending ? "Saving" : stylist ? "Save changes" : "Add stylist"}
        </Button>
      </DialogFooter>
    </form>
  )
}

function Field({
  name,
  label,
  optional,
  error,
  children,
}: {
  name: string
  label: string
  optional?: boolean
  error?: string
  children: React.ReactNode
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={name}>
        {label}
        {optional && <span className="font-normal text-muted-foreground"> (optional)</span>}
      </Label>
      {children}
      <FieldError name={name} message={error} />
    </div>
  )
}

function FieldError({ name, message }: { name: string; message?: string }) {
  return message ? (
    <p id={`${name}-error`} role="alert" className="text-sm text-destructive">
      {message}
    </p>
  ) : null
}
