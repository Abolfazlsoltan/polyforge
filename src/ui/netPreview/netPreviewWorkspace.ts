import { generateGlueTabs } from '../../core/nets/glueTabs'
import { unfoldPolyhedron, type UnfoldedPolyhedron, type Vector2Tuple } from '../../core/nets/unfoldPolyhedron'
import type { PolyhedronDefinition } from '../../core/polyhedra/platonicSolids'
import {
  getNetPreviewContentRect,
  panNetPreviewByPixels,
  type NetPreviewViewBox,
  zoomNetPreviewAtPointer,
} from './viewBox'

export interface NetPreviewWorkspace {
  setSolid(solid: PolyhedronDefinition): void
  setActive(active: boolean): void
  getStatus(): string
}

const STYLE_ID = 'polyforge-net-preview-styles'

function ensureStyles(): void {
  if (document.getElementById(STYLE_ID)) return
  const style = document.createElement('style')
  style.id = STYLE_ID
  style.textContent = `
    .pf-net-preview {
      position: absolute;
      inset: 0;
      display: flex;
      flex-direction: column;
      background: #0c1218;
      border-left: 1px solid rgba(220, 232, 245, 0.08);
      min-width: 0;
      min-height: 0;
    }
    .pf-net-preview[hidden] { display: none !important; }
    .pf-net-preview__toolbar {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 12px;
      border-bottom: 1px solid rgba(220, 232, 245, 0.08);
      background: rgba(8, 13, 19, 0.9);
      font-size: 12px;
    }
    .pf-net-preview__toolbar button {
      min-height: 28px;
      padding: 0 10px;
      border: 1px solid rgba(148, 163, 184, 0.25);
      border-radius: 6px;
      background: #111c27;
      color: #cbd5e1;
      font: inherit;
      font-size: 11px;
      cursor: pointer;
    }
    .pf-net-preview__toolbar button:focus-visible {
      outline: 2px solid #5eead4;
      outline-offset: 1px;
    }
    .pf-net-preview__status {
      margin-left: auto;
      color: #8190a1;
      font-size: 11px;
    }
    .pf-net-preview__canvas {
      flex: 1;
      min-height: 0;
      position: relative;
      overflow: hidden;
    }
    .pf-net-preview svg {
      width: 100%;
      height: 100%;
      display: block;
      background: #0b1016;
    }
    .pf-net-preview .face {
      fill: rgba(45, 212, 191, 0.08);
      stroke: none;
    }
    .pf-net-preview .cut {
      fill: none;
      stroke: #e2e8f0;
      stroke-width: 1.2;
      stroke-linecap: round;
    }
    .pf-net-preview .fold {
      fill: none;
      stroke: #60a5fa;
      stroke-width: 1;
      stroke-dasharray: 4 3;
    }
    .pf-net-preview .tab {
      fill: rgba(251, 191, 36, 0.12);
      stroke: #fbbf24;
      stroke-width: 0.8;
    }
    .pf-net-preview .label {
      fill: #99f6e4;
      font-size: 11px;
      font-weight: 600;
      text-anchor: middle;
      dominant-baseline: middle;
      pointer-events: none;
    }
    @media (min-width: 900px) {
      .pf-net-preview {
        left: auto;
        width: min(420px, 42vw);
        border-left: 1px solid rgba(220, 232, 245, 0.1);
      }
    }
  `
  document.head.appendChild(style)
}

function boundsOf(net: UnfoldedPolyhedron): NetPreviewViewBox {
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const face of net.faces) {
    for (const v of face.vertices) {
      minX = Math.min(minX, v.position[0])
      minY = Math.min(minY, v.position[1])
      maxX = Math.max(maxX, v.position[0])
      maxY = Math.max(maxY, v.position[1])
    }
  }
  const pad = Math.max(maxX - minX, maxY - minY) * 0.08 || 1
  return {
    x: minX - pad,
    y: minY - pad,
    width: maxX - minX + pad * 2,
    height: maxY - minY + pad * 2,
  }
}

function pointsAttr(points: readonly Vector2Tuple[]): string {
  return points.map((p) => p[0].toFixed(3) + ',' + p[1].toFixed(3)).join(' ')
}

