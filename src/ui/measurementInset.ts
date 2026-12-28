/** Distance from the viewport top to the bottom of the live header, in CSS pixels. */
export function measurementInsetTop(headerBottomPx: number): string {
  const bottom = Number.isFinite(headerBottomPx) ? Math.max(0, headerBottomPx) : 0
  return `${Math.ceil(bottom)}px`
}
