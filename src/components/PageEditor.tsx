import { useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import type { ContentBlock } from '../../shared/types'
import {
  MAX_CONTENT_BLOCKS,
  MAX_IMAGE_SIZE_MB,
  MAX_PAGE_TEXT_LENGTH,
  MAX_TEXT_BLOCK_LENGTH,
} from '../../shared/limits'
import { createImageBlock } from '../utils/images'
import { getPageTextLength } from '../utils/layouts'

interface PageEditorProps {
  pageNumber: number
  content: ContentBlock[]
  onContentChange: (content: ContentBlock[]) => void
  disabled?: boolean
  onUploadingChange: (isUploading: boolean) => void
}

export default function PageEditor({
  pageNumber,
  content,
  onContentChange,
  disabled = false,
  onUploadingChange,
}: PageEditorProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [uploadErrors, setUploadErrors] = useState<string[]>([])

  const remainingSlots = Math.max(0, MAX_CONTENT_BLOCKS - content.length)

  const isPageFull = remainingSlots === 0

  const textLength = getPageTextLength(content)
  const isOverTextLimit = textLength > MAX_PAGE_TEXT_LENGTH

  function addTextBlock() {
    if (isPageFull || isUploading || disabled) return

    onContentChange([
      ...content,
      {
        id: crypto.randomUUID(),
        type: 'text',
        text: '',
      },
    ])
  }

  function updateTextBlock(id: string, text: string) {
    onContentChange(
      content.map((block) =>
        block.id === id && block.type === 'text' ? { ...block, text } : block,
      ),
    )
  }

  function removeBlock(id: string) {
    const block = content.find((item) => item.id === id)

    if (block?.type === 'image') {
      URL.revokeObjectURL(block.src)
    }

    onContentChange(content.filter((block) => block.id !== id))

    setUploadErrors([])
  }

  async function handleImageUpload(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? [])
    event.target.value = ''

    if (files.length === 0 || isUploading || disabled) {
      return
    }

    setUploadErrors([])

    if (files.length > remainingSlots) {
      setUploadErrors([
        remainingSlots === 0
          ? 'This page has reached its content block limit.'
          : `You can add up to ${remainingSlots} more ${
              remainingSlots === 1 ? 'image' : 'images'
            } to this page.`,
      ])

      return
    }

    setIsUploading(true)
    onUploadingChange(true)

    const newBlocks: ContentBlock[] = []
    const errors: string[] = []

    try {
      for (const file of files) {
        try {
          const block = await createImageBlock(file)
          newBlocks.push(block)
        } catch (error) {
          errors.push(
            error instanceof Error
              ? error.message
              : `Could not upload ${file.name}.`,
          )
        }
      }

      if (newBlocks.length > 0) {
        onContentChange([...content, ...newBlocks])
      }

      setUploadErrors(errors)
    } finally {
      setIsUploading(false)
      onUploadingChange(false)
    }
  }

  let textCount = 0
  let imageCount = 0

  const numberedContent = content.map((block) => ({
    block,
    number: block.type === 'text' ? ++textCount : ++imageCount,
  }))

  return (
    <section className="page-editor">
      <div className="editor-header">
        <h2>Page {pageNumber}</h2>

        <span className="content-count">
          {content.length} {content.length === 1 ? 'block' : 'blocks'} ·{' '}
          <span className={isOverTextLimit ? 'text-count-over' : undefined}>
            {textLength.toLocaleString('en-US')} /{' '}
            {MAX_PAGE_TEXT_LENGTH.toLocaleString('en-US')} characters
          </span>
        </span>
      </div>

      <p className="editor-description">
        Add the content you would like to include on this page.
      </p>

      <div className="content-list">
        {content.length === 0 && (
          <div className="editor-empty">
            <p>No content added yet.</p>
            <p>Add some text or upload an image to get started.</p>
          </div>
        )}

        {numberedContent.map(({ block, number }) => (
          <div className="content-block" key={block.id}>
            <div className="block-header">
              {block.type === 'text' ? (
                <label htmlFor={`text-${block.id}`}>Text {number}</label>
              ) : (
                <span className="block-label">Image {number}</span>
              )}

              <button
                type="button"
                className="remove-button"
                disabled={isUploading || disabled}
                onClick={() => removeBlock(block.id)}
                aria-label={`Remove ${block.type} block ${number}`}
              >
                Remove
              </button>
            </div>

            {block.type === 'text' ? (
              <textarea
                id={`text-${block.id}`}
                value={block.text}
                maxLength={MAX_TEXT_BLOCK_LENGTH}
                disabled={isUploading || disabled}
                onChange={(event) =>
                  updateTextBlock(block.id, event.target.value)
                }
                placeholder="Enter your text here..."
                rows={4}
              />
            ) : (
              <div className="image-block-preview">
                <img src={block.src} alt={block.alt} />

                <div className="image-details">
                  <p className="image-filename">{block.filename}</p>

                  <p className="image-dimensions">
                    {block.width} × {block.height} px
                  </p>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="editor-actions">
        <button
          type="button"
          className="secondary-button"
          disabled={isUploading || disabled || isPageFull}
          onClick={addTextBlock}
        >
          + Add text
        </button>

        <button
          type="button"
          className="secondary-button"
          disabled={isUploading || disabled || isPageFull}
          onClick={() => fileInputRef.current?.click()}
        >
          {isUploading ? 'Adding images...' : '+ Add images'}
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          hidden
          disabled={isUploading || disabled || isPageFull}
          onChange={handleImageUpload}
        />
      </div>

      {isOverTextLimit && (
        <p className="text-limit-error" role="alert">
          This page has more text than fits on one A4 page. Shorten it or
          continue the rest on the next page.
        </p>
      )}

      {isPageFull && (
        <p className="upload-help" role="status">
          You have reached the limit of {MAX_CONTENT_BLOCKS} content blocks for
          this page. Remove a block to add more.
        </p>
      )}

      <p className="upload-help">
        You can upload JPEG, PNG or WebP images, with a maximum file size of{' '}
        {MAX_IMAGE_SIZE_MB} MB per image.
      </p>

      {uploadErrors.length > 0 && (
        <div className="upload-errors" role="alert">
          {uploadErrors.map((error, index) => (
            <p key={index}>{error}</p>
          ))}
        </div>
      )}
    </section>
  )
}
