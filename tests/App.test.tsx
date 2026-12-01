// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest'
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { GenerateLayoutsRequest, Layout } from '../shared/types'
import { MAX_PAGE_TEXT_LENGTH } from '../shared/limits'
import App from '../src/App'

beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  )
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

function startPageWithText(text: string) {
  render(<App />)

  fireEvent.click(screen.getByRole('button', { name: 'Create book' }))
  fireEvent.click(screen.getByRole('button', { name: '+ Add text' }))
  fireEvent.change(screen.getByRole('textbox', { name: 'Text 1' }), {
    target: { value: text },
  })
}

function mockLayoutResponses() {
  const fetchMock = vi.fn(async (_url: string, init: RequestInit) => {
    const { content }: GenerateLayoutsRequest = JSON.parse(String(init.body))

    const layouts: Layout[] = [1, 2].map((columns) => ({
      id: `layout-${columns}`,
      name: `Layout ${columns}`,
      reasoning: 'Test layout.',
      columns,
      placements: content.map((block, index) => ({
        contentId: block.id,
        column: 1,
        columnSpan: columns,
        row: index + 1,
        rowSpan: 1,
        variant: 'body',
      })),
      style: {
        accentColor: '#1f2937',
        typography: 'serif',
        spacing: 'normal',
      },
    }))

    return Response.json({ layouts })
  })

  vi.stubGlobal('fetch', fetchMock)
}

async function addPageWithText(text: string) {
  fireEvent.click(screen.getByRole('button', { name: '+ Add text' }))
  fireEvent.change(screen.getByRole('textbox', { name: 'Text 1' }), {
    target: { value: text },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Generate layouts' }))

  const useLayout = await screen.findByRole('button', { name: /Use option 1/ })
  await waitFor(() => expect(useLayout).toBeEnabled())

  fireEvent.click(useLayout)
}

describe('App', () => {
  it('cancels an in-progress generation without showing an error', async () => {
    let requestSignal: AbortSignal | undefined

    const fetchMock = vi.fn((_url: string, init: RequestInit) => {
      requestSignal = init.signal ?? undefined

      return new Promise<Response>((_resolve, reject) => {
        init.signal?.addEventListener('abort', () =>
          reject(new DOMException('Aborted', 'AbortError')),
        )
      })
    })

    vi.stubGlobal('fetch', fetchMock)

    startPageWithText('Our latest collection')

    fireEvent.click(screen.getByRole('button', { name: 'Generate layouts' }))

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1))

    expect(screen.getByRole('textbox', { name: 'Text 1' })).toBeDisabled()

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))

    await act(async () => {})

    expect(requestSignal?.aborted).toBe(true)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Cancel' }),
    ).not.toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Text 1' })).toBeEnabled()
    expect(
      screen.getByRole('button', { name: 'Generate layouts' }),
    ).toBeEnabled()
  })

  it('adds a page and moves it back to the editor on undo', async () => {
    mockLayoutResponses()
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Create book' }))

    await addPageWithText('Our latest collection')

    expect(screen.getByText('1 page created')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Page 2' })).toBeInTheDocument()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Undo last page' }))

    expect(screen.getByText('0 pages created')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Page 1' })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Text 1' })).toHaveValue(
      'Our latest collection',
    )
  })

  it('does not allow undo while the current page has content', async () => {
    mockLayoutResponses()
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Create book' }))

    await addPageWithText('First page')

    fireEvent.click(screen.getByRole('button', { name: '+ Add text' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Text 1' }), {
      target: { value: 'Unsaved draft' },
    })

    expect(
      screen.getByRole('button', { name: 'Undo last page' }),
    ).toBeDisabled()
  })

  it('does not allow generating when the page has too much text', () => {
    startPageWithText('a'.repeat(MAX_PAGE_TEXT_LENGTH + 1))

    expect(screen.getByRole('alert')).toHaveTextContent(
      'This page has more text than fits on one A4 page.',
    )
    expect(
      screen.getByRole('button', { name: 'Generate layouts' }),
    ).toBeDisabled()
  })
})
