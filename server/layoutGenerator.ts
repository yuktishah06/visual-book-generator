
import OpenAI from 'openai'
import { zodTextFormat } from 'openai/helpers/zod'
import { randomUUID } from 'node:crypto'
import type { Layout } from '../shared/types'
import {
  generatedLayoutsSchema,
  type GenerateLayoutsRequest,
} from './schemas'
import { LAYOUT_INSTRUCTIONS } from './prompts'
import { validateLayouts } from './layoutValidator'

export class InvalidLayoutError extends Error {
  constructor(public readonly issues: string[]) {
    super('The model returned invalid layouts.')
    this.name = 'InvalidLayoutError'
  }
}

export async function generateLayouts(
  request: GenerateLayoutsRequest,
): Promise<Layout[]> {
  const client = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
    timeout: 60_000,
    maxRetries: 1,
  })

  const inputContent: OpenAI.Responses.ResponseInputContent[] = [
    {
      type: 'input_text',
      text: JSON.stringify({
        title: request.context.title,
        objective: request.context.objective,
      }),
    },
  ]

  for (const block of request.content) {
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

  const response = await client.responses.parse({
    model: process.env.OPENAI_MODEL || 'gpt-4.1-mini',
    instructions: LAYOUT_INSTRUCTIONS,
    input: [
      {
        role: 'user',
        content: inputContent,
      },
    ],
    text: {
      format: zodTextFormat(
        generatedLayoutsSchema,
        'page_layouts',
      ),
    },
    max_output_tokens: 4000,
    store: false,
  })

  if (
    response.status !== 'completed' ||
    !response.output_parsed
  ) {
    throw new Error('The model did not return complete layouts.')
  }
  
  const layouts = response.output_parsed.layouts.map((layout) => ({
    ...layout,
    id: randomUUID(),
  }))

  const errors = validateLayouts(layouts, request.content)

  if (errors.length > 0) {
    throw new InvalidLayoutError(errors)
  }

  return layouts
}
