"use client"

import { useRef, useState } from "react"
import Image from "next/image"
import { ImageOff, Images, Loader2, Pencil, Plus, RotateCcw, Trash2, Upload } from "lucide-react"
import {
  assignExistingPhoto,
  deletePhoto,
  restoreOriginalPhoto,
  uploadPhoto,
} from "@/app/admin/actions"
import { ConfirmDelete } from "@/components/admin/confirm-delete"
import { ServiceForm, type EditableService } from "@/components/admin/service-form"
import { PhotoError, useAdminAction } from "@/components/admin/use-admin-action"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { prepareImage } from "@/lib/prepare-image"
import { ACCEPTED_IMAGE_TYPES } from "@/lib/upload-rules"

export type PhotoSpot = {
  key: string
  label: string
  detail?: string
  src: string | null
  imageId: string | null
  canRestore: boolean
  /** Set on service photos, whose details can be edited too. */
  service?: EditableService
}

export type PhotoGroup = {
  id: string
  label: string
  canAdd?: boolean
  sections: { title?: string; spots: PhotoSpot[] }[]
}

type UploadedImage = { id: string; url: string }

async function upload(file: File, slotKey: string | null) {
  const photo = await prepareImage(file).catch((error: Error) => {
    throw new PhotoError(error.message)
  })
  const formData = new FormData()
  if (slotKey) formData.set("slot", slotKey)
  formData.set("file", photo)
  return uploadPhoto(formData)
}

export function PhotoManager({ groups, uploaded }: { groups: PhotoGroup[]; uploaded: UploadedImage[] }) {
  return (
    <>
      <h1 className="text-2xl font-bold tracking-tight">Photos</h1>
      <p className="mt-1 text-muted-foreground">
        Every photo spot on the website and what it shows now. Use JPG, PNG or WebP files up to 10 MB.
      </p>
      <Tabs defaultValue={groups[0].id} className="mt-6">
        <TabsList className="h-auto flex-wrap justify-start border bg-background">
          {groups.map((group) => (
            <TabsTrigger key={group.id} value={group.id} className="data-[state=active]:bg-muted">
              {group.label}
            </TabsTrigger>
          ))}
        </TabsList>
        {groups.map((group) => (
          <TabsContent key={group.id} value={group.id} className="mt-6 space-y-8">
            {group.sections.map((section, index) => (
              <section key={section.title ?? index}>
                {section.title && <h2 className="mb-3 text-lg font-semibold">{section.title}</h2>}
                <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {section.spots.map((spot) => (
                    <SpotCard key={spot.key} spot={spot} uploaded={uploaded} />
                  ))}
                  {group.canAdd && <AddPhotoCard uploaded={uploaded} />}
                </ul>
                {section.spots.length === 0 && !group.canAdd && (
                  <p className="text-muted-foreground">Add a stylist first, then their photo appears here.</p>
                )}
              </section>
            ))}
          </TabsContent>
        ))}
      </Tabs>
    </>
  )
}

function SpotCard({ spot, uploaded }: { spot: PhotoSpot; uploaded: UploadedImage[] }) {
  const { pending, run } = useAdminAction()
  const [confirming, setConfirming] = useState(false)
  const [choosing, setChoosing] = useState(false)
  const [editing, setEditing] = useState(false)
  const choices = uploaded.filter((image) => image.id !== spot.imageId)

  return (
    <li className="flex flex-col overflow-hidden rounded-lg border bg-card" aria-busy={pending}>
      <div className="relative aspect-[4/3] bg-muted">
        {spot.src ? (
          <Image src={spot.src} alt={`Current photo for ${spot.label}`} fill className="object-cover" />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-sm text-muted-foreground">
            <ImageOff aria-hidden="true" className="h-6 w-6" />
            No photo
          </div>
        )}
        {pending && <BusyOverlay />}
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex-1">
          <h3 className="break-words font-medium leading-snug">{spot.label}</h3>
          {spot.detail && <p className="mt-0.5 text-sm text-muted-foreground">{spot.detail}</p>}
          {spot.service && (spot.service.price || spot.service.duration) && (
            <p className="mt-2 break-words text-sm font-medium">
              {[spot.service.price, spot.service.duration].filter(Boolean).join(" · ")}
            </p>
          )}
          {spot.service?.description && (
            <p className="mt-2 line-clamp-3 whitespace-pre-line break-words text-sm">{spot.service.description}</p>
          )}
        </div>
        {spot.service && (
          <Button
            type="button"
            variant="outline"
            aria-label={`Edit details for ${spot.label}`}
            disabled={pending}
            onClick={() => setEditing(true)}
          >
            <Pencil />
            Edit details
          </Button>
        )}
        <div className="flex gap-2">
          <FileButton
            label={spot.src ? "Replace" : "Upload"}
            describe={`${spot.src ? "Replace" : "Upload"} photo for ${spot.label}`}
            disabled={pending}
            onFile={(file) => run(() => upload(file, spot.key), "Photo updated on the website.")}
          />
          {choices.length > 0 && (
            <IconButton
              label={`Choose an uploaded photo for ${spot.label}`}
              title="Choose an uploaded photo"
              disabled={pending}
              onClick={() => setChoosing(true)}
            >
              <Images />
            </IconButton>
          )}
          {spot.canRestore && (
            <IconButton
              label={`Go back to the original photo for ${spot.label}`}
              title="Go back to the original photo"
              disabled={pending}
              onClick={() => run(() => restoreOriginalPhoto(spot.key), "Original photo restored.")}
            >
              <RotateCcw />
            </IconButton>
          )}
          {spot.src && (
            <IconButton
              label={`Delete photo for ${spot.label}`}
              title="Delete photo"
              disabled={pending}
              onClick={() => setConfirming(true)}
            >
              <Trash2 className="text-destructive" />
            </IconButton>
          )}
        </div>
      </div>

      {spot.service && (
        <Dialog open={editing} onOpenChange={setEditing}>
          <DialogContent className="max-h-[90vh] overflow-y-auto">
            <ServiceForm service={spot.service} stylist={spot.detail} src={spot.src} onDone={() => setEditing(false)} />
          </DialogContent>
        </Dialog>
      )}
      <ConfirmDelete
        open={confirming}
        onOpenChange={setConfirming}
        title="Delete this photo?"
        description={`It will be removed from ${spot.label} on the website.${
          spot.imageId ? " The file is deleted for good unless another spot uses it." : ""
        }`}
        confirmLabel="Delete photo"
        pending={pending}
        onConfirm={async () => {
          await run(() => deletePhoto(spot.key), "Photo deleted.")
          setConfirming(false)
        }}
      />
      <ChoosePhotoDialog
        open={choosing}
        onOpenChange={setChoosing}
        images={choices}
        onChoose={(imageId) => {
          setChoosing(false)
          run(() => assignExistingPhoto(spot.key, imageId), "Photo updated on the website.")
        }}
      />
    </li>
  )
}

