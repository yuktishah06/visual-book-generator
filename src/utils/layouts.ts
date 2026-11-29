
import type {
  BlockVariant,
  ContentBlock,
  Layout,
} from '../../shared/types'

export function getValidContent(
  content: ContentBlock[],
): ContentBlock[] {
  return content.filter(
    (block) =>
      block.type === 'image' || block.text.trim().length > 0,
  )
}

function getBlockVariant(
  block: ContentBlock,
  headingId?: string,
): BlockVariant {
  if (block.type === 'image') return 'image'

  return block.id === headingId ? 'heading' : 'body'
}

// Temporary layouts for testing the page selection workflow.
export function createSampleLayouts(
  content: ContentBlock[],
): Layout[] {
  const validContent = getValidContent(content)

  const firstText = validContent.find(
    (block) => block.type === 'text',
  )

  const headingId =
    firstText?.text && firstText.text.length <= 100
      ? firstText.id
      : undefined

  const editorialLayout: Layout = {
    id: crypto.randomUUID(),
    name: 'Single-column layout',
    reasoning: 'Content is arranged one below the other across the full page width.',
    columns: 2,
    placements: validContent.map((block, index) => ({
      contentId: block.id,
      column: 1,
      columnSpan: 2,
      row: index + 1,
      variant: getBlockVariant(block, headingId),
    })),
  }

  const remainingContent = validContent.filter(
    (block) => block.id !== headingId,
  )

  const splitLayout: Layout = {
    id: crypto.randomUUID(),
    name: 'Two-column layout',
    reasoning: 'Content is arranged side by side in two columns.',
    columns: 2,
    placements: [
      ...(headingId
        ? [{
            contentId: headingId,
            column: 1,
            columnSpan: 2,
            row: 1,
            variant: 'heading' as const,
          }]
        : []),

      ...remainingContent.map((block, index) => ({
        contentId: block.id,
        column: (index % 2) + 1,
        columnSpan: 1,
        row: Math.floor(index / 2) + (headingId ? 2 : 1),
        variant: getBlockVariant(block, headingId),
      })),
    ],
  }

  return [editorialLayout, splitLayout]
}
