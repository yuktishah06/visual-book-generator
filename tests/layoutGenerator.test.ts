import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { LayoutPlacement } from '../shared/types'
import type { GenerateLayoutsRequest } from '../server/schemas'

const { parse } = vi.hoisted(() => ({ parse: vi.fn() }))

vi.mock('openai', () => ({
  default: class {
    responses = { parse }
  },
}))

const { generateLayouts, InvalidLayoutError } =
  await import('../server/layoutGenerator')

const request: GenerateLayoutsRequest = {
  context: { title: 'Travel', objective: 'An editorial travel book.' },
  content: [
    { id: 'text-original-id', type: 'text', text: 'Our latest collection' },
    {
      id: 'image-original-id',
      type: 'image',
      alt: 'Product photograph',
      width: 800,
      height: 600,
      dataUrl: 'data:image/jpeg;base64,AAAA',
    },
  ],
}

type ModelPlacement = Omit<LayoutPlacement, 'variant'>

// The model sees block-1 (text) and block-2 (image) instead of the original IDs.
function modelLayout(columns: number, placements: ModelPlacement[]) {
  return {
    name: `Layout ${columns}`,
    reasoning: 'Test layout.',
    columns,
    placements: placements.map((placement) => ({
      ...placement,
      variant: placement.contentId === 'block-2' ? 'image' : 'heading',
    })),
    style: { accentColor: '#1f2937', typography: 'serif', spacing: 'normal' },
  }
}

const stacked = modelLayout(1, [
  { contentId: 'block-1', column: 1, columnSpan: 1, row: 1, rowSpan: 1 },
  { contentId: 'block-2', column: 1, columnSpan: 1, row: 2, rowSpan: 1 },
])

const sideBySide = modelLayout(2, [
  { contentId: 'block-1', column: 1, columnSpan: 1, row: 1, rowSpan: 1 },
  { contentId: 'block-2', column: 2, columnSpan: 1, row: 1, rowSpan: 1 },
])

const missingImage = modelLayout(1, [
  { contentId: 'block-1', column: 1, columnSpan: 1, row: 1, rowSpan: 1 },
])

function modelResponse(layouts: unknown[]) {
  return { status: 'completed', output_parsed: { layouts } }
}

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})

afterEach(() => {
  parse.mockReset()
  vi.restoreAllMocks()
})

describe('generateLayouts', () => {
  it('sends short IDs to the model and maps them back to the original IDs', async () => {
    parse.mockResolvedValueOnce(modelResponse([stacked, sideBySide]))

    const layouts = await generateLayouts(request)

    const [body] = parse.mock.calls[0]
    const sentInput = JSON.stringify(body.input)

    expect(sentInput).toContain('block-1')
    expect(sentInput).not.toContain('text-original-id')
    expect(body.input[0].content).toContainEqual({
      type: 'input_image',
      image_url: 'data:image/jpeg;base64,AAAA',
      detail: 'low',
    })

    expect(layouts).toHaveLength(2)
    expect(layouts[0].id).not.toBe(layouts[1].id)

    for (const layout of layouts) {
      expect(layout.placements.map((p) => p.contentId).sort()).toEqual([
        'image-original-id',
        'text-original-id',
      ])
    }
  })

  it('adds a missing # to accent colors', async () => {
    parse.mockResolvedValueOnce(
      modelResponse([
        { ...stacked, style: { ...stacked.style, accentColor: '1F2937' } },
        sideBySide,
      ]),
    )

    const [layout] = await generateLayouts(request)

    expect(layout.style.accentColor).toBe('#1F2937')
  })

  it('retries once with validation errors as feedback', async () => {
    parse
      .mockResolvedValueOnce(modelResponse([missingImage, sideBySide]))
      .mockResolvedValueOnce(modelResponse([stacked, sideBySide]))

    const layouts = await generateLayouts(request)

    expect(layouts).toHaveLength(2)
    expect(parse).toHaveBeenCalledTimes(2)

    const [firstAttempt] = parse.mock.calls[0]
    const [secondAttempt] = parse.mock.calls[1]

    expect(firstAttempt.instructions).not.toContain('failed validation')
    expect(secondAttempt.instructions).toContain(
      'The previous response failed validation',
    )
    expect(secondAttempt.instructions).toContain(
      'Missing placement for block-2',
    )
  })

  it('throws InvalidLayoutError after two invalid responses', async () => {
    parse.mockResolvedValue(modelResponse([missingImage, sideBySide]))

    const error = await generateLayouts(request).catch((e: unknown) => e)

    expect(error).toBeInstanceOf(InvalidLayoutError)
    expect((error as InstanceType<typeof InvalidLayoutError>).issues).toContain(
      'Layout 1: Missing placement for block-2.',
    )
    expect(parse).toHaveBeenCalledTimes(2)
  })

  it('does not retry an incomplete response', async () => {
    parse.mockResolvedValueOnce({ status: 'incomplete', output_parsed: null })

    await expect(generateLayouts(request)).rejects.toThrow(
      'The model did not return complete layouts.',
    )
    expect(parse).toHaveBeenCalledTimes(1)
  })

  it('passes the abort signal to the API request', async () => {
    parse.mockResolvedValueOnce(modelResponse([stacked, sideBySide]))
    const controller = new AbortController()

    await generateLayouts(request, controller.signal)

    expect(parse.mock.calls[0][1]).toEqual({ signal: controller.signal })
  })
})
