import { ACCEPTED_IMAGE_TYPES, MAX_SOURCE_BYTES, MAX_UPLOAD_BYTES } from "@/lib/upload-rules"

const MAX_DIMENSION = 2000
const KEEP_AS_IS_BYTES = 1024 * 1024

/** Returns what is wrong with a chosen file, or null if it can be used. */
export function checkImageFile(file: File): string | null {
  if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) return "Choose a JPG, PNG or WebP photo."
  if (file.size === 0) return "That file is empty. Choose another photo."
  if (file.size > MAX_SOURCE_BYTES) {
    return `That photo is ${(file.size / 1024 / 1024).toFixed(1)} MB. The limit is 10 MB.`
  }
  return null
}

function loadImage(file: File) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      URL.revokeObjectURL(url)
      resolve(image)
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error("That photo could not be opened. The file may be damaged."))
    }
    image.src = url
  })
}

/** Checks a photo and shrinks it if it is large, so the site loads quickly. */
export async function prepareImage(file: File): Promise<File> {
  const problem = checkImageFile(file)
  if (problem) throw new Error(problem)

  const image = await loadImage(file)
  const scale = Math.min(1, MAX_DIMENSION / Math.max(image.naturalWidth, image.naturalHeight))
  if (scale === 1 && file.size <= KEEP_AS_IS_BYTES) return file

  const canvas = document.createElement("canvas")
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
  const context = canvas.getContext("2d")
  if (!context) throw new Error("This browser could not resize the photo. Try another browser.")

  // JPEG has no transparency, so PNG and WebP photos become WebP where the browser can write it.
  const toBlob = (type: string, quality: number) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality))
  const draw = () => context.drawImage(image, 0, 0, canvas.width, canvas.height)

  draw()
  if (file.type !== "image/jpeg") {
    const webp = await toBlob("image/webp", 0.85)
    if (webp?.type === "image/webp" && webp.size <= MAX_UPLOAD_BYTES) {
      return new File([webp], "photo.webp", { type: webp.type })
    }
    context.fillStyle = "#fff"
    context.fillRect(0, 0, canvas.width, canvas.height)
    draw()
  }
  for (const quality of [0.85, 0.7, 0.5]) {
    const jpeg = await toBlob("image/jpeg", quality)
    if (jpeg && jpeg.size <= MAX_UPLOAD_BYTES) return new File([jpeg], "photo.jpg", { type: "image/jpeg" })
  }
  throw new Error("That photo is too large to upload. Try a smaller one.")
}
