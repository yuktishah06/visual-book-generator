import type { ContentBlock } from '../../shared/types'

export function getValidContent(
  content: ContentBlock[],
): ContentBlock[] {
  return content.filter(
    (block) => block.type === 'image' || block.text.trim().length > 0,
  )
}