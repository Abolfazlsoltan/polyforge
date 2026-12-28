import { exportNetSvg, type SvgNetExportResult } from '../core/export/netSvg'
import {
  generateGlueTabs,
  type GlueTab,
  type GlueTabGenerationResult,
} from '../core/nets/glueTabs'
import {
  unfoldPolyhedron,
  type UnfoldedPolyhedron,
  type UnfoldPolyhedronResult,
  type Vector2Tuple,
} from '../core/nets/unfoldPolyhedron'
import type { PolyhedronDefinition } from '../core/polyhedra/platonicSolids'
import {
  calculateNetViewBox,
  panNetViewBox,
  zoomNetViewBox,
  type NetViewBox,
} from './netPreviewGeometry'

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg'

export interface NetPreviewController {
  setSolid(solid: PolyhedronDefinition): void
  setSelectedFace(faceIndex: number | null): void
}

interface DragState {
  readonly pointerId: number
  readonly startX: number
  readonly startY: number
  readonly startViewBox: NetViewBox
  readonly faceIndex: number | null
  moved: boolean
}

function svgNode<K extends keyof SVGElementTagNameMap>(tag: K): SVGElementTagNameMap[K] {
  return document.createElementNS(SVG_NAMESPACE, tag)
}

function edgeKey(first: number, second: number): string {
  return first < second ? first + ':' + second : second + ':' + first
}

function pointList(points: readonly Vector2Tuple[]): string {
  return points.map((point) => point[0].toFixed(5) + ',' + point[1].toFixed(5)).join(' ')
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
    (sum, point) => [sum[0] + point[0], sum[1] + point[1]] as [number, number],
    [0, 0],
  )
  return [total[0] / points.length, total[1] / points.length]
}

/**
 * Mount an interactive SVG preview backed only by the canonical unfolding and
 * glue-tab APIs. It does not inspect or derive geometry from the Three.js scene.
 */
