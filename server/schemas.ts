import { z } from 'zod'
import {
  MAX_BOOK_TITLE_LENGTH,
  MAX_BOOK_OBJECTIVE_LENGTH,
  MAX_PAGE_TEXT_LENGTH,
  MAX_TEXT_BLOCK_LENGTH,
  MAX_CONTENT_BLOCKS,
  MAX_CONTENT_ID_LENGTH,
  MAX_IMAGE_ALT_LENGTH,
  MAX_IMAGE_DATA_URL_LENGTH,
} from '../shared/limits'

const contentIdSchema = z.string().min(1).max(MAX_CONTENT_ID_LENGTH)

const textInputSchema = z.object({
  id: contentIdSchema,
  type: z.literal('text'),
  text: z.string().trim().min(1).max(MAX_TEXT_BLOCK_LENGTH),
})

const imageInputSchema = z.object({
  id: contentIdSchema,
  type: z.literal('image'),
  alt: z.string().max(MAX_IMAGE_ALT_LENGTH),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  dataUrl: z
    .string()
    .regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/)
    .max(MAX_IMAGE_DATA_URL_LENGTH),
})

export const generateLayoutsRequestSchema = z.object({
  context: z.object({
    title: z.string().max(MAX_BOOK_TITLE_LENGTH),
    objective: z.string().max(MAX_BOOK_OBJECTIVE_LENGTH),
  }),

  content: z
    .array(z.discriminatedUnion('type', [textInputSchema, imageInputSchema]))
    .min(1)
    .max(MAX_CONTENT_BLOCKS)
    .refine(
      (content) =>
        new Set(content.map((block) => block.id)).size === content.length,
      {
        message: 'Content block IDs must be unique.',
      },
    )
    .refine(
      (content) =>
        content.reduce(
          (total, block) =>
            total + (block.type === 'text' ? block.text.length : 0),
          0,
        ) <= MAX_PAGE_TEXT_LENGTH,
      {
        message: 'The page has more text than fits on one page.',
      },
    ),
})

const placementSchema = z.object({
  contentId: z.string(),
  column: z.number().int(),
  columnSpan: z.number().int(),
  row: z.number().int(),
  rowSpan: z.number().int(),
  variant: z.enum(['heading', 'body', 'caption', 'image']),
})

const layoutStyleSchema = z.object({
  accentColor: z.string(),
  typography: z.enum(['serif', 'sans-serif']),
  spacing: z.enum(['compact', 'normal', 'relaxed']),
})

const layoutSchema = z.object({
  name: z.string(),
  reasoning: z.string(),
  columns: z.number().int(),
  placements: z.array(placementSchema),
  style: layoutStyleSchema,
})

export const generatedLayoutsSchema = z.object({
  layouts: z.array(layoutSchema).length(2),
})

export type GenerateLayoutsRequest = z.infer<
  typeof generateLayoutsRequestSchema
>

export type GeneratedLayouts = z.infer<typeof generatedLayoutsSchema>
