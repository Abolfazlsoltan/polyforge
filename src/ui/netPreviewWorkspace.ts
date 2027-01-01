import { generateGlueTabs } from '../core/nets/glueTabs'
import { unfoldPolyhedron } from '../core/nets/unfoldPolyhedron'
import { exportNetSvg } from '../core/export/netSvg'
import type { PolyhedronDefinition } from '../core/polyhedra/platonicSolids'
import {
  panNetPreviewByPixels,
  zoomNetPreviewAtPointer,
  type NetPreviewViewBox,
} from './netPreview/viewBox'

export type NetPreviewState =
  | {
      readonly status: 'ready'
      readonly svg: string
      readonly width: number
      readonly height: number
      readonly facePolygons: readonly { readonly faceIndex: number; readonly points: string }[]
    }
  | { readonly status: 'overlap'; readonly message: string }
  | { readonly status: 'collision'; readonly message: string }
  | { readonly status: 'unsupported'; readonly message: string }

export function buildNetPreviewState(solid: PolyhedronDefinition): NetPreviewState {
  const unfolded = unfoldPolyhedron(solid)
  if (unfolded.status === 'unsupported') {
    return { status: 'unsupported', message: 'Unfolding unavailable: ' + unfolded.reason }
  }
  if (unfolded.status === 'overlap') {
    return {
      status: 'overlap',
      message: 'This unfolding overlaps (' + unfolded.overlaps.length + ' face pair(s)); preview and export are disabled.',
    }
  }

  const tabs = generateGlueTabs(unfolded.net)
  if (tabs.status === 'unsupported') {
    return { status: 'unsupported', message: 'Glue tabs unavailable: ' + tabs.reason }
  }
  if (tabs.status === 'collision') {
    return {
      status: 'collision',
      message: 'Glue-tab collisions detected (' + tabs.collisions.length + '); export is disabled.',
    }
  }

  const result = exportNetSvg(unfolded.net, tabs, { title: solid.name + ' 2D net' })
  if (result.status === 'unsupported') {
    return { status: 'unsupported', message: 'SVG preview unavailable: ' + result.reason }
  }
  const allPoints = [
    ...unfolded.net.faces.flatMap((face) => face.vertices.map((vertex) => vertex.position)),
    ...tabs.tabs.flatMap((tab) => tab.outline),
  ]
  const minX = Math.min(...allPoints.map((point) => point[0]))
  const maxY = Math.max(...allPoints.map((point) => point[1]))
  const facePolygons = unfolded.net.faces.map((face) => ({
    faceIndex: face.sourceFaceIndex,
    points: face.vertices.map(({ position }) => {
      const x = (position[0] - minX) * 10 + 8
      const y = (maxY - position[1]) * 10 + 8
      return x.toFixed(3) + ',' + y.toFixed(3)
    }).join(' '),
  }))
  return {
    status: 'ready',
    svg: result.document.svg,
    width: result.document.widthMm,
    height: result.document.heightMm,
    facePolygons,
  }
}