function AddPhotoCard({ uploaded }: { uploaded: UploadedImage[] }) {
  const { pending, run } = useAdminAction()
  const [choosing, setChoosing] = useState(false)

  return (
    <li
      className="relative flex min-h-64 flex-col items-center justify-center gap-3 rounded-lg border border-dashed bg-card p-4 text-center"
      aria-busy={pending}
    >
      <Plus aria-hidden="true" className="h-6 w-6 text-muted-foreground" />
      <p className="text-sm text-muted-foreground">Add another photo to the gallery</p>
      <div className="flex w-full max-w-52 gap-2">
        <FileButton
          label="Upload"
          describe="Upload a new gallery photo"
          disabled={pending}
          onFile={(file) => run(() => upload(file, null), "Photo added to the gallery.")}
        />
        {uploaded.length > 0 && (
          <IconButton
            label="Add an uploaded photo to the gallery"
            title="Choose an uploaded photo"
            disabled={pending}
            onClick={() => setChoosing(true)}
          >
            <Images />
          </IconButton>
        )}
      </div>
      {pending && <BusyOverlay />}
      <ChoosePhotoDialog
        open={choosing}
        onOpenChange={setChoosing}
        images={uploaded}
        onChoose={(imageId) => {
          setChoosing(false)
          run(() => assignExistingPhoto(null, imageId), "Photo added to the gallery.")
        }}
      />
    </li>
  )
}

function BusyOverlay() {
  return (
    <div role="status" className="absolute inset-0 flex items-center justify-center gap-2 bg-background/80 text-sm">
      <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
      Saving
    </div>
  )
}

function IconButton({
  label,
  children,
  ...props
}: { label: string } & React.ComponentProps<typeof Button>) {
  return (
    <Button type="button" variant="outline" size="icon" aria-label={label} {...props}>
      {children}
    </Button>
  )
}

function FileButton({
  label,
  describe,
  disabled,
  onFile,
}: {
  label: string
  describe: string
  disabled: boolean
  onFile: (file: File) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <>
      <input
        ref={input}
        type="file"
        accept={ACCEPTED_IMAGE_TYPES.join(",")}
        className="hidden"
        aria-label={describe}
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = "" // So the same file can be chosen again after an error
          if (file) onFile(file)
        }}
      />
      <Button
        type="button"
        variant="outline"
        className="flex-1"
        aria-label={describe}
        disabled={disabled}
        onClick={() => input.current?.click()}
      >
        <Upload />
        {label}
      </Button>
    </>
  )
}

function ChoosePhotoDialog({
  open,
  onOpenChange,
  images,
  onChoose,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  images: UploadedImage[]
  onChoose: (imageId: string) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Choose an uploaded photo</DialogTitle>
          <DialogDescription>It will also stay in the spots that already use it.</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {images.map((image, index) => (
            <button
              key={image.id}
              type="button"
              aria-label={`Use uploaded photo ${index + 1}`}
              onClick={() => onChoose(image.id)}
              className="relative aspect-square overflow-hidden rounded-md border hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Image src={image.url} alt="" fill className="object-cover" />
            </button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}
