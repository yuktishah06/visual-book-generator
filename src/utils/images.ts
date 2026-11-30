
import type { ImageBlock } from '../../shared/types'
import { MAX_IMAGE_SIZE } from '../../shared/limits'

const SUPPORTED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
]

const MAX_AI_IMAGE_DIMENSION = 1024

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
      `${file.name}: Image must not exceed 10 MB.`,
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
      alt: file.name
        .replace(/\.[^.]+$/, '')
        .replace(/[-_]/g, ' '),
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

export async function prepareImageForAI(
  block: ImageBlock,
): Promise<string> {
  const image = new Image()
  image.src = block.src
  await image.decode()

  const scale = Math.min(
    1,
    MAX_AI_IMAGE_DIMENSION / Math.max(block.width, block.height),
  )

  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(block.width * scale))
  canvas.height = Math.max(1, Math.round(block.height * scale))

  const context = canvas.getContext('2d')

  if (!context) {
    throw new Error('Could not prepare image for layout generation.')
  }

  // Use a white background for images with transparency.
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, canvas.width, canvas.height)

  context.drawImage(image, 0, 0, canvas.width, canvas.height)

  return canvas.toDataURL('image/jpeg', 0.8)
}
