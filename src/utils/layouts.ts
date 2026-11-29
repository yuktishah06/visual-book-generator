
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

// Temporary layout generator for testing the renderer.
export function createSampleLayout(
  content: ContentBlock[],
): Layout {
  const validContent = getValidContent(content)

  const firstTextId = validContent.find(
    (block) => block.type === 'text',
  )?.id

  return {
    id: crypto.randomUUID(),
    name: 'Editorial layout',
    reasoning: 'A simple full-width arrangement of the page content.',
    columns: 2,
    placements: validContent.map((block, index) => {
      const variant: BlockVariant =
        block.type === 'image'
          ? 'image'
          : block.id === firstTextId && block.text.length <= 100
            ? 'heading'
            : 'body'

      return {
        contentId: block.id,
        column: 1,
        columnSpan: 2,
        row: index + 1,
        variant,
      }
    }),
  }
}