export function mountNetPreview(
  container: HTMLElement,
  initialSolid: PolyhedronDefinition,
  onFaceSelectionChange: (faceIndex: number | null) => void,
): NetPreviewController {
  const panel = document.createElement('section')
  panel.className = 'pf-net-preview__panel'

  const header = document.createElement('div')
  header.className = 'pf-net-preview__header'
  const titleCopy = document.createElement('div')
  titleCopy.className = 'pf-net-preview__title-copy'
  const title = document.createElement('h2')
  title.textContent = '2D net'
  const subtitle = document.createElement('p')
  subtitle.textContent = 'Unfolded faces · fabrication layout'
  titleCopy.append(title, subtitle)

  const toolbar = document.createElement('div')
  toolbar.className = 'pf-net-preview__toolbar'
  const zoomLabel = document.createElement('output')
  zoomLabel.className = 'pf-net-preview__zoom'
  zoomLabel.setAttribute('aria-live', 'polite')
  zoomLabel.textContent = '100%'

  function makeButton(label: string, accessibleName: string, action: () => void): HTMLButtonElement {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'pf-net-preview__button'
    button.textContent = label
    button.setAttribute('aria-label', accessibleName)
    button.title = accessibleName
    button.addEventListener('click', action)
    return button
  }

  const viewport = document.createElement('div')
  viewport.className = 'pf-net-preview__viewport'
  const svg = svgNode('svg')
  svg.classList.add('pf-net-preview__svg')
  svg.setAttribute('role', 'group')
  svg.setAttribute('aria-label', 'Interactive 2D net. Select a face, drag to pan, and use the wheel or zoom controls.')
  svg.setAttribute('preserveAspectRatio', 'xMidYMid meet')
  svg.setAttribute('tabindex', '0')
  viewport.appendChild(svg)

  const emptyState = document.createElement('div')
  emptyState.className = 'pf-net-preview__empty'
  emptyState.hidden = true
  emptyState.setAttribute('role', 'status')

  const state = document.createElement('p')
  state.className = 'pf-net-preview__state'
  state.setAttribute('role', 'status')
  state.setAttribute('aria-live', 'polite')

  const legend = document.createElement('div')
  legend.className = 'pf-net-preview__legend'
  const legendItems: readonly [string, string][] = [
    ['pf-net-preview__legend-swatch--face', 'Face'],
    ['pf-net-preview__legend-swatch--cut', 'Cut edge'],
    ['pf-net-preview__legend-swatch--fold', 'Fold / hinge'],
    ['pf-net-preview__legend-swatch--tab', 'Glue tab'],
  ]
  for (const [swatchClass, label] of legendItems) {
    const item = document.createElement('span')
    item.className = 'pf-net-preview__legend-item'
    const swatch = document.createElement('i')
    swatch.className = 'pf-net-preview__legend-swatch ' + swatchClass
    swatch.setAttribute('aria-hidden', 'true')
    const text = document.createElement('span')
    text.textContent = label
    item.append(swatch, text)
    legend.appendChild(item)
  }

  let activeSolid = initialSolid
  let unfolding: UnfoldPolyhedronResult
  let net: UnfoldedPolyhedron | null = null
  let tabResult: GlueTabGenerationResult | null = null
  let tabs: readonly GlueTab[] = []
  let selectedFace: number | null = null
  let fitViewBox: NetViewBox | null = null
  let viewBox: NetViewBox | null = null
  let drag: DragState | null = null

  function updateViewBox(): void {
    if (!viewBox) return
    svg.setAttribute(
      'viewBox',
      [viewBox.x, viewBox.y, viewBox.width, viewBox.height]
        .map((value) => value.toFixed(5))
        .join(' '),
    )
    if (fitViewBox) {
      zoomLabel.textContent = Math.round((fitViewBox.width / viewBox.width) * 100) + '%'
    }
  }

  function updateExportAvailability(): void {
    exportButton.disabled = unfolding.status !== 'success' || tabResult?.status !== 'success'
  }

  function selectFace(faceIndex: number | null): void {
    const next = faceIndex !== null &&
      Number.isInteger(faceIndex) &&
      net?.faces.some((face) => face.sourceFaceIndex === faceIndex)
      ? faceIndex
      : null
    if (selectedFace === next) return
    selectedFace = next
    renderNet()
    onFaceSelectionChange(selectedFace)
  }

  function drawFaceLabels(group: SVGGElement): void {
    if (!net) return
    for (const face of net.faces) {
      const center = polygonCenter(face.vertices.map((vertex) => vertex.position))
      const label = svgNode('text')
      label.setAttribute('x', String(center[0]))
      label.setAttribute('y', String(center[1]))
      label.setAttribute('class', 'pf-net-face-label')
      label.setAttribute('text-anchor', 'middle')
      label.setAttribute('dominant-baseline', 'central')
      label.setAttribute('font-size', '0.18')
      label.setAttribute('aria-hidden', 'true')
      label.textContent = 'F' + String(face.sourceFaceIndex + 1)
      group.appendChild(label)
    }
  }

  function renderNet(): void {
    svg.replaceChildren()
    if (!net) {
      svg.style.display = 'none'
      emptyState.hidden = false
      return
    }
    svg.style.display = 'block'
    emptyState.hidden = true
    svg.setAttribute(
      'aria-label',
      activeSolid.name + ' unfolded 2D net. Select a face, drag to pan, and use the wheel or zoom controls.',
    )

    const faceGroup = svgNode('g')
    faceGroup.setAttribute('class', 'pf-net-faces')
    for (const face of net.faces) {
      const polygon = svgNode('polygon')
      polygon.setAttribute('points', pointList(face.vertices.map((vertex) => vertex.position)))
      polygon.setAttribute(
        'class',
        selectedFace === face.sourceFaceIndex ? 'pf-net-face pf-net-face--selected' : 'pf-net-face',
      )
      polygon.setAttribute('data-face-index', String(face.sourceFaceIndex))
      polygon.setAttribute('role', 'button')
      polygon.setAttribute('tabindex', '0')
      polygon.setAttribute('aria-pressed', selectedFace === face.sourceFaceIndex ? 'true' : 'false')
      polygon.setAttribute(
        'aria-label',
        'Select face ' + String(face.sourceFaceIndex + 1) + ' of ' + activeSolid.name,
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
        tabPolygon.setAttribute(
          'aria-label',
          'Glue tab for edge ' + tab.sourceEdge[0] + ' to ' + tab.sourceEdge[1],
        )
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
    drawFaceLabels(labelGroup)
    svg.appendChild(labelGroup)
    updateViewBox()
  }

  function zoomAt(anchor: { x: number; y: number }, factor: number): void {
    if (!viewBox) return
    const next = zoomNetViewBox(viewBox, anchor, factor)
    if (fitViewBox) {
      const scale = fitViewBox.width / next.width
      if (scale < 0.2 || scale > 8) return
    }
    viewBox = next
    updateViewBox()
  }

  function zoomAtCenter(factor: number): void {
    if (!viewBox) return
    zoomAt(
      { x: viewBox.x + viewBox.width / 2, y: viewBox.y + viewBox.height / 2 },
      factor,
    )
  }

  function fitToView(): void {
    if (!fitViewBox) return
    viewBox = { ...fitViewBox }
    updateViewBox()
  }

  const zoomOutButton = makeButton('−', 'Zoom out', () => zoomAtCenter(1.2))
  const zoomInButton = makeButton('+', 'Zoom in', () => zoomAtCenter(0.8333333333))
  const fitButton = makeButton('Fit', 'Fit net to view', fitToView)
  const exportButton = makeButton('SVG', 'Download SVG cutting and folding template', () => {
    if (!net || unfolding.status !== 'success' || tabResult?.status !== 'success') return
    const result: SvgNetExportResult = exportNetSvg(net, tabResult, {
      scaleMmPerUnit: 10,
      marginMm: 8,
      title: activeSolid.name + ' 2D net',
    })
    if (result.status !== 'success') {
      state.dataset.tone = 'warning'
      state.textContent = 'SVG export unavailable: ' + result.reason
      return
    }
    const blob = new Blob([result.document.svg], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = activeSolid.id + '-net.svg'
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  })

  toolbar.append(zoomOutButton, zoomLabel, zoomInButton, fitButton, exportButton)
  header.append(titleCopy, toolbar)
  panel.append(header, state, viewport, emptyState, legend)
  container.replaceChildren(panel)

  function setStatus(message: string, tone: 'normal' | 'warning' | 'error' = 'normal'): void {
    state.textContent = message
    state.dataset.tone = tone
  }

  function recalculate(): void {
    unfolding = unfoldPolyhedron(activeSolid)
    net = unfolding.status === 'unsupported' ? null : unfolding.net
    tabResult = null
    tabs = []
    selectedFace = null

    if (unfolding.status === 'unsupported') {
      setStatus('2D preview unavailable for this solid.', 'error')
      emptyState.textContent = 'Unfolding unsupported: ' + unfolding.reason
      fitViewBox = null
      viewBox = null
    } else {
      const unfoldedNet = unfolding.net
      net = unfoldedNet

      if (unfolding.status === 'success') {
        tabResult = generateGlueTabs(unfoldedNet)
        if (tabResult.status !== 'unsupported') tabs = tabResult.tabs
      }

      if (unfolding.status === 'overlap') {
        setStatus(
          'Overlapping faces detected (' + unfolding.overlaps.length + ' pair(s)). Preview only; SVG export is disabled.',
          'warning',
        )
        emptyState.textContent = ''
        fitViewBox = calculateNetViewBox(unfoldedNet)
        viewBox = { ...fitViewBox }
      } else if (tabResult?.status === 'collision') {
        setStatus(
          'Glue-tab collisions detected (' + tabResult.collisions.length + '). SVG export is disabled.',
          'warning',
        )
        emptyState.textContent = ''
        fitViewBox = calculateNetViewBox(unfoldedNet, tabs)
        viewBox = { ...fitViewBox }
      } else if (tabResult?.status === 'unsupported') {
        setStatus('Glue tabs unavailable: ' + tabResult.reason + ' SVG export is disabled.', 'warning')
        emptyState.textContent = ''
        fitViewBox = calculateNetViewBox(unfoldedNet)
        viewBox = { ...fitViewBox }
      } else {
        setStatus(
          activeSolid.name + ' · ' + unfoldedNet.faces.length + ' faces · ' + tabs.length + ' glue tabs',
        )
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
    if (!viewBox || (event.pointerType === 'mouse' && event.button !== 0)) return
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
    viewBox = panNetViewBox(drag.startViewBox, deltaX, deltaY, bounds.width, bounds.height)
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
  svg.addEventListener('wheel', (event) => {
    if (!viewBox) return
    event.preventDefault()
    const bounds = svg.getBoundingClientRect()
    if (bounds.width <= 0 || bounds.height <= 0) return
    const anchor = {
      x: viewBox.x + ((event.clientX - bounds.left) / bounds.width) * viewBox.width,
      y: viewBox.y + ((event.clientY - bounds.top) / bounds.height) * viewBox.height,
    }
    zoomAt(anchor, event.deltaY < 0 ? 0.88 : 1.1363636364)
  }, { passive: false })

  recalculate()

  return {
    setSolid(solid: PolyhedronDefinition): void {
      if (activeSolid.id === solid.id) return
      activeSolid = solid
      recalculate()
    },
    setSelectedFace(faceIndex: number | null): void {
      const next = faceIndex !== null &&
        Number.isInteger(faceIndex) &&
        net?.faces.some((face) => face.sourceFaceIndex === faceIndex)
        ? faceIndex
        : null
      if (selectedFace === next) return
      selectedFace = next
      renderNet()
    },
  }
}
