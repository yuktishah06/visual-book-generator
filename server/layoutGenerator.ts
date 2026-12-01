import OpenAI from 'openai'
import { zodTextFormat } from 'openai/helpers/zod'
import { randomUUID } from 'node:crypto'
import type { Layout } from '../shared/types'
import { generatedLayoutsSchema, type GenerateLayoutsRequest } from './schemas'
import { LAYOUT_INSTRUCTIONS } from './prompts'
import { validateLayouts } from './layoutValidator'

const MAX_GENERATION_ATTEMPTS = 2

export class InvalidLayoutError extends Error {
  constructor(public readonly issues: string[]) {
    super('The model returned invalid layouts.')
    this.name = 'InvalidLayoutError'
  }
}

export async function generateLayouts(
  request: GenerateLayoutsRequest,
  signal?: AbortSignal,
): Promise<Layout[]> {
  const client = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
    timeout: 45_000,
    maxRetries: 1,
  })

  // Use shorter IDs for the model and retain the original IDs.
  const originalIds = new Map<string, string>()

  const content = request.content.map((block, index) => {
    const id = `block-${index + 1}`
    originalIds.set(id, block.id)

    return { ...block, id }
  })

  const inputContent: OpenAI.Responses.ResponseInputContent[] = [
    {
      type: 'input_text',
      text: JSON.stringify({
        title: request.context.title,
        objective: request.context.objective,
        contentIds: content.map((block) => block.id),
      }),
    },
  ]

  for (const block of content) {
    if (block.type === 'text') {
      inputContent.push({
        type: 'input_text',
        text: JSON.stringify(block),
      })
    } else {
      inputContent.push({
        type: 'input_text',
        text: JSON.stringify({
          id: block.id,
          type: block.type,
          alt: block.alt,
          width: block.width,
          height: block.height,
        }),
      })

      inputContent.push({
        type: 'input_image',
        image_url: block.dataUrl,
        detail: 'low',
      })
    }
  }

  let errors: string[] = []

  for (let attempt = 0; attempt < MAX_GENERATION_ATTEMPTS; attempt++) {
    const instructions =
      errors.length === 0
        ? LAYOUT_INSTRUCTIONS
        : `${LAYOUT_INSTRUCTIONS}

The previous response failed validation:
${errors.join('\n')}

Generate both layouts again and fix these issues.`

    const response = await client.responses.parse(
      {
        model: process.env.OPENAI_MODEL || 'gpt-4.1-mini',
        instructions,
        input: [
          {
            role: 'user',
            content: inputContent,
          },
        ],
        text: {
          format: zodTextFormat(generatedLayoutsSchema, 'page_layouts'),
        },
        max_output_tokens: 4000,
        store: false,
      },
      { signal },
    )

    if (response.status !== 'completed' || !response.output_parsed) {
      throw new Error('The model did not return complete layouts.')
    }

    const layouts = response.output_parsed.layouts.map((layout) => ({
      ...layout,
      id: randomUUID(),
      style: {
        ...layout.style,
        accentColor: layout.style.accentColor.startsWith('#')
          ? layout.style.accentColor
          : `#${layout.style.accentColor}`,
      },
    }))

    errors = validateLayouts(layouts, content)

    if (errors.length === 0) {
      return layouts.map((layout) => ({
        ...layout,
        placements: layout.placements.map((placement) => ({
          ...placement,
          contentId: originalIds.get(placement.contentId)!,
        })),
      }))
    }

    console.warn(`Layout generation attempt ${attempt + 1}:`, errors)
  }

  throw new InvalidLayoutError(errors)
}
