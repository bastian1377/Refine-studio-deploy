"use client"

import { useEffect, useState } from "react"
import { Loader2 } from "lucide-react"
import { saveService } from "@/app/admin/actions"
import { Field, FieldError } from "@/components/admin/form-field"
import { PhotoError, useAdminAction } from "@/components/admin/use-admin-action"
import { SitePhoto } from "@/components/site-photo"
import { Button } from "@/components/ui/button"
import { DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { checkImageFile, prepareImage } from "@/lib/prepare-image"
import { serviceTextSchema, type ServiceText } from "@/lib/services"
import { ACCEPTED_IMAGE_TYPES } from "@/lib/upload-rules"

export type EditableService = ServiceText & { id: string }

export function ServiceForm({
  service,
  stylist,
  src,
  onDone,
}: {
  service: EditableService
  stylist?: string
  src: string | null
  onDone: () => void
}) {
  const { pending, run } = useAdminAction()
  const [values, setValues] = useState({
    title: service.title,
    description: service.description,
    price: service.price,
    duration: service.duration,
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
    const parsed = serviceTextSchema.safeParse(values)
    if (!parsed.success) {
      const found: Record<string, string> = {}
      for (const issue of parsed.error.issues) found[String(issue.path[0])] ??= issue.message
      setErrors(found)
      document.getElementById(Object.keys(found)[0])?.focus()
      return
    }

    const result = await run(async () => {
      const formData = new FormData()
      formData.set("id", service.id)
      for (const [name, value] of Object.entries(parsed.data)) formData.set(name, value)
      if (photo) {
        const file = await prepareImage(photo.file).catch((error: Error) => {
          throw new PhotoError(error.message)
        })
        formData.set("photo", file)
      }
      return saveService(formData)
    }, "Service updated on the website.")

    if (result.ok) onDone()
    else if (result.fieldErrors) setErrors(result.fieldErrors)
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <DialogHeader>
        <DialogTitle>Edit service</DialogTitle>
        <DialogDescription>
          {stylist ? `${stylist}. ` : ""}Changes appear on the website as soon as you save.
        </DialogDescription>
      </DialogHeader>

      <Field name="title" label="Service title" error={errors.title}>
        <Input {...field("title")} maxLength={80} required />
      </Field>
      <Field name="description" label="Service description" optional error={errors.description}>
        <Textarea {...field("description")} maxLength={500} rows={5} placeholder="What is included in this service" />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field name="price" label="Price" optional error={errors.price}>
          <Input {...field("price")} maxLength={40} placeholder="From $40" />
        </Field>
        <Field name="duration" label="Time" optional error={errors.duration}>
          <Input {...field("duration")} maxLength={40} placeholder="45 mins" />
        </Field>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative h-16 w-20 flex-shrink-0 overflow-hidden rounded-md bg-muted">
          <SitePhoto src={photo?.preview ?? src} alt="" />
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <Label htmlFor="photo">
            {src ? "Replace photo" : "Add photo"}
            <span className="font-normal text-muted-foreground"> (optional)</span>
          </Label>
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

      <DialogFooter className="gap-2 sm:gap-0">
        <Button type="button" variant="outline" disabled={pending} onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          {pending && <Loader2 className="animate-spin" />}
          {pending ? "Saving" : "Save changes"}
        </Button>
      </DialogFooter>
    </form>
  )
}
