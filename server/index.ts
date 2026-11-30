
import 'dotenv/config'
import express from 'express'
import OpenAI from 'openai'
import { generateLayoutsRequestSchema } from './schemas'
import { generateLayouts, InvalidLayoutError } from './layoutGenerator'

const app = express()
const port = Number(process.env.PORT || 3001)

app.use(express.json({ limit: '15mb' }))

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

  try {
    const layouts = await generateLayouts(result.data)

    res.json({ layouts })
  } catch (error) {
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

    if (
      error instanceof OpenAI.APIError &&
      error.status === 429
    ) {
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

app.listen(port, '127.0.0.1', () => {
  console.log(`API server running on http://localhost:${port}`)
})
