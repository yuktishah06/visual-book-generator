// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ContentBlock, Layout } from '../shared/types'
import LayoutOptions from '../src/components/LayoutOptions'

const content: ContentBlock[] = [
  { id: 'text-1', type: 'text', text: 'Our latest collection' },
  {
    id: 'image-1',
    type: 'image',
    src: 'blob:test-image',
    filename: 'photo.jpg',
    alt: 'Product photograph',
    width: 800,
    height: 600,
  },
]

const layout: Layout = {
  id: 'layout-1',
  name: 'Stacked',
  reasoning: 'Heading above the image.',
  columns: 1,
  placements: [
    {
      contentId: 'text-1',
      column: 1,
      columnSpan: 1,
      row: 1,
      rowSpan: 1,
      variant: 'heading',
    },
    {
      contentId: 'image-1',
      column: 1,
      columnSpan: 1,
      row: 2,
      rowSpan: 1,
      variant: 'image',
    },
  ],
  style: { accentColor: '#1f2937', typography: 'serif', spacing: 'normal' },
}

function renderOptions() {
  render(
    <LayoutOptions content={content} layouts={[layout]} onSelect={vi.fn()} />,
  )
}

// Overrides an HTMLElement property for the duration of a test.
function stubElementProperty(
  name: 'decode' | 'scrollHeight',
  descriptor: PropertyDescriptor,
) {
  const prototype =
    name === 'decode' ? HTMLImageElement.prototype : HTMLElement.prototype
  const original = Object.getOwnPropertyDescriptor(prototype, name)

  Object.defineProperty(prototype, name, { configurable: true, ...descriptor })

  return () => {
    if (original) Object.defineProperty(prototype, name, original)
    else Reflect.deleteProperty(prototype, name)
  }
}

let restoreStubs: (() => void)[] = []

beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  )

  restoreStubs = [
    stubElementProperty('decode', { value: () => Promise.resolve() }),
  ]
})

afterEach(() => {
  cleanup()
  restoreStubs.forEach((restore) => restore())
  vi.unstubAllGlobals()
})

describe('LayoutOptions', () => {
  it('explains when a layout does not fit on the page', async () => {
    // Make the rendered layout taller than the page's content area.
    restoreStubs.push(
      stubElementProperty('scrollHeight', {
        get(this: HTMLElement) {
          return this.classList.contains('layout-page') ? 2000 : 0
        },
      }),
    )

    renderOptions()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      "This layout doesn't fit on one page.",
    )
    expect(screen.getByRole('button', { name: /Use option 1/ })).toBeDisabled()
  })

  it('explains when an image could not be loaded', async () => {
    restoreStubs.push(
      stubElementProperty('decode', {
        value: () => Promise.reject(new Error('Decoding failed')),
      }),
    )

    renderOptions()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      "An image couldn't be loaded.",
    )
    expect(screen.getByRole('button', { name: /Use option 1/ })).toBeDisabled()
  })

  it('allows selecting a layout that fits', async () => {
    renderOptions()

    expect(
      await screen.findByRole('button', { name: /Use option 1/ }),
    ).toHaveTextContent('Use this layout')
    expect(screen.getByRole('button', { name: /Use option 1/ })).toBeEnabled()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
