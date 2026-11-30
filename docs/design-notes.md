# Design Notes

## Approach

- The application follows a page-by-page workflow, with the aim of generating two layout options for each page based on its content and the overall book objective.
- Most of the application logic, state management and rendering will be handled in the browser. Backend responsibilities will be kept minimal.
- A small Express backend handles AI requests so that the API key is not exposed to the browser.

## Data Modeling and State Management

- Content and layout are kept separate so that multiple layouts can reference the same content without duplicating or modifying it.
- Text and images are stored in a single ordered collection. Each block has a unique ID that layout instructions can reference.
- The current page draft is managed separately from completed pages.
- React state is sufficient for the current workflow, so a separate state management library is not needed.
- Only the selected layout is stored along with completed pages. Unselected layouts are discarded.
- The editor and book preview share the same book state, allowing users to return to the editor without losing completed pages or unfinished content.

## Layout Rendering

- Layouts use grid-based instructions instead of generated HTML or fixed templates, making them flexible and easier to validate.
- Layout options are cleared whenever the page content changes so that outdated layouts are not shown.
- The book preview reuses the same renderer used for layout alternatives.
- Only the currently selected page is rendered in the book preview to avoid rendering all pages at once for larger books.
- Users can navigate through completed pages without making additional AI requests.
- Completed books can be exported as PDFs using the browser's native print functionality. 
- All pages are rendered temporarily during export, with print-specific styles handling page breaks and hiding application controls.
- Layout previews and PDF exports follow a consistent A4 page format with fixed margins.
- Layouts are checked against the available page space before selection to prevent content from overflowing.

## AI Layout Generation

- The AI receives the current page's content and book context instead of the entire book.
- Text and images are sent together so the AI can make layout decisions based on both.
- Structured output is used to return layouts in the format expected by the application.
- Generated layouts are checked for missing or duplicate content, overlapping blocks, invalid grid positions and identical arrangements before they are returned to the frontend.
- Invalid layouts are rejected, and the user can retry generation.
- Each generation request will contain only the current page content and book context, irrespective of how many pages are completed.
- Content editing is disabled during generation to prevent layouts from referencing outdated content.
- The model determines the placement, visual hierarchy, typography, accent color and spacing based on the page content and book context.
- Short content IDs are used in AI requests and mapped back to the original IDs after validation.
- Generated layouts are validated before rendering. If validation fails, generation is retried once with feedback on the errors.
- Minor formatting inconsistencies, such as a missing `#` in a hex color, are handled before validation.

## Prompt Evaluation and Refinement

Initial testing with mixed text and image content brought up a few issues with content grouping, visual hierarchy and excessive whitespace.

The prompt was refined to address these issues and guide the model towards more context-aware design decisions.

Testing also revealed occasional missing content placements and incorrectly formatted accent colors. Shorter content IDs, color normalization and a retry with validation feedback were introduced to improve generation reliability.

## Book Context and Content

- The title and objective are optional. A single objective field will allow users to describe the audience, purpose and all their design preferences without having separate configuration fields.
- Users can provide raw content without having to classify text as headings, paragraphs or captions. The layout generator will determine that visual hierarchy.
- Empty text blocks are allowed during editing and will be filtered out before layout generation.
- Layout generation will preserve the original content rather than rewriting it.

## Image Handling

- Images are stored using Blob URLs instead of Base64 strings to avoid encoding overhead, particularly for books that have too many images. URLs are released when images are removed from the draft.
- Image dimensions are captured during upload to make proper layout decisions.
- Uploads are currently limited to JPEG, PNG and WebP files, with sizes up to 10 MB each.
- Images are processed sequentially, and editing is temporarily disabled to prevent conflicting state updates. This keeps the upload logic simple while temporarily restricting interaction.
- Images are resized and compressed before being sent to the AI. The original images are retained for rendering the book.
- Resized images are prepared only when generating layouts and are not stored in the book state.

## Assumptions

- Users already have the text and images they want to include.
- The output is a visual draft and not a publication.
- The MVP will support a single user working on one book at a time.

## Limitations and Trade-offs

- Book data is held in browser memory. Refreshing or closing the application will lose the current draft. Persistent storage is outside the scope for now.
- Image uploads are limited to JPEG, PNG and WebP, up to 10 MB per file.
- Images are not compressed, which may increase memory usage for larger books.
- Performance with books containing up to 500 pages still needs to be tested.
- Page height grows with content rather than having fixed dimensions so as to avoid cutting text or images.
- Each layout generation requires an external AI API call, and that introduces cost and latency.
- Layout validation checks the arrangement of content but does not guarantee that the result is visually well designed.
- The grid-based layout limits independent positioning of content across columns, which can result in uneven spacing.
- Layout quality depends on the supplied content and the model's design decisions.
- Retrying invalid layouts improves reliability but increases generation time and API usage.
- PDF export relies on the browser's print functionality, so the final pagination may vary across browsers and longer content may span multiple printed pages.
- Exporting large books requires rendering all completed pages temporarily, which increases memory usage.
- Automatic content splitting is outside the MVP scope. Users must adjust their content if neither layout fits on a page.