/** Mounts a safe, read-only SVG preview generated exclusively from canonical core geometry. */
export function mountNetPreviewWorkspace(
  container: HTMLElement,
  initialSolid: PolyhedronDefinition,
): { setSolid(solid: PolyhedronDefinition): void } {
  const panel = document.createElement('section')
  panel.className = 'pf-net-preview'
  panel.setAttribute('aria-label', '2D net preview')

  const header = document.createElement('header')
  header.className = 'pf-net-preview__header'
  const heading = document.createElement('h2')
  heading.textContent = '2D Net Preview'
  const controls = document.createElement('div')
  controls.className = 'pf-net-preview__controls'

  const status = document.createElement('p')
  status.className = 'pf-net-preview__status'
  status.setAttribute('role', 'status')
  const viewport = document.createElement('div')
  viewport.className = 'pf-net-preview__viewport'
  viewport.setAttribute('aria-label', 'Generated 2D net. Drag to pan and use the mouse wheel to zoom.')
  const zoomOut = document.createElement('button')
  const zoomIn = document.createElement('button')
  const fit = document.createElement('button')
  zoomOut.type = zoomIn.type = fit.type = 'button'
  zoomOut.textContent = '−'
  zoomIn.textContent = '+'
  fit.textContent = 'Fit'
  zoomOut.setAttribute('aria-label', 'Zoom out')
  zoomIn.setAttribute('aria-label', 'Zoom in')
  fit.setAttribute('aria-label', 'Fit net to view')
  controls.append(zoomOut, zoomIn, fit)
  header.append(heading, controls)
  panel.append(header, status, viewport)
  container.replaceChildren(panel)

  let activeSolid = initialSolid
  let viewBox: NetPreviewViewBox | null = null
  let fitViewBox: NetPreviewViewBox | null = null
  let svg: SVGSVGElement | null = null
  let selectedFaceIndex: number | null = null
  let drag: { pointerId: number; x: number; y: number; start: NetPreviewViewBox } | null = null

  function applyViewBox(): void {
    if (svg && viewBox) {
      svg.setAttribute('viewBox', [viewBox.x, viewBox.y, viewBox.width, viewBox.height].join(' '))
    }
  }

  function zoomAtCenter(factor: number): void {
    if (!viewBox || !svg) return
    const bounds = svg.getBoundingClientRect()
    if (bounds.width <= 0 || bounds.height <= 0) return
    const next = zoomNetPreviewAtPointer(
      viewBox,
      { left: bounds.left, top: bounds.top, width: bounds.width, height: bounds.height },
      { x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 },
      factor,
    )
    viewBox = next
    applyViewBox()
  }

  function render(): void {
    const model = buildNetPreviewState(activeSolid)
    viewport.replaceChildren()
    svg = null
    viewBox = null
    fitViewBox = null
    if (model.status !== 'ready') {
      status.dataset.tone = model.status === 'unsupported' ? 'error' : 'warning'
      status.textContent = model.message
      return
    }

    status.dataset.tone = 'ready'
    selectedFaceIndex = null
    status.textContent = activeSolid.name + ' · dimensioned SVG preview · select a face to inspect it'
    viewport.innerHTML = model.svg
    svg = viewport.querySelector('svg')
    if (!svg) {
      status.dataset.tone = 'error'
      status.textContent = 'The generated SVG could not be displayed.'
      return
    }
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet')
    svg.setAttribute('width', '100%')
    svg.setAttribute('height', '100%')
    svg.style.display = 'block'
    svg.style.touchAction = 'none'
    fitViewBox = { x: 0, y: 0, width: model.width, height: model.height }
    viewBox = { ...fitViewBox }
    applyViewBox()

    const faceLayer = document.createElementNS('http://www.w3.org/2000/svg', 'g')
    faceLayer.setAttribute('data-net-face-overlays', 'true')
    for (const face of model.facePolygons) {
      const polygon = document.createElementNS('http://www.w3.org/2000/svg', 'polygon')
      polygon.setAttribute('points', face.points)
      polygon.setAttribute('data-face-index', String(face.faceIndex))
      polygon.setAttribute('fill', 'transparent')
      polygon.setAttribute('stroke', 'transparent')
      polygon.setAttribute('stroke-width', '0.8')
      polygon.setAttribute('pointer-events', 'all')
      polygon.setAttribute('role', 'button')
      polygon.setAttribute('tabindex', '0')
      polygon.setAttribute('aria-label', 'Select face ' + (face.faceIndex + 1))
      polygon.setAttribute('aria-pressed', 'false')
      polygon.style.cursor = 'pointer'

      const selectFace = () => {
        selectedFaceIndex = face.faceIndex
        for (const candidate of faceLayer.querySelectorAll<SVGPolygonElement>('[data-face-index]')) {
          const selected = Number(candidate.dataset.faceIndex) === selectedFaceIndex
          candidate.setAttribute('fill', selected ? '#14b8a6' : 'transparent')
          candidate.setAttribute('fill-opacity', selected ? '0.2' : '0')
          candidate.setAttribute('stroke', selected ? '#0f766e' : 'transparent')
          candidate.setAttribute('aria-pressed', String(selected))
        }
        status.textContent = activeSolid.name + ' · Face ' + (face.faceIndex + 1) + ' selected'
      }
      polygon.addEventListener('click', selectFace)
      polygon.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return
        event.preventDefault()
        selectFace()
      })
      faceLayer.append(polygon)
    }
    svg.append(faceLayer)
  }

  zoomOut.addEventListener('click', () => zoomAtCenter(1.2))
  zoomIn.addEventListener('click', () => zoomAtCenter(0.8333333333))
  fit.addEventListener('click', () => {
    if (!fitViewBox) return
    viewBox = { ...fitViewBox }
    applyViewBox()
  })

  viewport.addEventListener('pointerdown', (event) => {
    if (!svg || !viewBox || (event.pointerType === 'mouse' && event.button !== 0)) return
    if ((event.target as Element).closest('[data-face-index]')) return
    drag = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, start: { ...viewBox } }
    viewport.setPointerCapture(event.pointerId)
  })
  viewport.addEventListener('pointermove', (event) => {
    if (!drag || drag.pointerId !== event.pointerId || !svg) return
    const bounds = svg.getBoundingClientRect()
    if (bounds.width <= 0 || bounds.height <= 0) return
    viewBox = panNetPreviewByPixels(
      drag.start,
      { left: bounds.left, top: bounds.top, width: bounds.width, height: bounds.height },
      event.clientX - drag.x,
      event.clientY - drag.y,
    )
    applyViewBox()
  })
  const finishDrag = (event: PointerEvent) => {
    if (!drag || drag.pointerId !== event.pointerId) return
    drag = null
    if (viewport.hasPointerCapture(event.pointerId)) viewport.releasePointerCapture(event.pointerId)
  }
  viewport.addEventListener('pointerup', finishDrag)
  viewport.addEventListener('pointercancel', finishDrag)
  viewport.addEventListener('wheel', (event) => {
    if (!svg || !viewBox) return
    const bounds = svg.getBoundingClientRect()
    if (bounds.width <= 0 || bounds.height <= 0) return
    event.preventDefault()
    const factor = event.deltaY < 0 ? 0.88 : 1.1363636364
    try {
      viewBox = zoomNetPreviewAtPointer(
        viewBox,
        { left: bounds.left, top: bounds.top, width: bounds.width, height: bounds.height },
        { x: event.clientX, y: event.clientY },
        factor,
      )
      applyViewBox()
    } catch {
      // Ignore wheel events in letterbox space.
    }
  }, { passive: false })

  render()
  return {
    setSolid(solid) {
      if (activeSolid.id === solid.id) return
      activeSolid = solid
      render()
    },
  }
}
