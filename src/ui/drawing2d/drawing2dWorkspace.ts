import {
  createCircle2,
  createLine2,
  createPoint2,
  createRegularPolygon2,
  createSegment2,
  createTriangle2,
} from '../../core/geometry2d/primitives'
import {
  angleBisectorRay2,
  intersectCircles2,
  intersectLineCircle2,
  intersectLines2,
  parallelLineThrough,
  perpendicularLineThrough,
} from '../../core/geometry2d/constructions'
import {
  createAngle2,
  createArc2,
  createRegularStarPolygon2,
  createSector2,
  measureAngle2,
  measureArc2,
  measureSector2,
  measureStarPolygon2,
  tangentLinesFromPoint2,
} from '../../core/geometry2d/advancedConstructions'
import {
  measureCircle2,
  measurePolygon2,
  measureTriangle2,
} from '../../core/geometry2d/measurements'
import {
  DEFAULT_GEOMETRY_TOLERANCE,
  type Point2,
} from '../../core/geometry2d/types'
import {
  canRedoHistory,
  canUndoHistory,
  createHistory,
  currentHistoryValue,
  pushHistory,
  redoHistory,
  undoHistory,
} from './history'
import {
  fitViewToPoints2D,
  matchViewAspect2D,
  panViewByPixels2D,
  pinchView2D,
  screenToWorld2D,
  snapPointToGrid2D,
  zoomViewAt2D,
  type ScreenPoint2D,
  type ViewBox2D,
} from './geometryView'
import {
  DRAWING_COLORS,
  type DrawingEntity,
  type DrawingTool,
  type WorkspaceColor,
} from './model'

const STYLE_ID = 'polyforge-drawing2d-styles'
const SVG_NS = 'http://www.w3.org/2000/svg'
const INITIAL_VIEW: ViewBox2D = { x: -12, y: -9, width: 24, height: 18 }

interface ActiveDrag {
  readonly pointerId: number
  readonly startClient: ScreenPoint2D
  readonly startWorld: Point2
  readonly startView: ViewBox2D
  readonly tool: DrawingTool
  readonly hitId: string | null
  endWorld: Point2
  moved: boolean
}

interface PinchGesture {
  readonly startView: ViewBox2D
  readonly startDistance: number
  readonly startAnchor: Point2
}

export interface Drawing2DWorkspaceController {
  setActive(active: boolean): void
  getStatus(): string
}

function ensureStyles(): void {
  if (document.getElementById(STYLE_ID)) return
  const style = document.createElement('style')
  style.id = STYLE_ID
  style.textContent = `
    .pf-drawing2d-host {
      position: absolute;
      inset: 0;
      min-width: 0;
      min-height: 0;
      overflow: hidden;
      background: #080f18;
    }
    .pf-drawing2d-host[hidden] { display: none; }
    .pf-draw2d {
      display: grid;
      grid-template-columns: 68px minmax(0, 1fr) 252px;
      width: 100%;
      height: 100%;
      min-width: 0;
      min-height: 0;
      color: #e5edf5;
      background:
        radial-gradient(ellipse at 48% 42%, rgba(19, 62, 74, 0.15), transparent 58%),
        #09111a;
      font-family: Inter, ui-sans-serif, system-ui, sans-serif;
    }
    .pf-draw2d__tools {
      display: flex;
      flex-direction: column;
      align-items: stretch;
      gap: 5px;
      padding: 10px 7px;
      border-right: 1px solid rgba(148, 163, 184, 0.12);
      background: rgba(10, 18, 27, 0.88);
      overflow-y: auto;
    }
    .pf-draw2d__tools-label {
      margin: 4px 0 5px;
      color: #627588;
      font-size: 9px;
      font-weight: 750;
      letter-spacing: 0.13em;
      text-align: center;
      text-transform: uppercase;
    }
    .pf-draw2d__tool {
      display: grid;
      min-height: 47px;
      place-items: center;
      gap: 2px;
      padding: 5px 2px;
      border: 1px solid transparent;
      border-radius: 9px;
      color: #91a2b5;
      background: transparent;
      font: inherit;
      font-size: 9px;
      cursor: pointer;
      touch-action: manipulation;
    }
    .pf-draw2d__tool-symbol {
      display: grid;
      width: 25px;
      height: 25px;
      place-items: center;
      color: #cbd9e7;
      font-size: 17px;
      font-weight: 650;
      line-height: 1;
    }
    .pf-draw2d__tool:hover {
      border-color: rgba(148, 163, 184, 0.18);
      color: #e5edf5;
      background: rgba(148, 163, 184, 0.06);
    }
    .pf-draw2d__tool[aria-pressed="true"] {
      border-color: rgba(45, 212, 191, 0.38);
      color: #99f6e4;
      background: rgba(45, 212, 191, 0.11);
      box-shadow: inset 0 0 0 1px rgba(45, 212, 191, 0.05);
    }
    .pf-draw2d__tool:focus-visible,
    .pf-draw2d__button:focus-visible,
    .pf-draw2d__swatch:focus-visible,
    .pf-draw2d__number:focus-visible,
    .pf-draw2d__check:focus-visible {
      outline: 2px solid #5eead4;
      outline-offset: 2px;
    }
    .pf-draw2d__main {
      display: grid;
      grid-template-rows: auto minmax(0, 1fr) auto;
      min-width: 0;
      min-height: 0;
      overflow: hidden;
    }
    .pf-draw2d__toolbar {
      display: flex;
      align-items: center;
      gap: 7px;
      flex-wrap: wrap;
      min-height: 48px;
      padding: 7px 12px;
      border-bottom: 1px solid rgba(148, 163, 184, 0.12);
      background: rgba(12, 21, 31, 0.86);
    }
    .pf-draw2d__toolbar-group {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding-right: 9px;
      border-right: 1px solid rgba(148, 163, 184, 0.13);
    }
    .pf-draw2d__toolbar-group:last-child { border-right: 0; }
    .pf-draw2d__button {
      display: inline-flex;
      min-width: 34px;
      min-height: 34px;
      align-items: center;
      justify-content: center;
      gap: 5px;
      padding: 0 9px;
      border: 1px solid rgba(148, 163, 184, 0.17);
      border-radius: 8px;
      color: #c4d2e0;
      background: #142130;
      font: inherit;
      font-size: 11px;
      cursor: pointer;
      touch-action: manipulation;
    }
    .pf-draw2d__button:hover:not(:disabled) {
      border-color: rgba(94, 234, 212, 0.36);
      color: #99f6e4;
    }
    .pf-draw2d__button:disabled {
      opacity: 0.35;
      cursor: not-allowed;
    }
    .pf-draw2d__button--active {
      border-color: rgba(45, 212, 191, 0.36);
      color: #99f6e4;
      background: rgba(45, 212, 191, 0.1);
    }
    .pf-draw2d__check-label,
    .pf-draw2d__number-label {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      color: #91a2b5;
      font-size: 10px;
      white-space: nowrap;
    }
    .pf-draw2d__check { accent-color: #2dd4bf; }
    .pf-draw2d__number {
      width: 52px;
      height: 30px;
      padding: 0 6px;
      border: 1px solid rgba(148, 163, 184, 0.2);
      border-radius: 7px;
      color: #e5edf5;
      background: #0c1722;
      font: inherit;
      font-size: 11px;
    }
    .pf-draw2d__swatches { display: inline-flex; align-items: center; gap: 5px; }
    .pf-draw2d__swatch {
      width: 20px;
      height: 20px;
      padding: 0;
      border: 2px solid rgba(255,255,255,0.18);
      border-radius: 50%;
      background: var(--swatch-color);
      cursor: pointer;
    }
    .pf-draw2d__swatch[aria-pressed="true"] {
      outline: 2px solid #e2e8f0;
      outline-offset: 2px;
    }
    .pf-draw2d__canvas-wrap {
      position: relative;
      display: grid;
      min-width: 0;
      min-height: 0;
      padding: 10px;
      overflow: hidden;
    }
    .pf-draw2d__canvas {
      width: 100%;
      height: 100%;
      min-width: 0;
      min-height: 0;
      border: 1px solid rgba(148, 163, 184, 0.17);
      border-radius: 12px;
      background: #0b1520;
      box-shadow: inset 0 1px 24px rgba(0,0,0,0.2);
      touch-action: none;
      user-select: none;
      -webkit-user-select: none;
      cursor: crosshair;
      outline: none;
    }
    .pf-draw2d__canvas:focus-visible {
      outline: 2px solid rgba(45, 212, 191, 0.62);
      outline-offset: 2px;
    }
    .pf-draw2d__canvas[data-tool="select"] { cursor: default; }
    .pf-draw2d__canvas[data-tool="pan"] { cursor: grab; }
    .pf-draw2d__canvas[data-dragging="true"] { cursor: grabbing; }
    .pf-draw2d__canvas-legend {
      position: absolute;
      right: 24px;
      bottom: 22px;
      padding: 6px 9px;
      border: 1px solid rgba(148, 163, 184, 0.14);
      border-radius: 7px;
      color: #64778a;
      background: rgba(8, 15, 23, 0.75);
      font-size: 10px;
      pointer-events: none;
    }
    .pf-draw2d__status {
      display: flex;
      min-height: 29px;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 0 14px;
      border-top: 1px solid rgba(148, 163, 184, 0.1);
      color: #8192a5;
      font-size: 10px;
      font-variant-numeric: tabular-nums;
    }
    .pf-draw2d__inspector {
      min-width: 0;
      padding: 15px 14px;
      border-left: 1px solid rgba(148, 163, 184, 0.12);
      background: rgba(11, 19, 28, 0.88);
      overflow-y: auto;
    }
    .pf-draw2d__inspector-kicker {
      margin: 1px 0 6px;
      color: #5eead4;
      font-size: 9px;
      font-weight: 750;
      letter-spacing: 0.13em;
      text-transform: uppercase;
    }
    .pf-draw2d__inspector-title {
      margin: 0 0 13px;
      color: #e5edf5;
      font-size: 15px;
      font-weight: 700;
    }
    .pf-draw2d__inspector-empty {
      margin: 0;
      color: #73869a;
      font-size: 11px;
      line-height: 1.65;
    }
    .pf-draw2d__inspector-list { margin: 0; }
    .pf-draw2d__inspector-row {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      padding: 9px 0;
      border-top: 1px solid rgba(148, 163, 184, 0.1);
      font-size: 11px;
    }
    .pf-draw2d__inspector-row dt { color: #8799ac; }
    .pf-draw2d__inspector-row dd {
      margin: 0;
      color: #e2e8f0;
      font-weight: 650;
      font-variant-numeric: tabular-nums;
      text-align: right;
      overflow-wrap: anywhere;
    }
    .pf-draw2d__selection-note {
      margin: 14px 0 0;
      padding: 9px;
      border: 1px solid rgba(45, 212, 191, 0.15);
      border-radius: 8px;
      color: #93a8ba;
      background: rgba(45, 212, 191, 0.05);
      font-size: 10px;
      line-height: 1.5;
    }
    .pf-draw2d__selection-note strong { color: #99f6e4; }
    .pf-draw2d__status[data-tone="warning"] { color: #fbbf24; }
    .pf-draw2d__status[data-tone="error"] { color: #fca5a5; }
    @media (max-width: 760px) {
      .pf-draw2d { grid-template-columns: 54px minmax(0, 1fr); }
      .pf-draw2d__tools { padding: 8px 4px; gap: 3px; }
      .pf-draw2d__tool { min-height: 43px; font-size: 8px; }
      .pf-draw2d__inspector {
        position: absolute;
        right: 14px;
        bottom: 43px;
        z-index: 3;
        width: min(188px, calc(100vw - 84px));
        max-height: 31%;
        padding: 10px 11px;
        border: 1px solid rgba(148, 163, 184, 0.2);
        border-radius: 11px;
        background: rgba(11, 19, 28, 0.94);
        box-shadow: 0 12px 30px rgba(0,0,0,0.25);
        backdrop-filter: blur(12px);
      }
      .pf-draw2d__inspector-kicker { margin-bottom: 3px; }
      .pf-draw2d__inspector-title { margin-bottom: 6px; font-size: 13px; }
      .pf-draw2d__inspector-row { padding: 5px 0; font-size: 10px; }
      .pf-draw2d__selection-note { display: none; }
      .pf-draw2d__toolbar { gap: 5px; padding: 6px 7px; }
      .pf-draw2d__toolbar-group { gap: 4px; padding-right: 6px; }
      .pf-draw2d__button { min-height: 34px; padding: 0 7px; font-size: 10px; }
      .pf-draw2d__swatch { width: 18px; height: 18px; }
      .pf-draw2d__canvas-wrap { padding: 6px; }
      .pf-draw2d__canvas-legend { right: 12px; bottom: 12px; }
    }
    @media (max-width: 390px) {
      .pf-draw2d__tools-label { font-size: 7px; letter-spacing: 0.08em; }
      .pf-draw2d__tool-symbol { width: 22px; height: 22px; font-size: 15px; }
      .pf-draw2d__toolbar { min-height: 43px; }
      .pf-draw2d__check-label { font-size: 9px; }
      .pf-draw2d__number-label { gap: 3px; font-size: 9px; }
      .pf-draw2d__number { width: 42px; }
      .pf-draw2d__swatches { gap: 3px; }
    }
    @media (prefers-reduced-motion: reduce) {
      .pf-draw2d *, .pf-draw2d *::before, .pf-draw2d *::after { transition: none !important; }
    }
  `
  document.head.appendChild(style)
}

