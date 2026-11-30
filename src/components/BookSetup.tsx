
import { useState } from 'react'
import type { FormEvent } from 'react'
import type { BookContext } from '../../shared/types'
import {
  MAX_BOOK_TITLE_LENGTH,
  MAX_BOOK_OBJECTIVE_LENGTH,
} from '../../shared/limits'

interface BookSetupProps {
  onCreateBook: (context: BookContext) => void
}

export default function BookSetup({ onCreateBook }: BookSetupProps) {
  const [title, setTitle] = useState('')
  const [objective, setObjective] = useState('')

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    onCreateBook({
      title: title.trim(),
      objective: objective.trim(),
    })
  }

  return (
    <section className="book-setup">
      <div className="setup-intro">
        <h1>Create a new book</h1>
        <p>
          Turn your text and images into beautifully designed pages.
        </p>
      </div>

      <form className="setup-form" onSubmit={handleSubmit}>
        <div className="form-field">
          <label htmlFor="book-title">
            Book title <span>(optional)</span>
          </label>

          <input
            id="book-title"
            type="text"
            value={title}
            maxLength={MAX_BOOK_TITLE_LENGTH}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="e.g. The Spirit of Indian Painting"
          />
        </div>

        <div className="form-field">
          <label htmlFor="book-objective">
            Book objective <span>(optional)</span>
          </label>

          <textarea
            id="book-objective"
            value={objective}
            maxLength={MAX_BOOK_OBJECTIVE_LENGTH}
            onChange={(event) => setObjective(event.target.value)}
            placeholder="Tell us what your book is about and how you'd like it to look..."
            rows={4}
            aria-describedby="objective-help"
          />

          <p id="objective-help" className="field-help">
            This context will help AI make better layout decisions.
          </p>
        </div>

        <button className="primary-button" type="submit">
          Create book
        </button>

        <p className="form-note">
          You can also start without providing any context.
        </p>
      </form>
    </section>
  )
}
