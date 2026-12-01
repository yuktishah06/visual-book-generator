import type { Layout } from '../shared/types'
import type { GenerateLayoutsRequest } from './schemas'

type PageContent = GenerateLayoutsRequest['content']

const MIN_ACCENT_CONTRAST = 3

// WCAG contrast ratio between a #RRGGBB color and white.
function getContrastWithWhite(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255

    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4
  })

  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b

  return 1.05 / (luminance + 0.05)
}

function validateLayout(layout: Layout, content: PageContent): string[] {
  const errors: string[] = []
  const { accentColor } = layout.style

  if (!/^#[0-9a-fA-F]{6}$/.test(accentColor)) {
    errors.push('Invalid accent color.')
  } else if (getContrastWithWhite(accentColor) < MIN_ACCENT_CONTRAST) {
    errors.push(
      `Accent color ${accentColor} is too light to read on a white background. Use a darker color.`,
    )
  }

  if (
    !Number.isInteger(layout.columns) ||
    layout.columns < 1 ||
    layout.columns > 4
  ) {
    return ['Layout must have between 1 and 4 columns.']
  }

  const contentById = new Map(content.map((block) => [block.id, block]))

  const seenIds = new Set<string>()
  const occupiedCells = new Set<string>()
  const occupiedRows = new Set<number>()

  for (const placement of layout.placements) {
    const { contentId, column, columnSpan, row, rowSpan, variant } = placement

    const block = contentById.get(contentId)

    if (!block) {
      errors.push(`Unknown content ID: ${contentId}.`)
      continue
    }

    if (seenIds.has(contentId)) {
      errors.push(`Duplicate placement for ${contentId}.`)
    }

    seenIds.add(contentId)

    if (
      (block.type === 'image' && variant !== 'image') ||
      (block.type === 'text' &&
        !['heading', 'body', 'caption'].includes(variant))
    ) {
      errors.push(`Invalid variant for ${contentId}.`)
    }

    const validPosition =
      Number.isInteger(row) &&
      Number.isInteger(column) &&
      Number.isInteger(columnSpan) &&
      Number.isInteger(rowSpan) &&
      row >= 1 &&
      rowSpan >= 1 &&
      row + rowSpan - 1 <= content.length &&
      column >= 1 &&
      columnSpan >= 1 &&
      column + columnSpan - 1 <= layout.columns

    if (!validPosition) {
      errors.push(`Invalid grid position for ${contentId}.`)
      continue
    }

    for (let r = row; r < row + rowSpan; r++) {
      occupiedRows.add(r)

      for (let col = column; col < column + columnSpan; col++) {
        const cell = `${r}:${col}`

        if (occupiedCells.has(cell)) {
          errors.push(`Overlapping placement at row ${r}, column ${col}.`)
        }

        occupiedCells.add(cell)
      }
    }
  }

  for (const block of content) {
    if (!seenIds.has(block.id)) {
      errors.push(`Missing placement for ${block.id}.`)
    }
  }

  const lastRow = Math.max(0, ...occupiedRows)

  for (let row = 1; row <= lastRow; row++) {
    if (!occupiedRows.has(row)) {
      errors.push(`Empty row at position ${row}.`)
    }
  }

  return errors
}

// Compare the actual arrangement rather than layout names or IDs.
function getLayoutSignature(layout: Layout): string {
  const placements = layout.placements
    .map((placement) => ({
      contentId: placement.contentId,
      row: placement.row,
      rowSpan: placement.rowSpan,
      start: (placement.column - 1) / layout.columns,
      width: placement.columnSpan / layout.columns,
      variant: placement.variant,
    }))
    .sort((a, b) => a.contentId.localeCompare(b.contentId))

  return JSON.stringify(placements)
}

export function validateLayouts(
  layouts: Layout[],
  content: PageContent,
): string[] {
  if (layouts.length !== 2) {
    return ['Exactly two layouts are required.']
  }

  const errors = layouts.flatMap((layout, index) =>
    validateLayout(layout, content).map(
      (error) => `Layout ${index + 1}: ${error}`,
    ),
  )

  if (
    errors.length === 0 &&
    getLayoutSignature(layouts[0]) === getLayoutSignature(layouts[1])
  ) {
    if (content.length > 1) {
      errors.push('The two layouts must be different.')
    } else if (
      getStyleSignature(layouts[0]) === getStyleSignature(layouts[1])
    ) {
      errors.push(
        'The two layouts must be different. With a single content block, use a different font style, accent color or spacing.',
      )
    }
  }

  return errors
}

function getStyleSignature({ style }: Layout): string {
  return [
    style.accentColor.toLowerCase(),
    style.typography,
    style.spacing,
  ].join('|')
}
