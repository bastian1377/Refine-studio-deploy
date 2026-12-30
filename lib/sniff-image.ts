/** Identifies an image from its first bytes, because a file's name and stated type can be wrong. */
export function sniffImage(bytes: Uint8Array): { mimeType: string; extension: string } | null {
  const startsWith = (signature: number[], offset = 0) =>
    signature.every((byte, index) => bytes[offset + index] === byte)

  if (startsWith([0xff, 0xd8, 0xff])) return { mimeType: "image/jpeg", extension: "jpg" }
  if (startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return { mimeType: "image/png", extension: "png" }
  if (startsWith([0x52, 0x49, 0x46, 0x46]) && startsWith([0x57, 0x45, 0x42, 0x50], 8))
    return { mimeType: "image/webp", extension: "webp" }
  return null
}
