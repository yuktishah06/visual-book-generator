export interface BookContext {
  title: string
  objective: string
}

export interface TextBlock {
  id: string
  type: 'text'
  text: string
}

export interface ImageBlock {
  id: string
  type: 'image'
  src: string
  filename: string
  alt: string
  width: number
  height: number
}

export type ContentBlock = TextBlock | ImageBlock

export type BlockVariant = 'heading' | 'body' | 'caption' | 'image'

export interface LayoutPlacement {
  contentId: string
  column: number
  columnSpan: number
  row: number
  rowSpan: number
  variant: BlockVariant
}

export interface LayoutStyle {
  accentColor: string
  typography: 'serif' | 'sans-serif'
  spacing: 'compact' | 'normal' | 'relaxed'
}

export interface Layout {
  id: string
  name: string
  reasoning: string
  columns: number
  placements: LayoutPlacement[]
  style: LayoutStyle
}

export interface BookPage {
  id: string
  content: ContentBlock[]
  selectedLayout: Layout
}

export interface Book {
  id: string
  context: BookContext
  pages: BookPage[]
}

export type ImageInput = Omit<ImageBlock, 'src' | 'filename'> & {
  dataUrl: string
}

export type ContentInput = TextBlock | ImageInput

export interface GenerateLayoutsRequest {
  context: BookContext
  content: ContentInput[]
}

export interface GenerateLayoutsResponse {
  layouts: Layout[]
}
