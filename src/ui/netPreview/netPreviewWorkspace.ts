import { exportNetSvg, type SvgNetExportResult } from '../../core/export/netSvg'
import {
  generateGlueTabs,
  type GlueTab,
  type GlueTabGenerationResult,
} from '../../core/nets/glueTabs'
import {
  unfoldPolyhedron,
  type UnfoldedPolyhedron,
  type UnfoldPolyhedronResult,
  type Vector2Tuple,
} from '../../core/nets/unfoldPolyhedron'
import type { PolyhedronDefinition } from '../../core/polyhedra/platonicSolids'
import {
  panNetPreviewByPixels,
  zoomNetPreviewAtPointer,
  type NetPreviewViewBox,
} from './viewBox'

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg'

export interface NetPreviewController {
  setSolid(solid: PolyhedronDefinition): void
  setSelectedFace(faceIndex: number | null): void
  setActive(active: boolean): void
}

interface DragState {
  readonly pointerId: number
  readonly startX: number
  readonly startY: number
  readonly startViewBox: NetPreviewViewBox
  readonly faceIndex: number | null
  moved: boolean
}

function svgNode<K extends keyof SVGElementTagNameMap>(tag: K): SVGElementTagNameMap[K] {
  return document.createElementNS(SVG_NAMESPACE, tag)
}

function edgeKey(first: number, second: number): string {
  return first < second ? `${first}:${second}` : `${second}:${first}`
}

function pointList(points: readonly Vector2Tuple[]): string {
  return points.map((point) => `${point[0].toFixed(5)},${point[1].toFixed(5)}`).join(' ')
}

function setLine(
  group: SVGGElement,
  first: Vector2Tuple,
  second: Vector2Tuple,
  className: string,
  edge?: string,
): void {
  const line = svgNode('line')
  line.setAttribute('x1', String(first[0]))
  line.setAttribute('y1', String(first[1]))
  line.setAttribute('x2', String(second[0]))
  line.setAttribute('y2', String(second[1]))
  line.setAttribute('class', className)
  if (edge) line.setAttribute('data-edge', edge)
  group.appendChild(line)
}

function polygonCenter(points: readonly Vector2Tuple[]): Vector2Tuple {
  const total = points.reduce(
    (sum, point) => [sum[0] + point[0], sum[1] + point[1]] as Vector2Tuple,
    [0, 0] as Vector2Tuple,
  )
  return [total[0] / points.length, total[1] / points.length]
}

function calculateNetViewBox(
  net: UnfoldedPolyhedron,
  tabs: readonly GlueTab[] = [],
  paddingRatio = 0.12,
): NetPreviewViewBox {
  const points: Vector2Tuple[] = []
  for (const face of net.faces) {
    for (const vertex of face.vertices) points.push(vertex.position)
  }
  for (const tab of tabs) points.push(...tab.outline)

  if (points.length === 0) {
    return { x: -1, y: -1, width: 2, height: 2 }
  }

  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const [x, y] of points) {
    minX = Math.min(minX, x)
    minY = Math.min(minY, y)
    maxX = Math.max(maxX, x)
    maxY = Math.max(maxY, y)
  }

  const width = Math.max(maxX - minX, 0.001)
  const height = Math.max(maxY - minY, 0.001)
  const padX = width * paddingRatio
  const padY = height * paddingRatio

  return {
    x: minX - padX,
    y: minY - padY,
    width: width + padX * 2,
    height: height + padY * 2,
  }
}

/**
 * Mount an interactive SVG net preview that consumes only canonical
 * unfolding and glue-tab results. Does not read Three.js scene objects.
 */
