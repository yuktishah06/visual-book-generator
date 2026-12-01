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
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from '../src/App'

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
})
