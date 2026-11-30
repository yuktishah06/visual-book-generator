
import { useState } from 'react'
import type { FormEvent } from 'react'
import type { BookContext } from '../../shared/types'
import {
  MAX_BOOK_TITLE_LENGTH,
  MAX_BOOK_OBJECTIVE_LENGTH,
} from '../../shared/limits'

interface BookDetailsEditorProps {
  context: BookContext
  onSave: (context: BookContext) => void
  onCancel: () => void
}

export default function BookDetailsEditor({
  context,
  onSave,
  onCancel,
}: BookDetailsEditorProps) {
  const [title, setTitle] = useState(context.title)
  const [objective, setObjective] = useState(context.objective)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    onSave({
      title: title.trim(),
      objective: objective.trim(),
    })
  }

  return (
    <form
      className="book-details-form"
      onSubmit={handleSubmit}
    >
      <div className="form-field">
        <label htmlFor="edit-book-title">
          Book title <span>(optional)</span>
        </label>

        <input
          id="edit-book-title"
          type="text"
          value={title}
          maxLength={MAX_BOOK_TITLE_LENGTH}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Enter your book title"
        />
      </div>

      <div className="form-field">
        <label htmlFor="edit-book-objective">
          Objective <span>(optional)</span>
        </label>

        <textarea
          id="edit-book-objective"
          value={objective}
          maxLength={MAX_BOOK_OBJECTIVE_LENGTH}
          rows={4}
          onChange={(event) => setObjective(event.target.value)}
          placeholder="Tell us what your book is about and how you'd like it to look..."
        />
      </div>

      <p className="field-help">
        Changes to the book details will apply to future layouts.
        Completed pages will stay unchanged.
      </p>

      <div className="book-details-actions">
        <button
          type="button"
          className="secondary-button"
          onClick={onCancel}
        >
          Cancel
        </button>

        <button
          type="submit"
          className="primary-button"
        >
          Save changes
        </button>
      </div>
    </form>
  )
}