export function mountNetPreviewWorkspace(
  container: HTMLElement,
  initialSolid: PolyhedronDefinition,
  onFaceSelectionChange: (faceIndex: number | null) => void,
): NetPreviewController {
  const panel = document.createElement('section')
  panel.className = 'pf-net-preview'
  panel.setAttribute('aria-label', '2D net preview')

  const header = document.createElement('div')
  header.className = 'pf-net-preview__header'

  const title = document.createElement('h2')
  title.className = 'pf-net-preview__title'
  title.textContent = '2D net'

  const toolbar = document.createElement('div')
  toolbar.className = 'pf-net-preview__toolbar'

  const zoomLabel = document.createElement('output')
  zoomLabel.className = 'pf-net-preview__zoom'
  zoomLabel.setAttribute('aria-live', 'polite')
  zoomLabel.textContent = '100%'

  function makeButton(label: string, name: string, action: () => void): HTMLButtonElement {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'pf-net-preview__button'
    button.textContent = label
    button.setAttribute('aria-label', name)
    button.addEventListener('click', action)
    return button
  }

  const viewport = document.createElement('div')
  viewport.className = 'pf-net-preview__viewport'

  const svg = svgNode('svg')
  svg.classList.add('pf-net-preview__svg')
  svg.setAttribute('role', 'img')
  svg.setAttribute('aria-label', 'Interactive 2D net preview')
  svg.setAttribute('preserveAspectRatio', 'xMidYMid meet')
  svg.setAttribute('tabindex', '0')
  viewport.appendChild(svg)

  const status = document.createElement('p')
  status.className = 'pf-net-preview__status'
  status.setAttribute('role', 'status')
  status.setAttribute('aria-live', 'polite')

  const emptyState = document.createElement('div')
  emptyState.className = 'pf-net-preview__empty'
  emptyState.hidden = true
  emptyState.setAttribute('role', 'status')

  let activeSolid = initialSolid
  let unfolding: UnfoldPolyhedronResult
  let net: UnfoldedPolyhedron | null = null
  let tabResult: GlueTabGenerationResult | null = null
  let tabs: readonly GlueTab[] = []
  let selectedFace: number | null = null
  let fitViewBox: NetPreviewViewBox | null = null
  let viewBox: NetPreviewViewBox | null = null
  let drag: DragState | null = null
  let isActive = true

  function updateViewBox(): void {
    if (!viewBox) return
    svg.setAttribute(
      'viewBox',
      `${viewBox.x.toFixed(5)} ${viewBox.y.toFixed(5)} ${viewBox.width.toFixed(5)} ${viewBox.height.toFixed(5)}`,
    )
    if (fitViewBox) {
      const scale = fitViewBox.width / viewBox.width
      zoomLabel.textContent = `${Math.round(scale * 100)}%`
    }
  }

  function setStatus(message: string, tone: 'normal' | 'warning' | 'error' = 'normal'): void {
    status.textContent = message
    status.dataset.tone = tone
  }

  function updateExportAvailability(): void {
    exportButton.disabled = unfolding?.status !== 'success' || tabResult?.status !== 'success'
  }

  function selectFace(faceIndex: number | null): void {
    const next =
      faceIndex !== null &&
      Number.isInteger(faceIndex) &&
      net?.faces.some((face) => face.sourceFaceIndex === faceIndex)
        ? faceIndex
        : null
    if (selectedFace === next) return
    selectedFace = next
    renderNet()
    onFaceSelectionChange(selectedFace)
  }

  function renderNet(): void {
    svg.replaceChildren()
    if (!net) {
      svg.style.display = 'none'
      emptyState.hidden = false
      return
    }
    svg.style.display = ''
    emptyState.hidden = true

    const faceGroup = svgNode('g')
    faceGroup.setAttribute('class', 'pf-net-faces')
    for (const face of net.faces) {
      const polygon = svgNode('polygon')
      polygon.setAttribute('points', pointList(face.vertices.map((v) => v.position)))
      polygon.setAttribute(
        'class',
        selectedFace === face.sourceFaceIndex ? 'pf-net-face pf-net-face--selected' : 'pf-net-face',
      )
      polygon.setAttribute('data-face-index', String(face.sourceFaceIndex))
      polygon.setAttribute('role', 'button')
      polygon.setAttribute('tabindex', '0')
      polygon.setAttribute(
        'aria-label',
        `Select face ${face.sourceFaceIndex + 1} of ${activeSolid.name}`,
      )
      polygon.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          selectFace(face.sourceFaceIndex)
        }
      })
      faceGroup.appendChild(polygon)
    }
    svg.appendChild(faceGroup)

    if (tabResult && tabResult.status !== 'unsupported') {
      const tabGroup = svgNode('g')
      tabGroup.setAttribute('class', 'pf-net-tabs')
      for (const tab of tabs) {
        const tabPolygon = svgNode('polygon')
        tabPolygon.setAttribute('points', pointList(tab.outline))
        tabPolygon.setAttribute('class', 'pf-net-tab')
        tabPolygon.setAttribute('stroke', 'none')
        tabGroup.appendChild(tabPolygon)
        setLine(tabGroup, tab.outline[1], tab.outline[2], 'pf-net-cut-line')
        setLine(tabGroup, tab.outline[2], tab.outline[3], 'pf-net-cut-line')
        setLine(tabGroup, tab.outline[3], tab.outline[0], 'pf-net-cut-line')
        setLine(tabGroup, tab.outline[0], tab.outline[1], 'pf-net-tab-base')
      }
      svg.appendChild(tabGroup)
    }

    const hingeKeys = new Set(net.hinges.map((hinge) => edgeKey(hinge.edge[0], hinge.edge[1])))
    const lineGroup = svgNode('g')
    lineGroup.setAttribute('class', 'pf-net-lines')
    const drawnHinges = new Set<string>()
    for (const face of net.faces) {
      for (let index = 0; index < face.vertices.length; index += 1) {
        const first = face.vertices[index]
        const second = face.vertices[(index + 1) % face.vertices.length]
        const key = edgeKey(first.sourceVertexIndex, second.sourceVertexIndex)
        if (hingeKeys.has(key)) {
          if (drawnHinges.has(key)) continue
          drawnHinges.add(key)
          setLine(lineGroup, first.position, second.position, 'pf-net-fold-line', key)
        } else {
          setLine(lineGroup, first.position, second.position, 'pf-net-cut-line', key)
        }
      }
    }
    svg.appendChild(lineGroup)

    const labelGroup = svgNode('g')
    labelGroup.setAttribute('class', 'pf-net-labels')
    for (const face of net.faces) {
      const center = polygonCenter(face.vertices.map((v) => v.position))
      const label = svgNode('text')
      label.setAttribute('x', String(center[0]))
      label.setAttribute('y', String(center[1]))
      label.setAttribute('class', 'pf-net-face-label')
      label.setAttribute('text-anchor', 'middle')
      label.setAttribute('dominant-baseline', 'central')
      label.setAttribute('font-size', '0.16')
      label.setAttribute('aria-hidden', 'true')
      label.textContent = `F${face.sourceFaceIndex + 1}`
      labelGroup.appendChild(label)
    }
    svg.appendChild(labelGroup)

    updateViewBox()
  }

  function zoomAt(anchor: { x: number; y: number }, factor: number): void {
    if (!viewBox) return
    const bounds = svg.getBoundingClientRect()
    if (bounds.width <= 0 || bounds.height <= 0) return
    try {
      const next = zoomNetPreviewAtPointer(
        viewBox,
        { left: bounds.left, top: bounds.top, width: bounds.width, height: bounds.height },
        { x: anchor.x, y: anchor.y },
        factor,
      )
      if (fitViewBox) {
        const scale = fitViewBox.width / next.width
        if (scale < 0.15 || scale > 12) return
      }
      viewBox = next
      updateViewBox()
    } catch {
      // Pointer outside content or invalid factor; ignore.
    }
  }

  function zoomAtCenter(factor: number): void {
    if (!viewBox) return
    const bounds = svg.getBoundingClientRect()
    if (bounds.width <= 0 || bounds.height <= 0) return
    zoomAt(
      { x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 },
      factor,
    )
  }

  function fitToView(): void {
    if (!fitViewBox) return
    viewBox = { ...fitViewBox }
    updateViewBox()
  }

  const zoomOutButton = makeButton('−', 'Zoom out', () => zoomAtCenter(1.25))
  const zoomInButton = makeButton('+', 'Zoom in', () => zoomAtCenter(0.8))
  const fitButton = makeButton('Fit', 'Fit net to view', fitToView)
  const exportButton = makeButton('SVG', 'Download dimensioned SVG template', () => {
    if (!net || unfolding.status !== 'success' || tabResult?.status !== 'success') return
    const result: SvgNetExportResult = exportNetSvg(net, tabResult, {
      scaleMmPerUnit: 10,
      marginMm: 8,
      title: `${activeSolid.name} 2D net`,
    })
    if (result.status !== 'success') {
      setStatus(`SVG export unavailable: ${result.reason}`, 'warning')
      return
    }
    const blob = new Blob([result.document.svg], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${activeSolid.id}-net.svg`
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 800)
  })

  toolbar.append(zoomOutButton, zoomLabel, zoomInButton, fitButton, exportButton)
  header.append(title, toolbar)
  panel.append(header, status, viewport, emptyState)
  container.replaceChildren(panel)

  function recalculate(): void {
    unfolding = unfoldPolyhedron(activeSolid)
    net = unfolding.status === 'unsupported' ? null : unfolding.net
    tabResult = null
    tabs = []
    selectedFace = null

    if (unfolding.status === 'unsupported') {
      setStatus('2D preview unavailable for this solid.', 'error')
      emptyState.textContent = `Unfolding unsupported: ${unfolding.reason}`
      fitViewBox = null
      viewBox = null
    } else {
      const unfoldedNet = unfolding.net
      if (unfolding.status === 'success') {
        tabResult = generateGlueTabs(unfoldedNet)
        if (tabResult.status !== 'unsupported') tabs = tabResult.tabs
      }

      if (unfolding.status === 'overlap') {
        setStatus(
          `Overlapping faces detected (${unfolding.overlaps.length} pair(s)). Preview only; SVG export is disabled.`,
          'warning',
        )
        emptyState.textContent = ''
        fitViewBox = calculateNetViewBox(unfoldedNet)
        viewBox = { ...fitViewBox }
      } else if (tabResult?.status === 'collision') {
        setStatus(
          `Glue-tab collisions detected (${tabResult.collisions.length}). SVG export is disabled.`,
          'warning',
        )
        emptyState.textContent = ''
        fitViewBox = calculateNetViewBox(unfoldedNet, tabs)
        viewBox = { ...fitViewBox }
      } else if (tabResult?.status === 'unsupported') {
        setStatus(`Glue tabs unavailable: ${tabResult.reason}. SVG export is disabled.`, 'warning')
        emptyState.textContent = ''
        fitViewBox = calculateNetViewBox(unfoldedNet)
        viewBox = { ...fitViewBox }
      } else {
        setStatus(`${activeSolid.name} · ${unfoldedNet.faces.length} faces · ${tabs.length} glue tabs`)
        emptyState.textContent = ''
        fitViewBox = calculateNetViewBox(unfoldedNet, tabs)
        viewBox = { ...fitViewBox }
      }
    }

    updateExportAvailability()
    renderNet()
    onFaceSelectionChange(null)
  }

  function getFaceIndex(target: EventTarget | null): number | null {
    if (!(target instanceof Element)) return null
    const face = target.closest('[data-face-index]')
    if (!face) return null
    const value = Number(face.getAttribute('data-face-index'))
    return Number.isInteger(value) ? value : null
  }

  svg.addEventListener('pointerdown', (event) => {
    if (!isActive || !viewBox || (event.pointerType === 'mouse' && event.button !== 0)) return
    drag = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startViewBox: { ...viewBox },
      faceIndex: getFaceIndex(event.target),
      moved: false,
    }
    svg.setPointerCapture(event.pointerId)
  })

  svg.addEventListener('pointermove', (event) => {
    if (!drag || drag.pointerId !== event.pointerId || !viewBox) return
    const deltaX = event.clientX - drag.startX
    const deltaY = event.clientY - drag.startY
    if (Math.hypot(deltaX, deltaY) > 4) drag.moved = true
    if (!drag.moved) return
    const bounds = svg.getBoundingClientRect()
    if (bounds.width <= 0 || bounds.height <= 0) return
    viewBox = panNetPreviewByPixels(
      drag.startViewBox,
      { left: bounds.left, top: bounds.top, width: bounds.width, height: bounds.height },
      deltaX,
      deltaY,
    )
    updateViewBox()
  })

  function finishPointer(event: PointerEvent): void {
    if (!drag || drag.pointerId !== event.pointerId) return
    const finished = drag
    drag = null
    if (!finished.moved && finished.faceIndex !== null) selectFace(finished.faceIndex)
    if (svg.hasPointerCapture(event.pointerId)) svg.releasePointerCapture(event.pointerId)
  }

  svg.addEventListener('pointerup', finishPointer)
  svg.addEventListener('pointercancel', (event) => {
    if (drag?.pointerId === event.pointerId) drag = null
  })

  svg.addEventListener(
    'wheel',
    (event) => {
      if (!isActive || !viewBox) return
      event.preventDefault()
      const bounds = svg.getBoundingClientRect()
      if (bounds.width <= 0 || bounds.height <= 0) return
      zoomAt({ x: event.clientX, y: event.clientY }, event.deltaY < 0 ? 0.85 : 1.18)
    },
    { passive: false },
  )

  recalculate()

  return {
    setSolid(solid: PolyhedronDefinition): void {
      if (activeSolid.id === solid.id) return
      activeSolid = solid
      recalculate()
    },
    setSelectedFace(faceIndex: number | null): void {
      const next =
        faceIndex !== null &&
        Number.isInteger(faceIndex) &&
        net?.faces.some((face) => face.sourceFaceIndex === faceIndex)
          ? faceIndex
          : null
      if (selectedFace === next) return
      selectedFace = next
      renderNet()
    },
    setActive(active: boolean): void {
      isActive = active
      panel.hidden = !active
    },
  }
}