function svg<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attributes: Record<string, string> = {},
): SVGElementTagNameMap[K] {
  const element = document.createElementNS(SVG_NS, tag)
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value)
  return element
}

function html<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag)
  if (className) element.className = className
  if (text !== undefined) element.textContent = text
  return element
}

function format(value: number): string {
  return value.toLocaleString('en-US', { maximumFractionDigits: 3 })
}

function distance(first: Point2, second: Point2): number {
  return Math.hypot(second[0] - first[0], second[1] - first[1])
}

function centerOfPointers(pointers: Map<number, ScreenPoint2D>): ScreenPoint2D {
  const values = Array.from(pointers.values())
  return {
    x: (values[0].x + values[1].x) / 2,
    y: (values[0].y + values[1].y) / 2,
  }
}

function distanceOfPointers(pointers: Map<number, ScreenPoint2D>): number {
  const values = Array.from(pointers.values())
  return Math.hypot(values[1].x - values[0].x, values[1].y - values[0].y)
}

const TOOL_DEFINITIONS: readonly { tool: DrawingTool; label: string; symbol: string; shortcut: string }[] = [
  { tool: 'select', label: 'Select', symbol: '↖', shortcut: 'S' },
  { tool: 'point', label: 'Point', symbol: '•', shortcut: 'P' },
  { tool: 'segment', label: 'Segment', symbol: '／', shortcut: 'G' },
  { tool: 'line', label: 'Line', symbol: '↔', shortcut: 'L' },
  { tool: 'ray', label: 'Ray', symbol: '↗', shortcut: 'R' },
  { tool: 'circle', label: 'Circle', symbol: '○', shortcut: 'C' },
  { tool: 'triangle', label: 'Triangle', symbol: '△', shortcut: 'T' },
  { tool: 'regular-polygon', label: 'Polygon', symbol: '⬡', shortcut: 'N' },
  { tool: 'star-polygon', label: 'Star', symbol: '☆', shortcut: 'W' },
  { tool: 'arc', label: 'Arc', symbol: '⌒', shortcut: 'A' },
  { tool: 'sector', label: 'Sector', symbol: '◔', shortcut: 'E' },
  { tool: 'angle', label: 'Angle', symbol: '∠', shortcut: 'M' },
  { tool: 'angle-bisector', label: 'Bisector', symbol: '∠̇', shortcut: 'B' },
  { tool: 'tangent', label: 'Tangent', symbol: '⊥', shortcut: 'J' },
  { tool: 'parallel', label: 'Parallel', symbol: '∥', shortcut: 'V' },
  { tool: 'perpendicular', label: 'Perpendicular', symbol: '⊥', shortcut: 'D' },
  { tool: 'intersection', label: 'Intersect', symbol: '×', shortcut: 'I' },
  { tool: 'pan', label: 'Pan', symbol: '✥', shortcut: 'H' },
]

