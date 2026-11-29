
import type { ImageBlock } from '../../shared/types'

const SUPPORTED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
]

const MAX_IMAGE_SIZE = 10 * 1024 * 1024

export async function createImageBlock(
  file: File,
): Promise<ImageBlock> {
  if (!SUPPORTED_IMAGE_TYPES.includes(file.type)) {
    throw new Error(
      `${file.name}: Please use a JPEG, PNG or WebP image.`,
    )
  }

  if (file.size > MAX_IMAGE_SIZE) {
    throw new Error(
      `${file.name}: Image must be smaller than 10 MB.`,
    )
  }

  const src = URL.createObjectURL(file)

  try {
    const image = new Image()
    image.src = src

    await image.decode()

    return {
      id: crypto.randomUUID(),
      type: 'image',
      src,
      filename: file.name,
      alt: file.name.replace(/\.[^.]+$/, '').replace(/[-_]/g, ' '),
      width: image.naturalWidth,
      height: image.naturalHeight,
    }
  } catch {
    URL.revokeObjectURL(src)

    throw new Error(
      `${file.name}: Could not read this image.`,
    )
  }
}
