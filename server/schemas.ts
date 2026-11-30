
import { z } from 'zod'

const textInputSchema = z.object({
  id: z.string().min(1),
  type: z.literal('text'),
  text: z.string().trim().min(1).max(20000),
})

const imageInputSchema = z.object({
  id: z.string().min(1),
  type: z.literal('image'),
  alt: z.string(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  dataUrl: z.string().regex(
    /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/,
  ).max(2_000_000),
})

export const generateLayoutsRequestSchema = z.object({
  context: z.object({
    title: z.string().max(500),
    objective: z.string().max(5000),
  }),
  content: z.array(
    z.discriminatedUnion('type', [
      textInputSchema,
      imageInputSchema,
    ]),
  ).min(1).max(30),
}).refine(
  ({ content }) => {
    const ids = content.map((block) => block.id)
    return new Set(ids).size === ids.length
  },
  {
    message: 'Content IDs must be unique.',
    path: ['content'],
  },
)

const placementSchema = z.object({
  contentId: z.string(),
  column: z.number().int(),
  columnSpan: z.number().int(),
  row: z.number().int(),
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

export type GeneratedLayouts = z.infer<
  typeof generatedLayoutsSchema
>
