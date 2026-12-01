// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { describe, it, expect, afterEach, vi } from 'vitest'
import type { ContentBlock } from '../shared/types'
import {
  MAX_CONTENT_BLOCKS,
  MAX_PAGE_TEXT_LENGTH,
  MAX_TEXT_BLOCK_LENGTH,
} from '../shared/limits'
import PageEditor from '../src/components/PageEditor'

afterEach(cleanup)

function createContent(count: number): ContentBlock[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `text-${index + 1}`,
    type: 'text',
    text: `Sample text ${index + 1}`,
  }))
}

describe('PageEditor', () => {
  it('allows users to add a text block', () => {
    const onContentChange = vi.fn()

    render(
      <PageEditor
        pageNumber={1}
        content={[]}
        onContentChange={onContentChange}
        onUploadingChange={vi.fn()}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: '+ Add text' }))

    expect(onContentChange).toHaveBeenCalledWith([
      expect.objectContaining({
        type: 'text',
        text: '',
      }),
    ])
  })

  it('prevents adding blocks when the page limit is reached', () => {
    render(
      <PageEditor
        pageNumber={1}
        content={createContent(MAX_CONTENT_BLOCKS)}
        onContentChange={vi.fn()}
        onUploadingChange={vi.fn()}
      />,
    )

    expect(screen.getByRole('button', { name: '+ Add text' })).toBeDisabled()

    expect(screen.getByRole('button', { name: '+ Add images' })).toBeDisabled()

    expect(screen.getByRole('status')).toHaveTextContent(
      `limit of ${MAX_CONTENT_BLOCKS} content blocks`,
    )
  })

  it('allows a block to be removed when the page is full', () => {
    const content = createContent(MAX_CONTENT_BLOCKS)
    const onContentChange = vi.fn()

    render(
      <PageEditor
        pageNumber={1}
        content={content}
        onContentChange={onContentChange}
        onUploadingChange={vi.fn()}
      />,
    )

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Remove text block 1',
      }),
    )

    expect(onContentChange).toHaveBeenCalledWith(content.slice(1))
  })

  it('sets the shared character limit on text inputs', () => {
    render(
      <PageEditor
        pageNumber={1}
        content={createContent(1)}
        onContentChange={vi.fn()}
        onUploadingChange={vi.fn()}
      />,
    )

    expect(screen.getByRole('textbox', { name: 'Text 1' })).toHaveAttribute(
      'maxlength',
      String(MAX_TEXT_BLOCK_LENGTH),
    )
  })

  it('disables editing while another operation is in progress', () => {
    render(
      <PageEditor
        pageNumber={1}
        content={createContent(1)}
        disabled={true}
        onContentChange={vi.fn()}
        onUploadingChange={vi.fn()}
      />,
    )

    expect(screen.getByRole('textbox', { name: 'Text 1' })).toBeDisabled()

    expect(screen.getByRole('button', { name: '+ Add text' })).toBeDisabled()

    expect(screen.getByRole('button', { name: '+ Add images' })).toBeDisabled()

    expect(
      screen.getByRole('button', {
        name: 'Remove text block 1',
      }),
    ).toBeDisabled()
  })

  it('shows how much of the page text limit is used', () => {
    render(
      <PageEditor
        pageNumber={1}
        content={[{ id: 'text-1', type: 'text', text: '  Hello world  ' }]}
        onContentChange={vi.fn()}
        onUploadingChange={vi.fn()}
      />,
    )

    expect(screen.getByText(/11 \/ 8,000 characters/)).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('warns when the page has more text than fits on one page', () => {
    const half = 'a'.repeat(MAX_PAGE_TEXT_LENGTH / 2 + 1)

    render(
      <PageEditor
        pageNumber={1}
        content={[
          { id: 'text-1', type: 'text', text: half },
          { id: 'text-2', type: 'text', text: half },
        ]}
        onContentChange={vi.fn()}
        onUploadingChange={vi.fn()}
      />,
    )

    expect(screen.getByRole('alert')).toHaveTextContent(
      'This page has more text than fits on one A4 page.',
    )
  })
})