export function mountNetPreviewWorkspace(host: HTMLElement): NetPreviewWorkspace {
  ensureStyles()
  host.classList.add('pf-net-preview')
  host.innerHTML = `
    <div class="pf-net-preview__toolbar">
      <button type="button" data-action="fit">Fit</button>
      <button type="button" data-action="zoom-in">+</button>
      <button type="button" data-action="zoom-out">−</button>
      <span class="pf-net-preview__status" data-role="status">No solid selected</span>
    </div>
    <div class="pf-net-preview__canvas">
      <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet" aria-label="2D net preview">
        <g data-role="content"></g>
      </svg>
    </div>
  `

  const svg = host.querySelector('svg') as SVGSVGElement
  const content = host.querySelector('[data-role="content"]') as SVGGElement
  const statusEl = host.querySelector('[data-role="status"]') as HTMLElement
  const canvas = host.querySelector('.pf-net-preview__canvas') as HTMLElement

  let currentViewBox: NetPreviewViewBox = { x: 0, y: 0, width: 100, height: 100 }
  let active = false
  let status = 'Net preview idle'

  function applyViewBox(): void {
    svg.setAttribute(
      'viewBox',
      `${currentViewBox.x} ${currentViewBox.y} ${currentViewBox.width} ${currentViewBox.height}`,
    )
  }

  function fit(): void {
    // Recomputed on next solid set; placeholder until solid is known.
  }

  function setStatus(text: string): void {
    status = text
    statusEl.textContent = text
  }

  function renderNet(net: UnfoldedPolyhedron, tabStatus: string): void {
    content.replaceChildren()
    currentViewBox = boundsOf(net)
    applyViewBox()

    const hinges = new Set(net.hinges.map((h) => (h.edge[0] < h.edge[1] ? h.edge[0] + ':' + h.edge[1] : h.edge[1] + ':' + h.edge[0])))

    for (const face of net.faces) {
      const poly = document.createElementNS('http://www.w3.org/2000/svg', 'polygon')
      poly.setAttribute('points', pointsAttr(face.vertices.map((v) => v.position)))
      poly.setAttribute('class', 'face')
      content.appendChild(poly)

      const cx = face.vertices.reduce((s, v) => s + v.position[0], 0) / face.vertices.length
      const cy = face.vertices.reduce((s, v) => s + v.position[1], 0) / face.vertices.length
      const label = document.createElementNS('http://www.w3.org/2000/svg', 'text')
      label.setAttribute('x', cx.toFixed(3))
      label.setAttribute('y', cy.toFixed(3))
      label.setAttribute('class', 'label')
      label.textContent = String(face.sourceFaceIndex)
      content.appendChild(label)

      for (let i = 0; i < face.vertices.length; i++) {
        const a = face.vertices[i]
        const b = face.vertices[(i + 1) % face.vertices.length]
        const key = a.sourceVertexIndex < b.sourceVertexIndex
          ? a.sourceVertexIndex + ':' + b.sourceVertexIndex
          : b.sourceVertexIndex + ':' + a.sourceVertexIndex
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'line')
        line.setAttribute('x1', a.position[0].toFixed(3))
        line.setAttribute('y1', a.position[1].toFixed(3))
        line.setAttribute('x2', b.position[0].toFixed(3))
        line.setAttribute('y2', b.position[1].toFixed(3))
        line.setAttribute('class', hinges.has(key) ? 'fold' : 'cut')
        content.appendChild(line)
      }
    }

    setStatus(tabStatus)
  }

  host.addEventListener('click', (ev) => {
    const target = (ev.target as HTMLElement).closest('button')
    if (!target) return
    const action = target.dataset.action
    if (action === 'fit') {
      // Fit is applied on solid change; re-apply current bounds if available.
      applyViewBox()
    } else if (action === 'zoom-in' || action === 'zoom-out') {
      const factor = action === 'zoom-in' ? 0.8 : 1.25
      const rect = svg.getBoundingClientRect()
      const center = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
      try {
        currentViewBox = zoomNetPreviewAtPointer(currentViewBox, {
          left: rect.left,
          top: rect.top,
          width: rect.width,
          height: rect.height,
        }, center, factor)
        applyViewBox()
      } catch {
        // Ignore zoom outside content.
      }
    }
  })

  let dragging = false
  let lastX = 0
  let lastY = 0

  svg.addEventListener('pointerdown', (ev) => {
    if (ev.button !== 0) return
    dragging = true
    lastX = ev.clientX
    lastY = ev.clientY
    svg.setPointerCapture(ev.pointerId)
  })

  svg.addEventListener('pointermove', (ev) => {
    if (!dragging) return
    const dx = ev.clientX - lastX
    const dy = ev.clientY - lastY
    lastX = ev.clientX
    lastY = ev.clientY
    const rect = svg.getBoundingClientRect()
    currentViewBox = panNetPreviewByPixels(currentViewBox, {
      left: rect.left,
      top: rect.top,
      width: rect.width,
      height: rect.height,
    }, dx, dy)
    applyViewBox()
  })

  svg.addEventListener('pointerup', () => { dragging = false })
  svg.addEventListener('pointercancel', () => { dragging = false })

  svg.addEventListener('wheel', (ev) => {
    ev.preventDefault()
    const factor = ev.deltaY > 0 ? 1.12 : 0.89
    const rect = svg.getBoundingClientRect()
    try {
      currentViewBox = zoomNetPreviewAtPointer(currentViewBox, {
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height,
      }, { x: ev.clientX, y: ev.clientY }, factor)
      applyViewBox()
    } catch {
      // Pointer outside content.
    }
  }, { passive: false })

  return {
    setSolid(solid) {
      const result = unfoldPolyhedron(solid)
      if (result.status === 'unsupported') {
        content.replaceChildren()
        setStatus('Unsupported: ' + result.reason)
        return
      }
      const tabs = generateGlueTabs(result.net)
      let tabText = 'Net ready'
      if (result.status === 'overlap') tabText = 'Overlap detected (' + result.overlaps.length + ')'
      else if (tabs.status === 'collision') tabText = 'Tab collisions (' + tabs.collisions.length + ')'
      else if (tabs.status === 'unsupported') tabText = 'Tabs unsupported'
      else tabText = 'Net + tabs ready'
      renderNet(result.net, tabText)
      if (tabs.status === 'success' || tabs.status === 'collision') {
        for (const tab of tabs.tabs) {
          const poly = document.createElementNS('http://www.w3.org/2000/svg', 'polygon')
          poly.setAttribute('points', pointsAttr(tab.outline))
          poly.setAttribute('class', 'tab')
          content.appendChild(poly)
        }
      }
    },
    setActive(value) {
      active = value
      host.hidden = !value
    },
    getStatus() {
      return status
    },
  }
}