export function mountDrawing2DWorkspace(
  host: HTMLElement,
  onStatusChange: (status: string) => void = () => undefined,
): Drawing2DWorkspaceController {
  ensureStyles()
  host.classList.add('pf-drawing2d-host')

  const root = html('div', 'pf-draw2d')
  const tools = html('aside', 'pf-draw2d__tools')
  tools.setAttribute('aria-label', '2D drawing tools')

  const toolsHeading = html('p', 'pf-draw2d__tools-label', 'Construct')
  tools.appendChild(toolsHeading)

  const main = html('section', 'pf-draw2d__main')
  main.setAttribute('aria-label', '2D construction workspace')

  const toolbar = html('div', 'pf-draw2d__toolbar')
  const historyGroup = html('div', 'pf-draw2d__toolbar-group')
  const undoButton = html('button', 'pf-draw2d__button', '↶ Undo')
  const redoButton = html('button', 'pf-draw2d__button', '↷ Redo')
  const deleteButton = html('button', 'pf-draw2d__button', 'Delete')
  for (const button of [undoButton, redoButton, deleteButton]) button.type = 'button'
  undoButton.setAttribute('aria-label', 'Undo last drawing change')
  redoButton.setAttribute('aria-label', 'Redo drawing change')
  deleteButton.setAttribute('aria-label', 'Delete selected geometry')
  historyGroup.append(undoButton, redoButton, deleteButton)

  const snapGroup = html('div', 'pf-draw2d__toolbar-group')
  const snapLabel = html('label', 'pf-draw2d__check-label')
  const snapInput = html('input', 'pf-draw2d__check')
  snapInput.type = 'checkbox'
  snapInput.checked = true
  snapInput.setAttribute('aria-label', 'Snap drawing points to the one-unit grid')
  snapLabel.append(snapInput, document.createTextNode('Snap 1'))
  const sidesLabel = html('label', 'pf-draw2d__number-label', 'Sides')
  const sidesInput = html('input', 'pf-draw2d__number')
  sidesInput.type = 'number'
  sidesInput.min = '3'
  sidesInput.max = '512'
  sidesInput.step = '1'
  sidesInput.value = '5'
  sidesInput.setAttribute('aria-label', 'Number of sides for regular polygon or star')
  sidesLabel.appendChild(sidesInput)

  const stepLabel = html('label', 'pf-draw2d__number-label', 'Skip')
  const stepInput = html('input', 'pf-draw2d__number')
  stepInput.type = 'number'
  stepInput.min = '2'
  stepInput.max = '255'
  stepInput.step = '1'
  stepInput.value = '2'
  stepInput.setAttribute('aria-label', 'Star polygon vertex skip step')
  stepLabel.appendChild(stepInput)

  const directionLabel = html('label', 'pf-draw2d__number-label', 'Sweep')
  const directionSelect = html('select', 'pf-draw2d__number')
  directionSelect.setAttribute('aria-label', 'Arc and sector sweep direction')
  const ccwOption = html('option', undefined, 'CCW')
  ccwOption.value = 'counterclockwise'
  const cwOption = html('option', undefined, 'CW')
  cwOption.value = 'clockwise'
  directionSelect.append(ccwOption, cwOption)
  directionLabel.appendChild(directionSelect)
  snapGroup.append(snapLabel, sidesLabel, stepLabel, directionLabel)

  const colorGroup = html('div', 'pf-draw2d__toolbar-group')
  colorGroup.setAttribute('role', 'group')
  colorGroup.setAttribute('aria-label', 'Geometry color')
  const swatches = html('div', 'pf-draw2d__swatches')
  colorGroup.appendChild(swatches)

  const zoomGroup = html('div', 'pf-draw2d__toolbar-group')
  const zoomOutButton = html('button', 'pf-draw2d__button', '−')
  const zoomInButton = html('button', 'pf-draw2d__button', '+')
  const fitButton = html('button', 'pf-draw2d__button', 'Fit')
  for (const button of [zoomOutButton, zoomInButton, fitButton]) button.type = 'button'
  zoomOutButton.setAttribute('aria-label', 'Zoom out')
  zoomInButton.setAttribute('aria-label', 'Zoom in')
  fitButton.setAttribute('aria-label', 'Fit all geometry in the drawing view')
  zoomGroup.append(zoomOutButton, zoomInButton, fitButton)

  toolbar.append(historyGroup, snapGroup, colorGroup, zoomGroup)

  const canvasWrap = html('div', 'pf-draw2d__canvas-wrap')
  const canvas = svg('svg', {
    class: 'pf-draw2d__canvas',
    role: 'application',
    tabindex: '0',
    'aria-label': '2D Cartesian drawing canvas. Use the tool rail to create points, lines, circles, triangles and regular polygons. Two fingers pinch to zoom and pan.',
    'data-tool': 'select',
  })
  const canvasLegend = html('span', 'pf-draw2d__canvas-legend', 'X → · Y ↑')
  canvasLegend.setAttribute('aria-hidden', 'true')
  canvasWrap.append(canvas, canvasLegend)

  const statusBar = html('div', 'pf-draw2d__status')
  const statusText = html('span', undefined, 'Select a tool to begin constructing geometry.')
  const coordinatesText = html('span', undefined, 'x: 0 · y: 0')
  statusBar.append(statusText, coordinatesText)

  main.append(toolbar, canvasWrap, statusBar)

  const inspector = html('aside', 'pf-draw2d__inspector')
  inspector.setAttribute('aria-label', 'Selected geometry inspector')

  root.append(tools, main, inspector)
  host.replaceChildren(root)

  const toolButtons = new Map<DrawingTool, HTMLButtonElement>()
  let activeTool: DrawingTool = 'select'
  let activeColor: WorkspaceColor = DRAWING_COLORS[0]
  let selectedId: string | null = null
  let entities: readonly DrawingEntity[] = []
  let history = createHistory<readonly DrawingEntity[]>(entities)
  let view: ViewBox2D = { ...INITIAL_VIEW }
  let drag: ActiveDrag | null = null
  let pinch: PinchGesture | null = null
  let suppressAfterPinch = false
  let pendingPoints: Point2[] = []
  let entitySequence = 0
  let isActive = false

  const pointers = new Map<number, ScreenPoint2D>()

  function setStatus(message: string, tone: 'normal' | 'warning' | 'error' = 'normal'): void {
    statusText.textContent = message
    statusText.dataset.tone = tone
    statusBar.dataset.tone = tone
    if (isActive) onStatusChange(message)
  }

  function svgScreenPoint(event: PointerEvent | WheelEvent): ScreenPoint2D {
    const bounds = canvas.getBoundingClientRect()
    return { x: event.clientX - bounds.left, y: event.clientY - bounds.top }
  }

  function currentWorldPoint(screen: ScreenPoint2D): Point2 {
    const bounds = canvas.getBoundingClientRect()
    return screenToWorld2D(screen, view, bounds.width, bounds.height)
  }

  function snap(point: Point2): Point2 {
    return snapInput.checked ? snapPointToGrid2D(point, 1) : point
  }

  function nextId(): string {
    entitySequence += 1
    return 'geometry-' + entitySequence
  }

  function findEntity(id: string | null): DrawingEntity | undefined {
    return id ? entities.find((entity) => entity.id === id) : undefined
  }

  function updateHistoryButtons(): void {
    undoButton.disabled = !canUndoHistory(history)
    redoButton.disabled = !canRedoHistory(history)
    deleteButton.disabled = !selectedId || !findEntity(selectedId)
  }

  function renderInspector(): void {
    inspector.replaceChildren()
    const selected = findEntity(selectedId)
    inspector.append(
      html('p', 'pf-draw2d__inspector-kicker', selected ? 'Properties' : 'Inspector'),
      html('h2', 'pf-draw2d__inspector-title', selected ? selected.kind.replace('-', ' ') : 'No selection'),
    )

    if (!selected) {
      const empty = html(
        'p',
        'pf-draw2d__inspector-empty',
        'Choose Select, then tap a point, line, circle or polygon to inspect its exact geometry and measurements.',
      )
      inspector.appendChild(empty)
      inspector.appendChild(
        html(
          'p',
          'pf-draw2d__selection-note',
          'Tip: <strong>two fingers</strong> move and zoom the drawing together. Enable Snap to place points precisely on the grid.',
        ),
      )
      return
    }

    const list = html('dl', 'pf-draw2d__inspector-list')
    const row = (label: string, value: string) => {
      const wrapper = html('div', 'pf-draw2d__inspector-row')
      const term = html('dt', undefined, label)
      const detail = html('dd', undefined, value)
      wrapper.append(term, detail)
      list.appendChild(wrapper)
    }

    const pointRow = (label: string, point: Point2) => row(label, '(' + format(point[0]) + ', ' + format(point[1]) + ')')

    switch (selected.kind) {
      case 'point':
        pointRow('Coordinates', selected.geometry)
        break
      case 'segment':
        pointRow('Start', selected.geometry.start)
        pointRow('End', selected.geometry.end)
        row('Length', format(selected.geometry.length) + ' units')
        row('Midpoint', '(' + format((selected.geometry.start[0] + selected.geometry.end[0]) / 2) + ', ' + format((selected.geometry.start[1] + selected.geometry.end[1]) / 2) + ')')
        break
      case 'line':
        pointRow('Through', selected.geometry.point)
        row('Direction', '(' + format(selected.geometry.direction[0]) + ', ' + format(selected.geometry.direction[1]) + ')')
        break
      case 'ray':
        pointRow('Origin', selected.geometry.origin)
        row('Direction', '(' + format(selected.geometry.direction[0]) + ', ' + format(selected.geometry.direction[1]) + ')')
        break
      case 'circle': {
        pointRow('Center', selected.geometry.center)
        const metrics = measureCircle2(selected.geometry)
        row('Radius', format(metrics.radius) + ' units')
        row('Diameter', format(metrics.diameter) + ' units')
        row('Circumference', format(metrics.circumference) + ' units')
        row('Area', format(metrics.area) + ' square units')
        break
      }
      case 'triangle': {
        const metrics = measureTriangle2(selected.geometry)
        row('Side lengths', metrics.sideLengths.map(format).join(' · '))
        row('Angles', metrics.anglesDegrees.map((angle) => format(angle) + '°').join(' · '))
        row('Perimeter', format(metrics.perimeter) + ' units')
        row('Area', format(metrics.area) + ' square units')
        row('Type', metrics.sideClassification + ' · ' + metrics.angleClassification)
        break
      }
      case 'polygon': {
        const metrics = measurePolygon2(selected.geometry)
        row('Sides', String(metrics.vertexCount))
        row('Perimeter', format(metrics.perimeter) + ' units')
        row('Area', format(metrics.area) + ' square units')
        pointRow('Centroid', metrics.centroid)
        row('Interior angle', format(metrics.interiorAnglesDegrees[0]) + '° at vertex 1')
        break
      }
      case 'arc': {
        const metrics = measureArc2(selected.geometry)
        pointRow('Center', selected.geometry.center)
        row('Radius', format(metrics.radius) + ' units')
        row('Sweep', format(metrics.sweepDegrees) + '°')
        row('Arc length', format(metrics.length) + ' units')
        break
      }
      case 'sector': {
        const metrics = measureSector2(selected.geometry)
        pointRow('Center', selected.geometry.center)
        row('Radius', format(metrics.radius) + ' units')
        row('Sweep', format(metrics.sweepDegrees) + '°')
        row('Arc length', format(metrics.length) + ' units')
        row('Chord', format(metrics.chordLength) + ' units')
        row('Area', format(metrics.area) + ' square units')
        break
      }
      case 'star-polygon': {
        const metrics = measureStarPolygon2(selected.geometry)
        pointRow('Center', selected.geometry.center)
        row('Vertices', String(metrics.vertexCount))
        row('Skip step', String(metrics.step))
        row('Circumradius', format(selected.geometry.circumradius) + ' units')
        row('Perimeter', format(metrics.perimeter) + ' units')
        row('Algebraic area', format(metrics.algebraicArea) + ' square units')
        break
      }
      case 'angle': {
        const metrics = measureAngle2(
          selected.geometry.firstPoint,
          selected.geometry.vertex,
          selected.geometry.secondPoint,
        )
        pointRow('Vertex', selected.geometry.vertex)
        row('Smaller angle', format(metrics.degrees) + '°')
        row('Radians', format(metrics.radians) + ' rad')
        row('Reflex angle', format(metrics.reflexDegrees) + '°')
        break
      }
    }

    inspector.appendChild(list)
    inspector.appendChild(
      html('p', 'pf-draw2d__selection-note', 'Choose a color swatch to recolor the selected object. Calculations use unrounded world coordinates.'),
    )
  }

  function commit(nextEntities: readonly DrawingEntity[], nextSelection: string | null): void {
    entities = nextEntities.slice()
    history = pushHistory(history, entities)
    selectedId = nextSelection
    render()
  }

  function pushEntity(entity: DrawingEntity): void {
    commit([...entities, entity], entity.id)
    setStatus('Added ' + entity.kind + '. Select another tool or inspect its measurements.', 'normal')
  }

  function updateSelection(id: string | null): void {
    selectedId = findEntity(id) ? id : null
    render()
  }

  function deleteSelection(): void {
    if (!selectedId) return
    const next = entities.filter((entity) => entity.id !== selectedId)
    if (next.length === entities.length) return
    commit(next, null)
    setStatus('Selected geometry deleted. Undo is available.')
  }

  function undo(): void {
    if (!canUndoHistory(history)) return
    history = undoHistory(history)
    entities = currentHistoryValue(history)
    selectedId = null
    render()
    setStatus('Undid the last drawing change.')
  }

  function redo(): void {
    if (!canRedoHistory(history)) return
    history = redoHistory(history)
    entities = currentHistoryValue(history)
    selectedId = null
    render()
    setStatus('Restored the drawing change.')
  }

  function selectTool(tool: DrawingTool): void {
    activeTool = tool
    pendingPoints = []
    drag = null
    canvas.dataset.tool = tool
    for (const [entry, button] of toolButtons) {
      button.setAttribute('aria-pressed', entry === tool ? 'true' : 'false')
    }
    const message = ['triangle', 'angle', 'arc', 'sector', 'angle-bisector'].includes(tool)
      ? tool === 'triangle'
        ? 'Tap three vertices: first, second, third.'
        : tool === 'angle'
          ? 'Tap the first point, angle vertex, then the second point.'
          : tool === 'angle-bisector'
            ? 'Tap the angle vertex first, then one point on each ray.'
            : 'Tap the circle center, a start point, then an end point.'
      : tool === 'regular-polygon' || tool === 'star-polygon'
        ? 'Drag from the center to the circumradius; configure sides and star skip above.'
        : ['tangent', 'parallel', 'perpendicular'].includes(tool)
          ? 'Select a circle or line first, then tap the construction point.'
          : tool === 'intersection'
            ? 'Select the first line or circle, then tap a second supported object.'
            : tool === 'point'
              ? 'Tap the canvas to place a point.'
              : tool === 'select'
                ? 'Tap an object to inspect it; Delete removes the selection.'
                : tool === 'pan'
                  ? 'Drag to move the drawing. Pinch with two fingers to zoom.'
                  : 'Drag from the start point to the end point.'
    sidesLabel.hidden = tool !== 'regular-polygon' && tool !== 'star-polygon'
    stepLabel.hidden = tool !== 'star-polygon'
    directionLabel.hidden = tool !== 'arc' && tool !== 'sector'
    setStatus(message)
  }

  function setView(next: ViewBox2D): void {
    view = next
    renderCanvas()
  }

  function getEntityPoints(entity: DrawingEntity): Point2[] {
    switch (entity.kind) {
      case 'point': return [entity.geometry]
      case 'segment': return [entity.geometry.start, entity.geometry.end]
      case 'line': return [
        [entity.geometry.point[0] - entity.geometry.direction[0] * 8, entity.geometry.point[1] - entity.geometry.direction[1] * 8],
        [entity.geometry.point[0] + entity.geometry.direction[0] * 8, entity.geometry.point[1] + entity.geometry.direction[1] * 8],
      ]
      case 'ray': return [
        entity.geometry.origin,
        [entity.geometry.origin[0] + entity.geometry.direction[0] * 12, entity.geometry.origin[1] + entity.geometry.direction[1] * 12],
      ]
      case 'circle': return [
        [entity.geometry.center[0] - entity.geometry.radius, entity.geometry.center[1] - entity.geometry.radius],
        [entity.geometry.center[0] + entity.geometry.radius, entity.geometry.center[1] + entity.geometry.radius],
      ]
      case 'polygon': return [...entity.geometry.vertices]
      case 'triangle': return [...entity.geometry.vertices]
      case 'star-polygon': return [...entity.geometry.vertices]
      case 'arc':
      case 'sector': {
        const { center, radius } = entity.geometry
        return [
          [center[0] - radius, center[1] - radius],
          [center[0] + radius, center[1] + radius],
        ]
      }
      case 'angle': return [
        entity.geometry.firstPoint,
        entity.geometry.vertex,
        entity.geometry.secondPoint,
      ]
    }
  }

  function fitToDrawing(): void {
    const points = entities.flatMap(getEntityPoints)
    view = fitViewToPoints2D(points)
    renderCanvas()
    setStatus(entities.length ? 'Fit all geometry to the drawing view.' : 'The empty canvas is centered.')
  }

  function zoomAtCenter(factor: number): void {
    const bounds = canvas.getBoundingClientRect()
    const anchor = currentWorldPoint({ x: bounds.width / 2, y: bounds.height / 2 })
    setView(zoomViewAt2D(view, anchor, factor))
  }

  function pointOnArc(center: Point2, radius: number, angle: number): Point2 {
    return [
      center[0] + radius * Math.cos(angle),
      center[1] + radius * Math.sin(angle),
    ]
  }

  function arcPathData(
    center: Point2,
    radius: number,
    startAngle: number,
    sweepRadians: number,
    closeToCenter = false,
  ): string {
    const start = pointOnArc(center, radius, startAngle)
    const end = pointOnArc(center, radius, startAngle + sweepRadians)
    const largeArc = Math.abs(sweepRadians) > Math.PI ? 1 : 0
    const sweepFlag = sweepRadians > 0 ? 0 : 1
    const prefix = closeToCenter
      ? 'M ' + center[0] + ' ' + -center[1] + ' L ' + start[0] + ' ' + -start[1]
      : 'M ' + start[0] + ' ' + -start[1]
    return prefix +
      ' A ' + radius + ' ' + radius + ' 0 ' + largeArc + ' ' + sweepFlag +
      ' ' + end[0] + ' ' + -end[1] +
      (closeToCenter ? ' Z' : '')
  }

  function makeShape(entity: DrawingEntity, worldScale: number): SVGGElement {
    const group = svg('g', {
      'data-object-id': entity.id,
      role: 'button',
      tabindex: '0',
      'aria-label': entity.kind + ' geometry, select to inspect',
      'aria-pressed': entity.id === selectedId ? 'true' : 'false',
    })
    const selected = entity.id === selectedId
    const stroke = selected ? '#f8fafc' : entity.color
    const strokeWidth = selected ? 3.6 : 2.3
    const common = {
      fill: 'none',
      stroke,
      'stroke-width': String(strokeWidth),
      'vector-effect': 'non-scaling-stroke',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
    }

    switch (entity.kind) {
      case 'point': {
        const [x, y] = entity.geometry
        const point = svg('circle', {
          cx: String(x),
          cy: String(-y),
          r: String((selected ? 6.5 : 5) / worldScale),
          fill: entity.color,
          stroke: selected ? '#f8fafc' : '#08121c',
          'stroke-width': selected ? '2.5' : '1.6',
          'vector-effect': 'non-scaling-stroke',
        })
        group.appendChild(point)
        break
      }
      case 'segment': {
        group.appendChild(svg('line', {
          ...common,
          x1: String(entity.geometry.start[0]),
          y1: String(-entity.geometry.start[1]),
          x2: String(entity.geometry.end[0]),
          y2: String(-entity.geometry.end[1]),
        }))
        break
      }
      case 'line': {
        const length = Math.max(view.width, view.height) * 2
        const { point, direction } = entity.geometry
        group.appendChild(svg('line', {
          ...common,
          x1: String(point[0] - direction[0] * length),
          y1: String(-(point[1] - direction[1] * length)),
          x2: String(point[0] + direction[0] * length),
          y2: String(-(point[1] + direction[1] * length)),
        }))
        break
      }
      case 'ray': {
        const length = Math.max(view.width, view.height) * 2
        const { origin, direction } = entity.geometry
        group.appendChild(svg('line', {
          ...common,
          x1: String(origin[0]),
          y1: String(-origin[1]),
          x2: String(origin[0] + direction[0] * length),
          y2: String(-(origin[1] + direction[1] * length)),
        }))
        break
      }
      case 'circle': {
        const circle = svg('circle', {
          ...common,
          cx: String(entity.geometry.center[0]),
          cy: String(-entity.geometry.center[1]),
          r: String(entity.geometry.radius),
          fill: entity.color,
          'fill-opacity': '0.07',
          'pointer-events': 'visiblePainted',
        })
        group.appendChild(circle)
        break
      }
      case 'polygon':
      case 'triangle':
      case 'star-polygon': {
        const points = entity.geometry.vertices.map((point) => point[0] + ',' + -point[1]).join(' ')
        const polygon = svg('polygon', {
          ...common,
          points,
          fill: entity.color,
          'fill-opacity': selected ? '0.19' : '0.09',
          'fill-rule': entity.kind === 'star-polygon' ? 'evenodd' : 'nonzero',
          'pointer-events': 'visiblePainted',
        })
        group.appendChild(polygon)
        break
      }
      case 'arc': {
        group.appendChild(svg('path', {
          ...common,
          d: arcPathData(
            entity.geometry.center,
            entity.geometry.radius,
            entity.geometry.startAngleRadians,
            entity.geometry.sweepRadians,
          ),
          fill: 'none',
        }))
        break
      }
      case 'sector': {
        group.appendChild(svg('path', {
          ...common,
          d: arcPathData(
            entity.geometry.center,
            entity.geometry.radius,
            entity.geometry.startAngleRadians,
            entity.geometry.sweepRadians,
            true,
          ),
          fill: entity.color,
          'fill-opacity': selected ? '0.2' : '0.1',
        }))
        break
      }
      case 'angle': {
        const { firstPoint, vertex, secondPoint } = entity.geometry
        const firstAngle = Math.atan2(firstPoint[1] - vertex[1], firstPoint[0] - vertex[0])
        const secondAngle = Math.atan2(secondPoint[1] - vertex[1], secondPoint[0] - vertex[0])
        let sweep = ((secondAngle - firstAngle + Math.PI * 2) % (Math.PI * 2))
        if (sweep > Math.PI) sweep -= Math.PI * 2
        const radius = Math.max(0.2, Math.min(distance(vertex, firstPoint), distance(vertex, secondPoint)) * 0.24)
        const angleMetrics = measureAngle2(firstPoint, vertex, secondPoint)
        group.appendChild(svg('line', {
          ...common,
          x1: String(vertex[0]), y1: String(-vertex[1]),
          x2: String(firstPoint[0]), y2: String(-firstPoint[1]),
        }))
        group.appendChild(svg('line', {
          ...common,
          x1: String(vertex[0]), y1: String(-vertex[1]),
          x2: String(secondPoint[0]), y2: String(-secondPoint[1]),
        }))
        group.appendChild(svg('path', {
          ...common,
          d: arcPathData(vertex, radius, firstAngle, sweep),
        }))
        const middle = pointOnArc(vertex, radius * 1.35, firstAngle + sweep / 2)
        const label = svg('text', {
          x: String(middle[0]),
          y: String(middle[1]),
          fill: stroke,
          'font-size': '0.32',
          'text-anchor': 'middle',
          transform: 'scale(1 -1)',
          'pointer-events': 'none',
        })
        label.textContent = format(angleMetrics.degrees) + '°'
        group.appendChild(label)
        break
      }
    }

    return group
  }

  function addAxes(world: SVGGElement): void {
    const axisStyle = { stroke: 'rgba(147, 170, 192, 0.35)', 'stroke-width': '1', 'vector-effect': 'non-scaling-stroke' }
    if (view.y <= 0 && view.y + view.height >= 0) {
      world.appendChild(svg('line', {
        ...axisStyle,
        x1: String(view.x),
        x2: String(view.x + view.width),
        y1: '0',
        y2: '0',
      }))
    }
    if (view.x <= 0 && view.x + view.width >= 0) {
      world.appendChild(svg('line', {
        ...axisStyle,
        x1: '0',
        x2: '0',
        y1: String(-view.y),
        y2: String(-(view.y + view.height)),
      }))
    }
  }

  function addDraft(world: SVGGElement): void {
    const previewStyle = {
      fill: 'none',
      stroke: activeColor,
      'stroke-width': '2',
      'stroke-dasharray': '7 5',
      'vector-effect': 'non-scaling-stroke',
      opacity: '0.78',
      'pointer-events': 'none',
    }

    const threePointTools = ['triangle', 'angle', 'arc', 'sector', 'angle-bisector']
    if (threePointTools.includes(activeTool) && pendingPoints.length > 0) {
      const points = [...pendingPoints, ...(drag ? [drag.endWorld] : [])]
      if ((activeTool === 'arc' || activeTool === 'sector') && points.length >= 3) {
        try {
          const geometry = activeTool === 'arc'
            ? createArc2(points[0], points[1], points[2], directionSelect.value as 'counterclockwise' | 'clockwise')
            : createSector2(points[0], points[1], points[2], directionSelect.value as 'counterclockwise' | 'clockwise')
          world.appendChild(svg('path', {
            ...previewStyle,
            d: arcPathData(geometry.center, geometry.radius, geometry.startAngleRadians, geometry.sweepRadians, activeTool === 'sector'),
          }))
        } catch {
          // Invalid preview geometry is ignored until the user supplies a valid point.
        }
        return
      }
      if (activeTool === 'angle-bisector' && points.length >= 3) {
        try {
          const ray = angleBisectorRay2(points[0], points[1], points[2])
          const reach = Math.max(view.width, view.height) * 2
          world.appendChild(svg('line', {
            ...previewStyle,
            x1: String(ray.origin[0]),
            y1: String(-ray.origin[1]),
            x2: String(ray.origin[0] + ray.direction[0] * reach),
            y2: String(-(ray.origin[1] + ray.direction[1] * reach)),
          }))
        } catch {
          // Invalid angle preview is ignored until a valid third point arrives.
        }
        return
      }
      const pathData = points.map((point, index) => (index === 0 ? 'M ' : 'L ') + point[0] + ' ' + -point[1]).join(' ')
      world.appendChild(svg('path', { ...previewStyle, d: pathData }))
      return
    }

    if (!drag || !['segment', 'line', 'ray', 'circle', 'regular-polygon', 'star-polygon'].includes(activeTool)) return
    const start = drag.startWorld
    const end = drag.endWorld
    const length = distance(start, end)
    if (length <= DEFAULT_GEOMETRY_TOLERANCE) return

    if (activeTool === 'segment') {
      world.appendChild(svg('line', {
        ...previewStyle,
        x1: String(start[0]), y1: String(-start[1]),
        x2: String(end[0]), y2: String(-end[1]),
      }))
    } else if (activeTool === 'line' || activeTool === 'ray') {
      const line = createLine2(start, [end[0] - start[0], end[1] - start[1]])
      const lineLength = Math.max(view.width, view.height) * 2
      const first = activeTool === 'line'
        ? [start[0] - line.direction[0] * lineLength, start[1] - line.direction[1] * lineLength]
        : start
      const second = [start[0] + line.direction[0] * lineLength, start[1] + line.direction[1] * lineLength]
      world.appendChild(svg('line', {
        ...previewStyle,
        x1: String(first[0]), y1: String(-first[1]),
        x2: String(second[0]), y2: String(-second[1]),
      }))
    } else if (activeTool === 'circle') {
      world.appendChild(svg('circle', {
        ...previewStyle,
        cx: String(start[0]),
        cy: String(-start[1]),
        r: String(length),
      }))
    } else if (activeTool === 'regular-polygon') {
      try {
        const sideCount = readSides()
        if (!sideCount) return
        const polygon = createRegularPolygon2(start, length, sideCount)
        const points = polygon.vertices.map((point) => point[0] + ',' + -point[1]).join(' ')
        world.appendChild(svg('polygon', { ...previewStyle, points }))
      } catch {
        // Invalid side counts are announced by the toolbar input; no preview is drawn.
      }
    } else if (activeTool === 'star-polygon') {
      try {
        const sideCount = readSides()
        const step = readStarStep()
        if (!sideCount || !step) return
        const star = createRegularStarPolygon2(start, length, sideCount, step)
        const points = star.vertices.map((point) => point[0] + ',' + -point[1]).join(' ')
        world.appendChild(svg('polygon', { ...previewStyle, points, 'fill-rule': 'evenodd' }))
      } catch {
        // Invalid star parameters are reported after the user commits the drag.
      }
    }
  }

  function renderCanvas(): void {
    const bounds = canvas.getBoundingClientRect()
    if (bounds.width > 0 && bounds.height > 0) {
      view = matchViewAspect2D(view, bounds.width, bounds.height)
    }
    const worldScale = bounds.width > 0 ? bounds.width / view.width : 20
    const viewY = -(view.y + view.height)
    canvas.setAttribute('viewBox', [view.x, viewY, view.width, view.height].join(' '))
    canvas.setAttribute('preserveAspectRatio', 'xMidYMid meet')

    const definitions = svg('defs')
    const pattern = svg('pattern', {
      id: 'pf-draw2d-grid-pattern',
      width: '1',
      height: '1',
      patternUnits: 'userSpaceOnUse',
    })
    pattern.appendChild(svg('path', {
      d: 'M 1 0 L 0 0 0 1',
      fill: 'none',
      stroke: '#1b2b3a',
      'stroke-width': '0.025',
    }))
    definitions.appendChild(pattern)

    const background = svg('rect', {
      x: String(view.x),
      y: String(viewY),
      width: String(view.width),
      height: String(view.height),
      fill: '#0b1520',
    })
    background.setAttribute('fill', 'url(#pf-draw2d-grid-pattern)')

    const world = svg('g', { transform: 'scale(1 -1)' })
    addAxes(world)
    for (const entity of entities) world.appendChild(makeShape(entity, worldScale))
    addDraft(world)

    const xAxisLabel = svg('text', {
      x: String(view.x + view.width - 0.4),
      y: '0.6',
      fill: '#71879a',
      'font-size': String(0.35 / worldScale * 20),
      'text-anchor': 'end',
      transform: 'scale(1 -1)',
    })
    xAxisLabel.textContent = 'x'
    const yAxisLabel = svg('text', {
      x: '0.4',
      y: String(-view.y - view.height + 0.5),
      fill: '#71879a',
      'font-size': String(0.35 / worldScale * 20),
      transform: 'scale(1 -1)',
    })
    yAxisLabel.textContent = 'y'
    world.append(xAxisLabel, yAxisLabel)

    canvas.replaceChildren(definitions, background, world)
    canvas.dataset.tool = activeTool
    canvas.dataset.dragging = drag ? 'true' : 'false'
  }

  function render(): void {
    renderCanvas()
    renderInspector()
    updateHistoryButtons()
    for (const [color, button] of colorButtons) {
      button.setAttribute('aria-pressed', color === activeColor ? 'true' : 'false')
    }
  }

  function readSides(): number {
    const value = Number(sidesInput.value)
    return Number.isInteger(value) && value >= 3 && value <= 512 ? value : 0
  }

  function readStarStep(): number {
    const value = Number(stepInput.value)
    return Number.isInteger(value) && value >= 2 ? value : 0
  }

  function getLineGeometry(entity: DrawingEntity): ReturnType<typeof createLine2> | null {
    if (entity.kind === 'line') return entity.geometry
    if (entity.kind === 'segment') {
      return createLine2(entity.geometry.start, [
        entity.geometry.end[0] - entity.geometry.start[0],
        entity.geometry.end[1] - entity.geometry.start[1],
      ])
    }
    if (entity.kind === 'ray') {
      return createLine2(entity.geometry.origin, entity.geometry.direction)
    }
    return null
  }

  function commitPointSet(points: readonly Point2[], message: string): void {
    if (points.length === 0) {
      setStatus(message, 'warning')
      return
    }
    const created: DrawingEntity[] = points.map((point) => ({
      id: nextId(),
      kind: 'point',
      geometry: createPoint2(point[0], point[1]),
      color: activeColor,
    }))
    commit([...entities, ...created], created[0].id)
    setStatus(message)
  }

  function commitThreePointConstruction(tool: DrawingTool, points: readonly Point2[]): void {
    const [first, vertex, last] = points
    try {
      if (tool === 'triangle') {
        pushEntity({ id: nextId(), kind: 'triangle', geometry: createTriangle2(first, vertex, last), color: activeColor })
      } else if (tool === 'angle') {
        pushEntity({ id: nextId(), kind: 'angle', geometry: createAngle2(first, vertex, last), color: activeColor })
      } else if (tool === 'arc') {
        pushEntity({
          id: nextId(),
          kind: 'arc',
          geometry: createArc2(first, vertex, last, directionSelect.value as 'counterclockwise' | 'clockwise'),
          color: activeColor,
        })
      } else if (tool === 'sector') {
        pushEntity({
          id: nextId(),
          kind: 'sector',
          geometry: createSector2(first, vertex, last, directionSelect.value as 'counterclockwise' | 'clockwise'),
          color: activeColor,
        })
      } else if (tool === 'angle-bisector') {
        const ray = angleBisectorRay2(first, vertex, last)
        pushEntity({ id: nextId(), kind: 'ray', geometry: ray, color: activeColor })
      }
      setStatus(tool.replace('-', ' ') + ' constructed.')
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Construction failed.', 'warning')
    } finally {
      pendingPoints = []
    }
  }

  function commitClickConstruction(tool: DrawingTool, point: Point2, hitId: string | null): void {
    try {
      const selected = findEntity(selectedId)
      if (tool === 'parallel' || tool === 'perpendicular') {
        const line = selected ? getLineGeometry(selected) : null
        if (!line) {
          setStatus('Select a line, segment or ray first, then tap the construction point.', 'warning')
          return
        }
        const geometry = tool === 'parallel'
          ? parallelLineThrough(line, point)
          : perpendicularLineThrough(line, point)
        pushEntity({ id: nextId(), kind: 'line', geometry, color: activeColor })
        return
      }

      if (tool === 'tangent') {
        if (!selected || selected.kind !== 'circle') {
          setStatus('Select a circle first, then tap the external or on-circle tangent point.', 'warning')
          return
        }
        const result = tangentLinesFromPoint2(selected.geometry, point)
        if (result.kind === 'none') {
          setStatus('No real tangent exists from a point inside this circle.', 'warning')
          return
        }
        const lines = result.lines.map((geometry) => ({
          id: nextId(),
          kind: 'line' as const,
          geometry,
          color: activeColor,
        }))
        commit([...entities, ...lines], lines[0].id)
        setStatus(result.kind === 'one' ? 'Tangent at the selected point constructed.' : 'Both tangent lines constructed.')
        return
      }

      if (tool === 'intersection') {
        const second = findEntity(hitId)
        if (!selected || !second || selected.id === second.id) {
          setStatus('Select a first object, then tap a second line or circle.', 'warning')
          return
        }
        const firstLine = getLineGeometry(selected)
        const secondLine = getLineGeometry(second)
        if (firstLine && secondLine) {
          const result = intersectLines2(firstLine, secondLine)
          if (result.kind === 'point') commitPointSet([result.point], 'Line intersection constructed.')
          else setStatus(result.kind === 'parallel'
            ? 'The selected lines are parallel and do not intersect.'
            : 'The selected lines are coincident.', 'warning')
          return
        }
        if (firstLine && second.kind === 'circle' || secondLine && selected.kind === 'circle') {
          const line = firstLine ?? secondLine!
          const circle = selected.kind === 'circle' ? selected.geometry : (second as Extract<DrawingEntity, {kind:'circle'}>).geometry
          const result = intersectLineCircle2(line, circle)
          if (result.kind === 'none') setStatus('The line does not intersect the circle.', 'warning')
          else if (result.kind === 'coincident') setStatus('The line and circle are coincident.', 'warning')
          else if (result.kind === 'tangent') commitPointSet([result.point], 'Tangent point constructed.')
          else commitPointSet(result.points, 'Both line-circle intersection points constructed.')
          return
        }
        if (selected.kind === 'circle' && second.kind === 'circle') {
          const result = intersectCircles2(selected.geometry, second.geometry)
          if (result.kind === 'none') setStatus('The circles do not intersect.', 'warning')
          else if (result.kind === 'coincident') setStatus('The selected circles are coincident.', 'warning')
          else if (result.kind === 'tangent') commitPointSet([result.point], 'Circle tangency point constructed.')
          else commitPointSet(result.points, 'Both circle-circle intersection points constructed.')
          return
        }
        setStatus('Intersection supports line-line, line-circle and circle-circle pairs.', 'warning')
      }
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Construction failed.', 'warning')
    }
  }

  function addPoint(point: Point2): void {
    const geometry = createPoint2(point[0], point[1])
    pushEntity({ id: nextId(), kind: 'point', geometry, color: activeColor })
  }

  function commitDragShape(tool: DrawingTool, start: Point2, end: Point2): void {
    try {
      if (tool === 'segment') {
        pushEntity({ id: nextId(), kind: 'segment', geometry: createSegment2(start, end), color: activeColor })
      } else if (tool === 'line') {
        pushEntity({ id: nextId(), kind: 'line', geometry: createLine2(start, [end[0] - start[0], end[1] - start[1]]), color: activeColor })
      } else if (tool === 'ray') {
        const ray = createLine2(start, [end[0] - start[0], end[1] - start[1]])
        pushEntity({
          id: nextId(),
          kind: 'ray',
          geometry: { kind: 'ray', origin: start, direction: ray.direction },
          color: activeColor,
        })
      } else if (tool === 'circle') {
        pushEntity({ id: nextId(), kind: 'circle', geometry: createCircle2(start, distance(start, end)), color: activeColor })
      } else if (tool === 'regular-polygon') {
        const sideCount = readSides()
        if (!sideCount) {
          setStatus('A regular polygon needs between 3 and 512 sides.', 'warning')
          return
        }
        pushEntity({ id: nextId(), kind: 'polygon', geometry: createRegularPolygon2(start, distance(start, end), sideCount), color: activeColor })
      } else if (tool === 'star-polygon') {
        const sideCount = readSides()
        const step = readStarStep()
        if (!sideCount || !step) {
          setStatus('Set star sides (5–512) and a valid skip step.', 'warning')
          return
        }
        pushEntity({
          id: nextId(),
          kind: 'star-polygon',
          geometry: createRegularStarPolygon2(start, distance(start, end), sideCount, step),
          color: activeColor,
        })
      }
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Geometry could not be created.', 'warning')
    }
  }

  function selectColor(color: WorkspaceColor): void {
    activeColor = color
    const selected = findEntity(selectedId)
    if (selected) {
      const next = entities.map((entity) =>
        entity.id === selected.id ? { ...entity, color } as DrawingEntity : entity,
      )
      commit(next, selected.id)
      setStatus('Selected geometry recolored.')
    } else {
      render()
      setStatus('New geometry will use the selected color.')
    }
  }

  const colorButtons = new Map<WorkspaceColor, HTMLButtonElement>()
  for (const color of DRAWING_COLORS) {
    const swatch = html('button', 'pf-draw2d__swatch')
    swatch.type = 'button'
    swatch.style.setProperty('--swatch-color', color)
    swatch.setAttribute('aria-label', 'Use geometry color ' + color)
    swatch.setAttribute('aria-pressed', color === activeColor ? 'true' : 'false')
    swatch.addEventListener('click', () => selectColor(color))
    colorButtons.set(color, swatch)
    swatches.appendChild(swatch)
  }

  for (const definition of TOOL_DEFINITIONS) {
    const button = html('button', 'pf-draw2d__tool')
    button.type = 'button'
    button.setAttribute('aria-label', definition.label + ' tool, shortcut ' + definition.shortcut)
    button.setAttribute('aria-pressed', definition.tool === activeTool ? 'true' : 'false')
    const symbol = html('span', 'pf-draw2d__tool-symbol', definition.symbol)
    symbol.setAttribute('aria-hidden', 'true')
    button.append(symbol, html('span', undefined, definition.label))
    button.addEventListener('click', () => selectTool(definition.tool))
    toolButtons.set(definition.tool, button)
    tools.appendChild(button)
  }

  undoButton.addEventListener('click', undo)
  redoButton.addEventListener('click', redo)
  deleteButton.addEventListener('click', deleteSelection)
  zoomOutButton.addEventListener('click', () => zoomAtCenter(1.25))
  zoomInButton.addEventListener('click', () => zoomAtCenter(0.8))
  fitButton.addEventListener('click', fitToDrawing)

  function setPointer(event: PointerEvent): void {
    const point = svgScreenPoint(event)
    pointers.set(event.pointerId, point)
    try { canvas.setPointerCapture(event.pointerId) } catch { /* Capture may be unavailable in a synthetic event. */ }
  }

  canvas.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    event.preventDefault()
    setPointer(event)

    if (pointers.size >= 2) {
      const midpoint = centerOfPointers(pointers)
      const bounds = canvas.getBoundingClientRect()
      pinch = {
        startView: view,
        startDistance: distanceOfPointers(pointers),
        startAnchor: screenToWorld2D(midpoint, view, bounds.width, bounds.height),
      }
      drag = null
      suppressAfterPinch = true
      pendingPoints = []
      renderCanvas()
      return
    }

    const screen = svgScreenPoint(event)
    const world = snap(currentWorldPoint(screen))
    const target = event.target instanceof Element
      ? event.target.closest('[data-object-id]')
      : null
    const hitId = target?.getAttribute('data-object-id') ?? null
    drag = {
      pointerId: event.pointerId,
      startClient: screen,
      startWorld: world,
      endWorld: world,
      startView: view,
      tool: activeTool,
      hitId,
      moved: false,
    }
    coordinatesText.textContent = 'x: ' + format(world[0]) + ' · y: ' + format(world[1])
    renderCanvas()
  })

  canvas.addEventListener('pointermove', (event) => {
    const screen = svgScreenPoint(event)
    if (pointers.has(event.pointerId)) pointers.set(event.pointerId, screen)

    if (pinch && pointers.size >= 2) {
      const bounds = canvas.getBoundingClientRect()
      view = pinchView2D(
        pinch.startView,
        pinch.startAnchor,
        pinch.startDistance,
        distanceOfPointers(pointers),
        centerOfPointers(pointers),
        bounds.width,
        bounds.height,
      )
      renderCanvas()
      return
    }

    if (!drag || drag.pointerId !== event.pointerId) {
      if (activeTool !== 'select' && activeTool !== 'pan') {
        const world = snap(currentWorldPoint(screen))
        coordinatesText.textContent = 'x: ' + format(world[0]) + ' · y: ' + format(world[1])
        if (activeTool === 'triangle' && pendingPoints.length > 0) {
          drag = {
            pointerId: event.pointerId,
            startClient: screen,
            startWorld: pendingPoints[pendingPoints.length - 1],
            endWorld: world,
            startView: view,
            tool: activeTool,
            hitId: null,
            moved: true,
          }
          renderCanvas()
          drag = null
        }
      }
      return
    }

    const deltaX = screen.x - drag.startClient.x
    const deltaY = screen.y - drag.startClient.y
    if (Math.hypot(deltaX, deltaY) > 4) drag.moved = true

    if (drag.tool === 'pan' && drag.moved) {
      const bounds = canvas.getBoundingClientRect()
      view = panViewByPixels2D(drag.startView, deltaX, deltaY, bounds.width, bounds.height)
    } else if (drag.tool !== 'select') {
      drag.endWorld = snap(currentWorldPoint(screen))
    }

    const worldPointer = snap(currentWorldPoint(screen))
    coordinatesText.textContent = 'x: ' + format(worldPointer[0]) + ' · y: ' + format(worldPointer[1])
    renderCanvas()
  })

  function finishPointer(event: PointerEvent, cancelled: boolean): void {
    const screen = svgScreenPoint(event)
    if (pointers.has(event.pointerId)) pointers.delete(event.pointerId)

    if (pinch || suppressAfterPinch) {
      pinch = null
      suppressAfterPinch = pointers.size > 0
      drag = null
      renderCanvas()
      if (canvas.hasPointerCapture(event.pointerId)) {
        try { canvas.releasePointerCapture(event.pointerId) } catch { /* Already released by the browser. */ }
      }
      return
    }

    if (!drag || drag.pointerId !== event.pointerId) {
      if (canvas.hasPointerCapture(event.pointerId)) {
        try { canvas.releasePointerCapture(event.pointerId) } catch { /* Already released by the browser. */ }
      }
      return
    }

    const finished = drag
    drag = null
    if (!cancelled) {
      const endpoint = snap(currentWorldPoint(screen))
      if (finished.tool === 'select') {
        if (!finished.moved) updateSelection(finished.hitId)
      } else if (finished.tool === 'pan') {
        // Pan has already been applied during pointer movement.
      } else if (finished.tool === 'point') {
        if (!finished.moved) addPoint(finished.startWorld)
      } else if (['triangle', 'angle', 'arc', 'sector', 'angle-bisector'].includes(finished.tool)) {
        if (!finished.moved) {
          pendingPoints.push(finished.startWorld)
          if (pendingPoints.length === 3) {
            commitThreePointConstruction(finished.tool, pendingPoints)
          } else {
            const stepName = finished.tool === 'angle-bisector'
              ? ['angle vertex', 'first ray point', 'second ray point'][pendingPoints.length - 1]
              : finished.tool === 'arc' || finished.tool === 'sector'
                ? ['center', 'start point', 'end point'][pendingPoints.length - 1]
                : finished.tool === 'angle'
                  ? ['first point', 'angle vertex', 'second point'][pendingPoints.length - 1]
                  : ['first vertex', 'second vertex', 'third vertex'][pendingPoints.length - 1]
            setStatus('Tap ' + stepName + ' (' + pendingPoints.length + ' of 3).')
          }
        }
      } else if (['tangent', 'parallel', 'perpendicular', 'intersection'].includes(finished.tool)) {
        if (!finished.moved) commitClickConstruction(finished.tool, finished.startWorld, finished.hitId)
        else setStatus('Tap once to place the construction point or select the second object.')
      } else {
        commitDragShape(finished.tool, finished.startWorld, endpoint)
      }
    } else {
      pendingPoints = []
      setStatus('The unfinished construction was cancelled.')
    }

    render()
    if (canvas.hasPointerCapture(event.pointerId)) {
      try { canvas.releasePointerCapture(event.pointerId) } catch { /* Already released by the browser. */ }
    }
  }

  canvas.addEventListener('pointerup', (event) => finishPointer(event, false))
  canvas.addEventListener('pointercancel', (event) => finishPointer(event, true))
  canvas.addEventListener('lostpointercapture', (event) => {
    if (drag?.pointerId === event.pointerId) {
      drag = null
      pendingPoints = []
      renderCanvas()
    }
  })

  canvas.addEventListener('wheel', (event) => {
    event.preventDefault()
    const screen = svgScreenPoint(event)
    const anchor = currentWorldPoint(screen)
    setView(zoomViewAt2D(view, anchor, event.deltaY < 0 ? 0.9 : 1.1))
  }, { passive: false })

  function onKeyDown(event: KeyboardEvent): void {
    if (!isActive) return
    const target = event.target
    if (
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement ||
      target instanceof HTMLSelectElement ||
      (target instanceof HTMLElement && target.isContentEditable)
    ) return

    const key = event.key.toLowerCase()
    const modifier = event.ctrlKey || event.metaKey
    if (modifier && key === 'z' && event.shiftKey) {
      event.preventDefault()
      redo()
    } else if (modifier && key === 'z') {
      event.preventDefault()
      undo()
    } else if (modifier && key === 'y') {
      event.preventDefault()
      redo()
    } else if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault()
      deleteSelection()
    } else if (event.key === 'Escape') {
      selectedId = null
      pendingPoints = []
      drag = null
      render()
      setStatus('Selection and unfinished construction cleared.')
    } else if (key === 's') selectTool('select')
    else if (key === 'p') selectTool('point')
    else if (key === 'g') selectTool('segment')
    else if (key === 'l') selectTool('line')
    else if (key === 'r') selectTool('ray')
    else if (key === 'c') selectTool('circle')
    else if (key === 't') selectTool('triangle')
    else if (key === 'n') selectTool('regular-polygon')
    else if (key === 'w') selectTool('star-polygon')
    else if (key === 'a') selectTool('arc')
    else if (key === 'e') selectTool('sector')
    else if (key === 'm') selectTool('angle')
    else if (key === 'b') selectTool('angle-bisector')
    else if (key === 'j') selectTool('tangent')
    else if (key === 'v') selectTool('parallel')
    else if (key === 'd') selectTool('perpendicular')
    else if (key === 'i') selectTool('intersection')
    else if (key === 'h') selectTool('pan')
  }
  window.addEventListener('keydown', onKeyDown)

  sidesInput.addEventListener('change', () => {
    const value = Number(sidesInput.value)
    if (!Number.isInteger(value) || value < 3 || value > 512) {
      sidesInput.setAttribute('aria-invalid', 'true')
      setStatus('A regular polygon needs between 3 and 512 sides.', 'warning')
      return
    }
    sidesInput.removeAttribute('aria-invalid')
    if (activeTool === 'regular-polygon' || activeTool === 'star-polygon') setStatus('Drag from the center to set the circumradius.')
  })

  stepInput.addEventListener('change', () => {
    const value = readStarStep()
    if (!value) {
      stepInput.setAttribute('aria-invalid', 'true')
      setStatus('Star skip step must be an integer of at least 2.', 'warning')
      return
    }
    stepInput.removeAttribute('aria-invalid')
    if (activeTool === 'star-polygon') setStatus('Drag from the star center to its circumradius.')
  })

  render()
  selectTool('select')
  const resizeObserver = typeof ResizeObserver !== 'undefined'
    ? new ResizeObserver(() => renderCanvas())
    : null
  resizeObserver?.observe(canvas)
  window.addEventListener('resize', renderCanvas)

  canvas.addEventListener('keydown', (event) => {
    const target = event.target
    if (!(target instanceof Element) || !target.closest('[data-object-id]')) return
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      const object = target.closest('[data-object-id]')
      updateSelection(object?.getAttribute('data-object-id') ?? null)
    }
  })

  snapInput.addEventListener('change', () => {
    setStatus(snapInput.checked ? 'Grid snapping enabled at one-unit intervals.' : 'Grid snapping disabled.')
  })

  return {
    setActive(active: boolean): void {
      isActive = active
      if (!active) {
        drag = null
        pinch = null
        pointers.clear()
        pendingPoints = []
      }
      if (active) {
        setStatus('2D Construction · ' + entities.length + ' object(s) · ' + activeTool + ' tool')
        renderCanvas()
      }
    },
    getStatus(): string {
      return statusText.textContent ?? '2D Construction'
    },
  }
}
