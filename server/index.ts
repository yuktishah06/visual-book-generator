import 'dotenv/config'
import express from 'express'
import type { ErrorRequestHandler } from 'express'
import OpenAI from 'openai'
import { generateLayoutsRequestSchema } from './schemas'
import { generateLayouts, InvalidLayoutError } from './layoutGenerator'
import { MAX_REQUEST_SIZE } from '../shared/limits'

const app = express()
const port = Number(process.env.PORT || 3001)

app.use(express.json({ limit: MAX_REQUEST_SIZE }))

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' })
})

app.post('/api/layouts', async (req, res) => {
  const result = generateLayoutsRequestSchema.safeParse(req.body)

  if (!result.success) {
    res.status(400).json({
      error: 'Invalid page content.',
      details: result.error.issues,
    })
    return
  }

  if (!process.env.OPENAI_API_KEY) {
    res.status(503).json({
      error: 'AI generation is not configured.',
    })
    return
  }

  // Stop the model request if the client cancels or disconnects.
  const controller = new AbortController()

  res.on('close', () => {
    if (!res.writableFinished) controller.abort()
  })

  try {
    const layouts = await generateLayouts(result.data, controller.signal)

    res.json({ layouts })
  } catch (error) {
    if (controller.signal.aborted) return

    if (error instanceof InvalidLayoutError) {
      console.warn('Invalid generated layouts:', error.issues)

      res.status(502).json({
        error: 'The generated layouts were invalid. Please try again.',
      })
      return
    }
    console.error(
      'Layout generation failed:',
      error instanceof OpenAI.APIError
        ? { status: error.status, code: error.code }
        : error instanceof Error
          ? error.name
          : 'Unknown error',
    )

    if (error instanceof OpenAI.APIError && error.status === 429) {
      res.status(503).json({
        error: 'AI usage limit reached. Check your API usage and credits.',
      })
      return
    }

    res.status(502).json({
      error: 'Could not generate layouts. Please try again.',
    })
  }
})

const handleRequestError: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) {
    next(error)
    return
  }

  if (error.type === 'entity.too.large') {
    res.status(413).json({
      error:
        'The page content is too large. Try using fewer or smaller images.',
    })
    return
  }

  if (error.type === 'entity.parse.failed') {
    res.status(400).json({
      error: 'Invalid request format.',
    })
    return
  }

  console.error('Unexpected request error:', error.message)

  res.status(500).json({
    error: 'Something went wrong. Please try again.',
  })
}

app.use(handleRequestError)

app.listen(port, '127.0.0.1', () => {
  console.log(`API server running on http://localhost:${port}`)
})
