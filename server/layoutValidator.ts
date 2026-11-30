
import type { Layout } from '../shared/types'
import type { GenerateLayoutsRequest } from './schemas'

type PageContent = GenerateLayoutsRequest['content']

function validateLayout(
  layout: Layout,
  content: PageContent,
): string[] {
  const errors: string[] = []

  if (!/^#[0-9a-fA-F]{6}$/.test(layout.style.accentColor)) {
    errors.push('Invalid accent color.')
  }

  if (
    !Number.isInteger(layout.columns) ||
    layout.columns < 1 ||
    layout.columns > 4
  ) {
    return ['Layout must have between 1 and 4 columns.']
  }

  const contentById = new Map(
    content.map((block) => [block.id, block]),
  )

  const seenIds = new Set<string>()
  const occupiedCells = new Set<string>()
  const occupiedRows = new Set<number>()

  for (const placement of layout.placements) {
    const {
      contentId,
      column,
      columnSpan,
      row,
      rowSpan,
      variant,
    } = placement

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

    // Check every cell covered by the placement.
    for (let r = row; r < row + rowSpan; r++) {
      occupiedRows.add(r)

      for (
        let col = column;
        col < column + columnSpan;
        col++
      ) {
        const cell = `${r}:${col}`

        if (occupiedCells.has(cell)) {
          errors.push(
            `Overlapping placement at row ${r}, column ${col}.`,
          )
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
    errors.push('The two layouts must be different.')
  }

  return errors
}
