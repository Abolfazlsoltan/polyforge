import {
  findNetOverlaps,
  type UnfoldedFace,
  type UnfoldedPolyhedron,
  type Vector2Tuple,
} from '../nets/unfoldPolyhedron'
import type { GlueTab, GlueTabGenerationResult } from '../nets/glueTabs'

export interface SvgNetOptions {
  /** Millimetres per model unit. Defaults to 10. */
  readonly scaleMmPerUnit?: number
  /** Blank page margin on each side, in millimetres. Defaults to 8. */
  readonly marginMm?: number
  readonly cutStrokeWidthMm?: number
  readonly foldStrokeWidthMm?: number
  readonly title?: string
}

export interface SvgNetDocument {
  readonly svg: string
  readonly widthMm: number
  readonly heightMm: number
  readonly scaleMmPerUnit: number
  readonly marginMm: number
}

export type SvgNetExportResult =
  | { readonly status: 'success'; readonly document: SvgNetDocument }
  | { readonly status: 'unsupported'; readonly reason: string }

function edgeKey(first: number, second: number): string {
  return first < second ? first + ':' + second : second + ':' + first
}

function formatNumber(value: number): string {
  if (!Number.isFinite(value)) {
    throw new Error('SVG coordinates must be finite numbers')
  }
  const normalized = Math.abs(value) < 0.0005 ? 0 : value
  return normalized.toFixed(3)
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function lineElement(
  first: Vector2Tuple,
  second: Vector2Tuple,
  kind: 'cut' | 'fold',
  scalePoint: (point: Vector2Tuple) => Vector2Tuple,
  edge?: string,
): string {
  const start = scalePoint(first)
  const end = scalePoint(second)
  const edgeAttribute = edge ? ' data-edge="' + escapeXml(edge) + '"' : ''
  return (
    '<line x1="' + formatNumber(start[0]) +
    '" y1="' + formatNumber(start[1]) +
    '" x2="' + formatNumber(end[0]) +
    '" y2="' + formatNumber(end[1]) +
    '" class="' + kind + '-line" data-kind="' + kind + '"' +
    edgeAttribute + ' />'
  )
}

/**
 * Serialize a non-overlapping 2D net into a dimensioned SVG. Fold and cut
 * edges use separate groups; tab bases are fold lines and tab outer edges
 * are cut lines. Dimensions are explicit millimetres.
 */
export function exportNetSvg(
  net: UnfoldedPolyhedron,
  tabResult?: GlueTabGenerationResult,
  options: SvgNetOptions = {},
): SvgNetExportResult {
  try {
    const scaleMmPerUnit = options.scaleMmPerUnit ?? 10
    const marginMm = options.marginMm ?? 8
    const cutStrokeWidthMm = options.cutStrokeWidthMm ?? 0.25
    const foldStrokeWidthMm = options.foldStrokeWidthMm ?? 0.2
    if (!Number.isFinite(scaleMmPerUnit) || scaleMmPerUnit <= 0) {
      throw new Error('SVG scale must be a finite positive number')
    }
    if (!Number.isFinite(marginMm) || marginMm < 0) {
      throw new Error('SVG margin must be a finite non-negative number')
    }
    if (!Number.isFinite(cutStrokeWidthMm) || cutStrokeWidthMm <= 0) {
      throw new Error('Cut stroke width must be a finite positive number')
    }
    if (!Number.isFinite(foldStrokeWidthMm) || foldStrokeWidthMm <= 0) {
      throw new Error('Fold stroke width must be a finite positive number')
    }
    if (tabResult?.status === 'unsupported') {
      throw new Error('Glue tabs are unsupported: ' + tabResult.reason)
    }
    if (tabResult?.status === 'collision') {
      throw new Error('Glue-tab collisions must be resolved before SVG export')
    }
    if (net.faces.length === 0) throw new Error('Cannot export an empty net')
    if (findNetOverlaps(net.faces, net.tolerance).length > 0) {
      throw new Error('Cannot export a net with overlapping faces')
    }

    const tabs: readonly GlueTab[] = tabResult?.status === 'success' ? tabResult.tabs : []
    const allPoints: Vector2Tuple[] = []
    for (const face of net.faces) {
      if (face.vertices.length < 3) throw new Error('Every net face must have at least three vertices')
      for (const vertex of face.vertices) {
        if (!Number.isFinite(vertex.position[0]) || !Number.isFinite(vertex.position[1])) {
          throw new Error('Net contains a non-finite 2D coordinate')
        }
        allPoints.push(vertex.position)
      }
    }
    for (const tab of tabs) {
      for (const point of tab.outline) allPoints.push(point)
    }

    let minX = Number.POSITIVE_INFINITY
    let minY = Number.POSITIVE_INFINITY
    let maxX = Number.NEGATIVE_INFINITY
    let maxY = Number.NEGATIVE_INFINITY
    for (const [x, y] of allPoints) {
      minX = Math.min(minX, x)
      minY = Math.min(minY, y)
      maxX = Math.max(maxX, x)
      maxY = Math.max(maxY, y)
    }

    const contentWidth = maxX - minX
    const contentHeight = maxY - minY
    if (contentWidth <= 0 || contentHeight <= 0) {
      throw new Error('Net bounds must have positive width and height')
    }
    const widthMm = contentWidth * scaleMmPerUnit + marginMm * 2
    const heightMm = contentHeight * scaleMmPerUnit + marginMm * 2
    const scalePoint = (point: Vector2Tuple): Vector2Tuple => [
      (point[0] - minX) * scaleMmPerUnit + marginMm,
      (maxY - point[1]) * scaleMmPerUnit + marginMm,
    ]

    const hingeKeys = new Set(
      net.hinges.map((hinge) => edgeKey(hinge.edge[0], hinge.edge[1])),
    )
    const tabOwnerByEdge = new Map(
      tabs.map((tab) => [edgeKey(tab.sourceEdge[0], tab.sourceEdge[1]), tab.ownerFaceIndex] as const),
    )

    const cutLines: string[] = []
    const foldLines: string[] = []
    const drawnHinges = new Set<string>()

    for (const face of net.faces) {
      for (let index = 0; index < face.vertices.length; index += 1) {
        const first = face.vertices[index]
        const second = face.vertices[(index + 1) % face.vertices.length]
        const key = edgeKey(first.sourceVertexIndex, second.sourceVertexIndex)
        if (hingeKeys.has(key)) {
          if (drawnHinges.has(key)) continue
          drawnHinges.add(key)
          foldLines.push(
            lineElement(first.position, second.position, 'fold', scalePoint, key),
          )
        } else if (tabOwnerByEdge.get(key) === face.sourceFaceIndex) {
          foldLines.push(
            lineElement(first.position, second.position, 'fold', scalePoint, key),
          )
        } else {
          cutLines.push(
            lineElement(first.position, second.position, 'cut', scalePoint, key),
          )
        }
      }
    }

    const tabCutLines: string[] = []
    for (const tab of tabs) {
      const [baseStart, baseEnd, outerEnd, outerStart] = tab.outline
      tabCutLines.push(lineElement(baseEnd, outerEnd, 'cut', scalePoint))
      tabCutLines.push(lineElement(outerEnd, outerStart, 'cut', scalePoint))
      tabCutLines.push(lineElement(outerStart, baseStart, 'cut', scalePoint))
    }

    const title = escapeXml(options.title ?? net.solidName + ' 2D net')
    const style =
      '<style>' +
      '.cut-line{fill:none;stroke:#111827;stroke-width:' +
      formatNumber(cutStrokeWidthMm) +
      ';stroke-linecap:round;stroke-linejoin:round}' +
      '.fold-line{fill:none;stroke:#2563eb;stroke-width:' +
      formatNumber(foldStrokeWidthMm) +
      ';stroke-dasharray:2,1.5;stroke-linecap:round}' +
      '</style>'

    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" xmlns:aria="http://www.w3.org/2000/svg" ' +
      'width="' + formatNumber(widthMm) + 'mm" height="' + formatNumber(heightMm) +
      'mm" viewBox="0 0 ' + formatNumber(widthMm) + ' ' + formatNumber(heightMm) +
      '" role="img" aria-labelledby="net-title">' +
      '<title id="net-title">' + title + '</title>' +
      '<metadata>Scale: ' + formatNumber(scaleMmPerUnit) +
      ' mm per model unit. Print at 100% scale; disable fit-to-page.</metadata>' +
      style +
      '<g id="cut-lines">' + cutLines.join('') + '</g>' +
      '<g id="fold-lines">' + foldLines.join('') + '</g>' +
      '<g id="glue-tab-cut-lines">' + tabCutLines.join('') + '</g>' +
      '</svg>'

    return {
      status: 'success',
      document: { svg, widthMm, heightMm, scaleMmPerUnit, marginMm },
    }
  } catch (error) {
    return {
      status: 'unsupported',
      reason: error instanceof Error ? error.message : 'SVG export failed',
    }
  }
}
