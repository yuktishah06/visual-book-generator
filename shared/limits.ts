export const MAX_BOOK_TITLE_LENGTH = 500
export const MAX_BOOK_OBJECTIVE_LENGTH = 5000
// Even at caption size, an A4 content area holds roughly 6,000 characters, so a
// page with more text than this can never fit and is rejected before generation.
export const MAX_PAGE_TEXT_LENGTH = 8000
// Kept above the page limit so pasted text is never silently truncated; the
// editor shows the page limit warning instead.
export const MAX_TEXT_BLOCK_LENGTH = 20000
export const MAX_CONTENT_BLOCKS = 30
export const MAX_CONTENT_ID_LENGTH = 100
export const MAX_IMAGE_ALT_LENGTH = 500

export const MAX_IMAGE_SIZE = 10 * 1024 * 1024
export const MAX_IMAGE_SIZE_MB = MAX_IMAGE_SIZE / (1024 * 1024)
export const MAX_IMAGE_DATA_URL_LENGTH = 2_000_000
export const MAX_REQUEST_SIZE = 15 * 1024 * 1024
