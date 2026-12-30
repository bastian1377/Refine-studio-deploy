"use client"

import Image from "next/image"
import { useState } from "react"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"

// The first photo is large and the second is wide. The rest fill the grid.
const tileSizes = ["md:col-span-2 md:row-span-2", "md:col-span-2"]

export function GallerySection({ photos }: { photos: { key: string; src: string }[] }) {
  const [selectedImage, setSelectedImage] = useState<string | null>(null)

  if (photos.length === 0) {
    return <p className="mt-8 text-center text-muted-foreground">New photos are coming soon.</p>
  }

  return (
    <>
      <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 auto-rows-[250px]">
        {photos.map((photo, index) => (
          <button
            type="button"
            key={photo.key}
            aria-label={`Enlarge gallery photo ${index + 1}`}
            className={`relative overflow-hidden rounded-lg cursor-pointer group ${tileSizes[index] ?? ""}`}
            onClick={() => setSelectedImage(photo.src)}
          >
            <Image
              src={photo.src}
              alt={`Refine Studio gallery photo ${index + 1}`}
              fill
              className="object-cover transition-transform duration-300 hover:scale-105"
            />
          </button>
        ))}
      </div>

      <Dialog open={!!selectedImage} onOpenChange={() => setSelectedImage(null)}>
        <DialogContent className="max-w-4xl p-0 overflow-hidden">
          <DialogTitle className="sr-only">Gallery photo</DialogTitle>
          {selectedImage && (
            <div className="relative aspect-[4/3] w-full">
              <Image src={selectedImage} alt="Gallery photo, enlarged" fill className="object-contain" />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
