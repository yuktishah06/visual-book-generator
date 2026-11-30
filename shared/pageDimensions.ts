
export const PAGE_DIMENSIONS = {
  widthMm: 210,
  heightMm: 297,
  marginTopMm: 15,
  marginBottomMm: 15,
  marginSideMm: 15,
  footerHeightMm: 10,
} as const

export const CONTENT_WIDTH_MM =
  PAGE_DIMENSIONS.widthMm -
  PAGE_DIMENSIONS.marginSideMm * 2

export const CONTENT_HEIGHT_MM =
  PAGE_DIMENSIONS.heightMm -
  PAGE_DIMENSIONS.marginTopMm -
  PAGE_DIMENSIONS.marginBottomMm -
  PAGE_DIMENSIONS.footerHeightMm
