
import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import type { ContentBlock, Layout } from '../../shared/types'
import {
  PAGE_DIMENSIONS,
  CONTENT_WIDTH_MM,
  CONTENT_HEIGHT_MM,
} from '../../shared/pageDimensions'
import LayoutRenderer from './LayoutRenderer'
import './BookPageFrame.css'

interface BookPageFrameProps {
  content: ContentBlock[]
  layout: Layout
  pageNumber?: number
  onFitChange?: (fits: boolean) => void
}

export default function BookPageFrame({
  content,
  layout,
  pageNumber,
  onFitChange,
}: BookPageFrameProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const pageRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)

  useEffect(() => {
    const container = containerRef.current
    const page = pageRef.current
    const contentArea = contentRef.current

    if (!container || !page || !contentArea) return

    let active = true
    let imagesReady = false

    function measure() {
      if (!active || !container || !page || !contentArea) {
        return
      }

      setScale(
        Math.min(1, container.clientWidth / page.offsetWidth)
      )

      const renderedLayout =
        contentArea.querySelector<HTMLElement>('.layout-page')

      if (!renderedLayout || !imagesReady) return

      const layoutBounds = renderedLayout.getBoundingClientRect()
      const contentBounds = contentArea.getBoundingClientRect()

      const fits =
        layoutBounds.height <= contentBounds.height &&
        layoutBounds.width <= contentBounds.width &&
        renderedLayout.scrollHeight <= contentArea.clientHeight &&
        renderedLayout.scrollWidth <= contentArea.clientWidth

      onFitChange?.(fits)
    }

    const observer = new ResizeObserver(measure)

    observer.observe(container)
    observer.observe(contentArea)

    const renderedLayout =
      contentArea.querySelector<HTMLElement>('.layout-page')

    if (renderedLayout) {
      observer.observe(renderedLayout)
    }

    const images = Array.from(
      contentArea.querySelectorAll('img')
    )

    Promise.all(images.map((image) => image.decode()))
      .then(() => {
        imagesReady = true
        measure()
      })
      .catch(() => {
        if (active) onFitChange?.(false)
      })

    measure()

    return () => {
      active = false
      observer.disconnect()
    }
  }, [content, layout, onFitChange])

  const pageStyle = {
    '--page-width': `${PAGE_DIMENSIONS.widthMm}mm`,
    '--page-height': `${PAGE_DIMENSIONS.heightMm}mm`,
    '--page-margin-top': `${PAGE_DIMENSIONS.marginTopMm}mm`,
    '--page-margin-bottom': `${PAGE_DIMENSIONS.marginBottomMm}mm`,
    '--page-margin-side': `${PAGE_DIMENSIONS.marginSideMm}mm`,
    '--content-width': `${CONTENT_WIDTH_MM}mm`,
    '--content-height': `${CONTENT_HEIGHT_MM}mm`,
    '--footer-height': `${PAGE_DIMENSIONS.footerHeightMm}mm`,
    '--page-scale': scale,
  } as CSSProperties

  return (
    <div
      ref={containerRef}
      className="page-frame-container"
      style={pageStyle}
    >
      <div className="page-frame-space">
        <div ref={pageRef} className="page-frame">
          <div
            ref={contentRef}
            className="page-frame-content"
          >
            <LayoutRenderer
              content={content}
              layout={layout}
            />
          </div>

          <div className="page-frame-footer">
            {pageNumber}
          </div>
        </div>
      </div>
    </div>
  )
}
