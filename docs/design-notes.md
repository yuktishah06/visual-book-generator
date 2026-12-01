# Design Notes

## Approach

I approached this as a page-by-page layout generation problem rather than trying to generate an entire book at once. Users would basically provide content for a page, compare two layouts and select one before moving to the next page. Since layout quality is subjective, the final design decision remains with the user.

I wanted the AI to decide how content should be arranged while keeping the actual rendering within the application's control. This gives the model flexibility without relying on it to generate valid HTML or modify the original content.

Most of the application runs in the browser, with a small Express backend handling AI requests and validation and keeping the API key out of the frontend.

## Data Modeling and State Management

Content and layout are stored separately. Each text or image block has a unique ID that layout instructions reference, allowing multiple layouts to use the same content without duplicating or modifying it.

The current page draft is managed separately from completed pages. Once a layout is selected, the page is added to the book and the unused layout is discarded.

I used React state since the workflow is relatively straightforward and doesn't currently require a separate state management library or persistent storage.

## AI Layout Generation

The model receives the current page's text, images and book context. It determines the placement of content, hierarchy of text, typography, accent color and spacing rather than selecting from predefined templates.

The title and objective are optional. I kept the objective as a single free-text field so users can describe the purpose, audience and visual preferences without having to configure each as separate fields. Changes to the book context apply to future layouts without modifying completed pages.

Structured output is used to constrain the response to the expected layout format. The backend validates the generated layouts for:

- Missing, duplicate or unknown content IDs.
- Invalid grid positions and spans.
- Overlapping blocks and empty rows.
- Invalid content variants and accent color formats.
- Equivalent placement and hierarchy configurations.

If layout validation fails, generation is retried once with feedback on the errors. If generation still fails, users can retry without losing their current page content or affecting completed pages.

User-provided content is treated as data rather than instructions to the model. Generated responses are validated before use, and the model does not have direct control over the rendered HTML.

Content editing is disabled during generation, and layout options are cleared when the content or book context changes to avoid using outdated layouts.

I used gpt-4.1-mini for the MVP to keep generation costs and response times manageable. The model is configurable so other compatible models can be evaluated too.

## Layout Rendering

I used CSS Grid because it provides enough flexibility for the MVP without requiring a custom layout engine. Blocks can span multiple rows and columns, allowing for different arrangements of text and images.

The same renderer is used for layout alternatives, book preview and PDF export to avoid maintaining separate rendering logic for each.

Pages follow an A4 portrait format with fixed margins. Structural validation on the backend is not enough to determine whether content will actually fit, so the frontend checks the rendered layout before allowing it to be selected.

If neither layout fits, users need to adjust the content and generate new options.

## Image Handling

Images are stored using browser object URLs instead of Base64 strings to avoid encoding overhead. Object URLs are released when images are removed from the draft.

Uploads support JPEG, PNG and WebP files up to 10 MB each. Image dimensions are captured during upload and passed to the model.

Images sent to the AI are resized to a maximum dimension of 1024 pixels and compressed as JPEGs to reduce request size. These smaller images are prepared only during generation and are not retained in the book state. The original images are used for rendering and PDF export.

## Handling larger books

I designed the application to accommodate books with hundreds of pages without having the total book size affect individual AI requests or preview operations.

Each AI request contains only the current page's content and book context, regardless of how many pages have been completed. Individual pages can still contain large amounts of content, so limits are enforced on text length, content blocks, image size and overall request size.

Only the currently viewed page is rendered during book preview, and navigating between completed pages does not require additional AI requests.

PDF export is an exception because all completed pages need to be rendered temporarily for browser printing.

Automated tests use synthetic 500-page books to check navigation and rendering behavior. Memory usage and export performance with a real 500-page, image-heavy book still need further testing.

## Prompt Evaluation and Refinement

Initial testing with mixed text and image content revealed issues with content grouping, visual hierarchy and excessive whitespace.

I refined the prompt to account for text length, image dimensions and the relative importance of content. Vertical spanning was also added to allow images to sit alongside multiple related text blocks.

Testing revealed occasional missing content placements and incorrectly formatted accent colors. Shorter content IDs, color normalization and a retry with validation feedback were introduced to improve generation reliability.

## Book Context and Content

- The title and objective are optional. A single objective field will allow users to describe the audience, purpose and all their design preferences without having separate configuration fields.
- Users can provide raw content without having to classify text as headings, paragraphs or captions. The layout generator will determine that visual hierarchy.
- Empty text blocks are allowed during editing and will be filtered out before layout generation.
- Layout generation will preserve the original content rather than rewriting it.

## Assumptions

- Users already have the text and images they want to include.
- The expected output is a visual draft rather than a print-ready publication.
- A4 portrait is an acceptable default page format.
- Users provide content one page at a time and can adjust it if it does not fit.
- A single user works on one book within a browser session.

## Limitations and Trade-offs

- Keeping book data in browser memory simplifies the implementation but means progress is lost when the application is closed or refreshed. A browser warning helps prevent accidental loss, but there is no recovery mechanism.
- Grid-based layouts are easier to validate and render than unrestricted HTML or absolute positioning, but they limit the range of possible designs.
- Generating layouts independently keeps AI requests small but does not guarantee a consistent visual style across the entire book.
- Layout validation catches structural issues and content overflow, but visual quality is still evaluated manually. There are no comprehensive automated checks for aesthetics or accessibility.
- Retaining original images preserves output quality at the cost of higher browser memory usage.
- Each layout generation requires an external API call. Retrying invalid responses improves reliability but adds latency and cost.
- Browser printing avoids the need for a separate PDF generation service, but export behavior may vary across browsers and rendering all pages at once can be expensive for larger books.
- Page content and book context are sent to an external AI provider. Handling confidential content would require additional privacy and data-handling considerations.
- The backend is designed for a local, single-user prototype. Authentication, rate limiting and resource management would need to be addressed before making it publicly accessible.
- Automatic content splitting, bulk content ingestion, advanced layout editing and collaboration are outside the current scope.
