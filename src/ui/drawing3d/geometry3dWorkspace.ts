import {
  createHistory,
  currentHistoryValue,
  pushHistory,
  undoHistory,
  redoHistory,
  canUndoHistory,
  canRedoHistory,
} from '../drawing2d/history'
import { DRAWING_COLORS, type WorkspaceColor } from '../drawing2d/model'
import {
  DEFAULT_GEOMETRY3D_PARAMETERS,
  createGeometry3DObject,
  createUniqueDuplicateName,
  duplicateGeometry3DObject,
  measureGeometry3DObject,
  type Geometry3DParameters,
  type Geometry3DTool,
} from './geometry3dModel'
import type { Geometry3DSceneObject } from '../../shared/geometry3dScene'
import { createPlane3, measurePolyhedralMesh3, objectTransformMatrix4, sectionPolyhedralMesh3, transformPoint3 } from '../../core/geometry3d'
import type { Point3, PolyhedralMesh3 } from '../../core/geometry3d/types'
import {
  parseGeometry3DProject,
  serializeGeometry3DProject,
  type Geometry3DProjectDocument,
} from './geometry3dProject'
import type { Geometry3DViewerController } from '../../viewer/createGeometry3DViewer'

const STYLE_ID = 'polyforge-geometry3d-workspace-styles'
const PROJECT_STORAGE_KEY = 'polyforge.geometry3d.project.v1'

const TOOL_DEFINITIONS: readonly { tool: Geometry3DTool; label: string; symbol: string; hint: string }[] = [
  { tool: 'sphere3', label: 'Sphere', symbol: '◉', hint: 'Create a sphere from its center and radius.' },
  { tool: 'box3', label: 'Box', symbol: '▣', hint: 'Create a cuboid using width, height and depth.' },
  { tool: 'cylinder3', label: 'Cylinder', symbol: '▤', hint: 'Create a cylinder along the vertical Z axis.' },
  { tool: 'cone3', label: 'Cone', symbol: '△', hint: 'Create a cone with a circular base.' },
  { tool: 'prism', label: 'Prism', symbol: '⬡', hint: 'Create a regular polygonal prism.' },
  { tool: 'pyramid', label: 'Pyramid', symbol: '⟁', hint: 'Create a regular polygonal pyramid.' },
]

interface ParameterInputs {
  readonly centerX: HTMLInputElement
  readonly centerY: HTMLInputElement
  readonly centerZ: HTMLInputElement
  readonly radius: HTMLInputElement
  readonly width: HTMLInputElement
  readonly height: HTMLInputElement
  readonly depth: HTMLInputElement
  readonly sides: HTMLInputElement
}

interface Geometry3DWorkspaceSnapshot {
  readonly objects: readonly Geometry3DSceneObject[]
  readonly sectionLoop: readonly Point3[] | null
}

export interface Geometry3DWorkspaceController {
  readonly sceneHost: HTMLElement
  connectViewer(viewer: Geometry3DViewerController): void
  select(id: string | null): void
  setActive(active: boolean): void
  getStatus(): string
  showError(message: string): void
}

function ensureStyles(): void {
  if (document.getElementById(STYLE_ID)) return
  const style = document.createElement('style')
  style.id = STYLE_ID
  style.textContent = `
    .pf-geometry3d-host {
      position: absolute;
      inset: 0;
      min-width: 0;
      min-height: 0;
      overflow: hidden;
      background: #080f18;
    }
    .pf-geometry3d-host[hidden] { display: none !important; }
    .pf-g3d {
      display: grid;
      grid-template-columns: 72px minmax(0, 1fr) 260px;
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
    .pf-g3d__tools {
      display: flex;
      flex-direction: column;
      align-items: stretch;
      gap: 5px;
      padding: 10px 7px;
      border-right: 1px solid rgba(148, 163, 184, 0.12);
      background: rgba(10, 18, 27, 0.88);
      overflow-y: auto;
    }
    .pf-g3d__tools-label {
      margin: 4px 0 5px;
      color: #627588;
      font-size: 9px;
      font-weight: 750;
      letter-spacing: 0.12em;
      text-align: center;
      text-transform: uppercase;
    }
    .pf-g3d__tool {
      display: grid;
      min-height: 50px;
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
    .pf-g3d__tool-symbol {
      display: grid;
      width: 26px;
      height: 26px;
      place-items: center;
      color: #cbd9e7;
      font-size: 19px;
      font-weight: 650;
      line-height: 1;
    }
    .pf-g3d__tool:hover {
      border-color: rgba(148, 163, 184, 0.18);
      color: #e5edf5;
      background: rgba(148, 163, 184, 0.06);
    }
    .pf-g3d__tool[aria-pressed="true"] {
      border-color: rgba(45, 212, 191, 0.38);
      color: #99f6e4;
      background: rgba(45, 212, 191, 0.11);
      box-shadow: inset 0 0 0 1px rgba(45, 212, 191, 0.05);
    }
    .pf-g3d__tool:focus-visible,
    .pf-g3d__button:focus-visible,
    .pf-g3d__input:focus-visible,
    .pf-g3d__swatch:focus-visible {
      outline: 2px solid #5eead4;
      outline-offset: 2px;
    }
    .pf-g3d__main {
      display: grid;
      grid-template-rows: auto minmax(0, 1fr) auto;
      min-width: 0;
      min-height: 0;
      overflow: hidden;
    }
    .pf-g3d__toolbar {
      display: flex;
      align-items: center;
      gap: 7px;
      flex-wrap: wrap;
      min-height: 54px;
      padding: 7px 11px;
      border-bottom: 1px solid rgba(148, 163, 184, 0.12);
      background: rgba(12, 21, 31, 0.9);
    }
    .pf-g3d__group {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding-right: 9px;
      border-right: 1px solid rgba(148, 163, 184, 0.13);
    }
    .pf-g3d__group:last-child { border-right: 0; }
    .pf-g3d__project-file { display: none !important; }
    .pf-g3d__button {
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
      font-size: 10px;
      cursor: pointer;
      touch-action: manipulation;
      white-space: nowrap;
    }
    .pf-g3d__button--primary {
      border-color: rgba(45, 212, 191, 0.35);
      color: #99f6e4;
      background: rgba(45, 212, 191, 0.11);
    }
    .pf-g3d__button:hover:not(:disabled) {
      border-color: rgba(94, 234, 212, 0.36);
      color: #99f6e4;
    }
    .pf-g3d__button:disabled { opacity: 0.35; cursor: not-allowed; }
    .pf-g3d__param[hidden] { display: none !important; }
    .pf-g3d__param {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      color: #8294a8;
      font-size: 9px;
      white-space: nowrap;
    }
    .pf-g3d__input {
      width: 54px;
      height: 30px;
      padding: 0 6px;
      border: 1px solid rgba(148, 163, 184, 0.2);
      border-radius: 7px;
      color: #e5edf5;
      background: #0c1722;
      font: inherit;
      font-size: 10px;
      font-variant-numeric: tabular-nums;
    }
    .pf-g3d__swatches { display: inline-flex; align-items: center; gap: 5px; }
    .pf-g3d__swatch {
      width: 19px;
      height: 19px;
      padding: 0;
      border: 2px solid rgba(255,255,255,0.18);
      border-radius: 50%;
      background: var(--swatch-color);
      cursor: pointer;
    }
    .pf-g3d__swatch[aria-pressed="true"] {
      outline: 2px solid #e2e8f0;
      outline-offset: 2px;
    }
    .pf-g3d__scene-wrap {
      position: relative;
      display: grid;
      min-width: 0;
      min-height: 0;
      padding: 9px;
      overflow: hidden;
    }
    .pf-g3d__scene {
      position: relative;
      width: 100%;
      height: 100%;
      min-width: 0;
      min-height: 0;
      overflow: hidden;
      border: 1px solid rgba(148, 163, 184, 0.17);
      border-radius: 12px;
      background: #08111b;
      touch-action: none;
    }
    .pf-g3d__scene canvas { display: block; width: 100%; height: 100%; touch-action: none; }
    .pf-g3d__scene-hint {
      position: absolute;
      left: 13px;
      bottom: 12px;
      padding: 6px 9px;
      border: 1px solid rgba(148, 163, 184, 0.14);
      border-radius: 7px;
      color: #70849a;
      background: rgba(8, 15, 23, 0.72);
      font-size: 10px;
      pointer-events: none;
    }
    .pf-g3d__empty {
      position: absolute;
      inset: 0;
      display: grid;
      place-content: center;
      gap: 9px;
      padding: 25px;
      color: #8799ac;
      text-align: center;
      pointer-events: none;
    }
    .pf-g3d__empty[hidden] { display: none; }
    .pf-g3d__empty strong {
      color: #d7e5f1;
      font-size: 17px;
      font-weight: 700;
    }
    .pf-g3d__empty span { font-size: 11px; line-height: 1.6; }
    .pf-g3d__status {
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
    .pf-g3d__inspector {
      min-width: 0;
      padding: 15px 14px;
      border-left: 1px solid rgba(148, 163, 184, 0.12);
      background: rgba(11, 19, 28, 0.88);
      overflow-y: auto;
    }
    .pf-g3d__kicker {
      margin: 1px 0 6px;
      color: #5eead4;
      font-size: 9px;
      font-weight: 750;
      letter-spacing: 0.13em;
      text-transform: uppercase;
    }
    .pf-g3d__title {
      margin: 0 0 13px;
      color: #e5edf5;
      font-size: 15px;
      font-weight: 700;
    }
    .pf-g3d__empty-copy {
      margin: 0;
      color: #73869a;
      font-size: 11px;
      line-height: 1.65;
    }
    .pf-g3d__metrics { margin: 0; }
    .pf-g3d__transform-panel {
      display: grid;
      gap: 8px;
      margin-top: 16px;
      padding-top: 12px;
      border-top: 1px solid rgba(148, 163, 184, 0.15);
    }
    .pf-g3d__transform-title {
      margin: 0;
      color: #cbd9e7;
      font-size: 11px;
      font-weight: 700;
    }
    .pf-g3d__transform-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 7px;
    }
    .pf-g3d__transform-grid .pf-g3d__param {
      justify-content: space-between;
      min-width: 0;
    }
    .pf-g3d__transform-grid .pf-g3d__input {
      width: 64px;
    }
    .pf-g3d__metric {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      padding: 9px 0;
      border-top: 1px solid rgba(148, 163, 184, 0.1);
      font-size: 10px;
    }
    .pf-g3d__metric dt { color: #8799ac; }
    .pf-g3d__metric dd {
      margin: 0;
      color: #e2e8f0;
      font-weight: 650;
      font-variant-numeric: tabular-nums;
      text-align: right;
      overflow-wrap: anywhere;
      max-width: 58%;
    }
    .pf-g3d__note {
      margin: 14px 0 0;
      padding: 9px;
      border: 1px solid rgba(45, 212, 191, 0.15);
      border-radius: 8px;
      color: #93a8ba;
      background: rgba(45, 212, 191, 0.05);
      font-size: 10px;
      line-height: 1.5;
    }
    .pf-g3d__note strong { color: #99f6e4; }
    .pf-g3d__error {
      position: absolute;
      top: 16px;
      left: 16px;
      z-index: 5;
      max-width: min(390px, calc(100% - 32px));
      margin-top: 12px;
      padding: 10px;
      border: 1px solid rgba(248, 113, 113, 0.25);
      border-radius: 8px;
      color: #fca5a5;
      background: rgba(127, 29, 29, 0.15);
      font-size: 10px;
      line-height: 1.5;
    }
    @media (max-width: 900px) {
      .pf-g3d { grid-template-columns: 62px minmax(0, 1fr) 220px; }
      .pf-g3d__tools { padding: 8px 5px; }
      .pf-g3d__tool { min-height: 45px; font-size: 8px; }
      .pf-g3d__inspector { padding: 12px 10px; }
      .pf-g3d__input { width: 48px; }
    }
    @media (max-width: 680px) {
      .pf-g3d { grid-template-columns: 54px minmax(0, 1fr); }
      .pf-g3d__inspector {
        position: absolute;
        right: 15px;
        bottom: 43px;
        z-index: 4;
        width: min(205px, calc(100vw - 90px));
        max-height: 33%;
        padding: 9px 11px;
        border: 1px solid rgba(148, 163, 184, 0.2);
        border-radius: 11px;
        background: rgba(11, 19, 28, 0.94);
        box-shadow: 0 12px 30px rgba(0,0,0,0.25);
        backdrop-filter: blur(12px);
      }
      .pf-g3d__title { margin-bottom: 5px; font-size: 13px; }
      .pf-g3d__metric { padding: 5px 0; font-size: 9px; }
      .pf-g3d__transform-grid .pf-g3d__input { width: 54px; }
      .pf-g3d__note { display: none; }
      .pf-g3d__toolbar { gap: 5px; padding: 6px; }
      .pf-g3d__group { gap: 4px; padding-right: 5px; }
      .pf-g3d__button { min-height: 32px; padding: 0 7px; font-size: 9px; }
      .pf-g3d__param { gap: 3px; font-size: 8px; }
      .pf-g3d__input { width: 41px; height: 28px; padding: 0 4px; }
      .pf-g3d__swatch { width: 17px; height: 17px; }
      .pf-g3d__scene-wrap { padding: 6px; }
      .pf-g3d__scene-hint { left: 10px; bottom: 10px; font-size: 9px; }
    }
    @media (max-width: 390px) {
      .pf-g3d__tools-label { font-size: 7px; letter-spacing: .07em; }
      .pf-g3d__tool-symbol { width: 23px; height: 23px; font-size: 16px; }
      .pf-g3d__toolbar { min-height: 45px; }
    }
    @media (prefers-reduced-motion: reduce) {
      .pf-g3d *, .pf-g3d *::before, .pf-g3d *::after { transition: none !important; }
    }
  `
  document.head.appendChild(style)
}

function makeElement<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag)
  if (className) element.className = className
  if (text !== undefined) element.textContent = text
  return element
}

function makeButton(label: string, ariaLabel: string, className = ''): HTMLButtonElement {
  const button = makeElement('button', 'pf-g3d__button' + (className ? ' ' + className : ''), label)
  button.type = 'button'
  button.setAttribute('aria-label', ariaLabel)
  return button
}

function createNumberInput(label: string, value: number, step = 'any'): {
  readonly wrapper: HTMLLabelElement
  readonly input: HTMLInputElement
} {
  const wrapper = makeElement('label', 'pf-g3d__param')
  const labelText = makeElement('span', undefined, label)
  const input = makeElement('input', 'pf-g3d__input')
  input.type = 'number'
  input.step = step
  input.value = String(value)
  input.setAttribute('aria-label', label)
  wrapper.append(labelText, input)
  return { wrapper, input }
}

export function mountGeometry3DWorkspace(
  host: HTMLElement,
  onStatusChange: (status: string) => void = () => undefined,
): Geometry3DWorkspaceController {
  ensureStyles()
  host.classList.add('pf-geometry3d-host')

  const root = makeElement('div', 'pf-g3d')
  const tools = makeElement('aside', 'pf-g3d__tools')
  tools.setAttribute('aria-label', '3D geometry tools')
  tools.appendChild(makeElement('p', 'pf-g3d__tools-label', 'Solids'))

  const main = makeElement('section', 'pf-g3d__main')
  main.setAttribute('aria-label', '3D geometry workspace')
  const toolbar = makeElement('div', 'pf-g3d__toolbar')

  const historyGroup = makeElement('div', 'pf-g3d__group')
  const undoButton = makeButton('↶', 'Undo last 3D geometry change')
  const redoButton = makeButton('↷', 'Redo 3D geometry change')
  const duplicateButton = makeButton('Duplicate', 'Duplicate selected 3D object (Shift+D)')
  duplicateButton.title = 'Duplicate selected object · Shift+D'
  duplicateButton.setAttribute('aria-keyshortcuts', 'Shift+D')
  const deleteButton = makeButton('Delete', 'Delete selected 3D object')
  historyGroup.append(undoButton, redoButton, duplicateButton, deleteButton)

  const centerGroup = makeElement('div', 'pf-g3d__group')
  const centerX = createNumberInput('X', DEFAULT_GEOMETRY3D_PARAMETERS.center[0])
  const centerY = createNumberInput('Y', DEFAULT_GEOMETRY3D_PARAMETERS.center[1])
  const centerZ = createNumberInput('Z', DEFAULT_GEOMETRY3D_PARAMETERS.center[2])
  centerGroup.append(centerX.wrapper, centerY.wrapper, centerZ.wrapper)

  const dimensionGroup = makeElement('div', 'pf-g3d__group')
  const radius = createNumberInput('R', DEFAULT_GEOMETRY3D_PARAMETERS.radius)
  const width = createNumberInput('W', DEFAULT_GEOMETRY3D_PARAMETERS.width)
  const height = createNumberInput('H', DEFAULT_GEOMETRY3D_PARAMETERS.height)
  const depth = createNumberInput('D', DEFAULT_GEOMETRY3D_PARAMETERS.depth)
  const sides = createNumberInput('Sides', DEFAULT_GEOMETRY3D_PARAMETERS.sides, '1')
  dimensionGroup.append(radius.wrapper, width.wrapper, height.wrapper, depth.wrapper, sides.wrapper)

  const colorGroup = makeElement('div', 'pf-g3d__group')
  colorGroup.setAttribute('role', 'group')
  colorGroup.setAttribute('aria-label', 'Geometry color')
  const swatches = makeElement('div', 'pf-g3d__swatches')
  colorGroup.appendChild(swatches)

  const viewGroup = makeElement('div', 'pf-g3d__group')
  const fitButton = makeButton('Fit', 'Fit all 3D objects in the scene')
  const resetButton = makeButton('Reset view', 'Reset the 3D camera')
  viewGroup.append(fitButton, resetButton)

  const createButton = makeButton('＋ Create', 'Create the selected 3D primitive', 'pf-g3d__button--primary')
  const updateButton = makeButton('Apply', 'Apply dimension changes to the selected 3D object')
  const projectGroup = makeElement('div', 'pf-g3d__group')
  const saveProjectButton = makeButton('Save', 'Save the current 3D project on this device')
  const exportProjectButton = makeButton('Export JSON', 'Download the current 3D project as a JSON file')
  const openProjectButton = makeButton('Open', 'Open a saved Geometry Studio project file')
  const projectFileInput = makeElement('input', 'pf-g3d__project-file')
  projectFileInput.type = 'file'
  projectFileInput.accept = 'application/json,.json'
  projectFileInput.setAttribute('aria-label', 'Choose a Geometry Studio project file')
  projectGroup.append(saveProjectButton, exportProjectButton, openProjectButton, projectFileInput)
  toolbar.append(historyGroup, centerGroup, dimensionGroup, colorGroup, viewGroup, projectGroup, createButton, updateButton)

  const sceneWrap = makeElement('div', 'pf-g3d__scene-wrap')
  const sceneHost = makeElement('div', 'pf-g3d__scene')
  sceneHost.setAttribute('aria-label', 'Interactive 3D model canvas')
  const empty = makeElement('div', 'pf-g3d__empty')
  empty.append(
    makeElement('strong', undefined, 'Build your first 3D model'),
    makeElement('span', undefined, 'Choose a primitive from the left tool rail, set its dimensions, then select Create. Drag to orbit and use two fingers to zoom and pan.'),
  )
  const sceneError = makeElement('div', 'pf-g3d__error')
  sceneError.hidden = true
  const sceneHint = makeElement('span', 'pf-g3d__scene-hint', 'Drag · Orbit     Two fingers · Zoom + Pan')
  sceneHint.setAttribute('aria-hidden', 'true')
  sceneWrap.append(sceneHost, empty, sceneError, sceneHint)

  const statusBar = makeElement('div', 'pf-g3d__status')
  const statusText = makeElement('span', undefined, '3D Geometry · Choose a primitive to begin.')
  const objectCountText = makeElement('span', undefined, '0 objects')
  statusBar.append(statusText, objectCountText)
  main.append(toolbar, sceneWrap, statusBar)

  const inspector = makeElement('aside', 'pf-g3d__inspector')
  inspector.setAttribute('aria-label', '3D object properties and measurements')
  root.append(tools, main, inspector)
  host.replaceChildren(root)

  const parameterInputs: ParameterInputs = {
    centerX: centerX.input,
    centerY: centerY.input,
    centerZ: centerZ.input,
    radius: radius.input,
    width: width.input,
    height: height.input,
    depth: depth.input,
    sides: sides.input,
  }

  let viewer: Geometry3DViewerController | null = null
  let activeTool: Geometry3DTool = 'sphere3'
  let activeColor: WorkspaceColor = DRAWING_COLORS[0]
  let selectedId: string | null = null
  let initialProject: Geometry3DProjectDocument | null = null
  let projectLoadWarning: string | null = null
  try {
    const saved = window.localStorage.getItem(PROJECT_STORAGE_KEY)
    if (saved) initialProject = parseGeometry3DProject(saved)
  } catch (error) {
    projectLoadWarning = error instanceof Error ? error.message : 'A saved project could not be loaded.'
  }
  let objects: readonly Geometry3DSceneObject[] = initialProject?.objects ?? []
  let sectionLoop: readonly Point3[] | null = initialProject?.sectionLoop ?? null
  let history = createHistory<Geometry3DWorkspaceSnapshot>({ objects, sectionLoop })
  let sequence = objects.reduce((maximum, object) => {
    const match = /^solid-(\\d+)$/.exec(object.id)
    return match ? Math.max(maximum, Number(match[1])) : maximum
  }, 0)
  let active = true
  const toolButtons = new Map<Geometry3DTool, HTMLButtonElement>()
  const colorButtons = new Map<WorkspaceColor, HTMLButtonElement>()

  function setStatus(message: string): void {
    statusText.textContent = message
    onStatusChange(message)
  }

  function persistProject(showStatus = false): boolean {
    try {
      const serialized = serializeGeometry3DProject(objects, sectionLoop)
      window.localStorage.setItem(PROJECT_STORAGE_KEY, serialized)
      if (showStatus) setStatus('Project saved on this device.')
      return true
    } catch (error) {
      const message = error instanceof Error ? error.message : 'The project could not be saved.'
      if (showStatus) setStatus('Local save failed: ' + message)
      return false
    }
  }

  function updateButtons(): void {
    undoButton.disabled = !canUndoHistory(history)
    redoButton.disabled = !canRedoHistory(history)
    deleteButton.disabled = !selectedId || !objects.some((object) => object.id === selectedId)
    duplicateButton.disabled = !selectedId || !objects.some((object) => object.id === selectedId)
    updateButton.disabled = !selectedId || !objects.some((object) => object.id === selectedId)
    objectCountText.textContent = objects.length + (objects.length === 1 ? ' object' : ' objects')
    empty.hidden = objects.length > 0
    setParameterVisibility(activeTool)
    for (const [tool, button] of toolButtons) {
      button.setAttribute('aria-pressed', tool === activeTool ? 'true' : 'false')
    }
    for (const [color, button] of colorButtons) {
      button.setAttribute('aria-pressed', color === activeColor ? 'true' : 'false')
    }
  }

  function findSelected(): Geometry3DSceneObject | undefined {
    return selectedId ? objects.find((object) => object.id === selectedId) : undefined
  }

  function renderInspector(): void {
    inspector.replaceChildren()
    const selected = findSelected()
    inspector.append(
      makeElement('p', 'pf-g3d__kicker', selected ? 'Object inspector' : 'Workspace'),
      makeElement('h2', 'pf-g3d__title', selected ? selected.name : 'No selection'),
    )

    if (!selected) {
      inspector.append(
        makeElement('p', 'pf-g3d__empty-copy', 'Create a solid and tap it in the scene to inspect its exact dimensions, surface area, volume and centroid.'),
        makeElement('p', 'pf-g3d__note', 'Coordinates are unit-neutral. All measurements use the geometric model, not the rendered pixels.'),
      )
      if (sectionLoop) {
        const clearSection = makeButton('Clear section', 'Remove the current section overlay')
        clearSection.addEventListener('click', () => commitSection(null, 'Section overlay removed. Undo is available.'))
        inspector.appendChild(clearSection)
      }
      return
    }

    const metrics = makeElement('dl', 'pf-g3d__metrics')
    for (const item of measureGeometry3DObject(selected)) {
      const row = makeElement('div', 'pf-g3d__metric')
      row.append(makeElement('dt', undefined, item.label), makeElement('dd', undefined, item.value))
      metrics.appendChild(row)
    }
    const centerNote = makeElement('p', 'pf-g3d__note')
    centerNote.textContent = 'Object id: ' + selected.id + '. Select a swatch to change its display color.'

    const transformPanel = makeElement('section', 'pf-g3d__transform-panel')
    transformPanel.appendChild(makeElement('h3', 'pf-g3d__transform-title', 'Position · Rotation · Scale'))
    const transformGrid = makeElement('div', 'pf-g3d__transform-grid')
    const transformInputs = [
      createNumberInput('Move X', selected.transform.translation[0]),
      createNumberInput('Move Y', selected.transform.translation[1]),
      createNumberInput('Move Z', selected.transform.translation[2]),
      createNumberInput('Rotate X°', selected.transform.rotationRadians[0] * 180 / Math.PI),
      createNumberInput('Rotate Y°', selected.transform.rotationRadians[1] * 180 / Math.PI),
      createNumberInput('Rotate Z°', selected.transform.rotationRadians[2] * 180 / Math.PI),
      createNumberInput('Scale ×', selected.transform.uniformScale),
    ]
    for (const field of transformInputs) transformGrid.appendChild(field.wrapper)
    const applyTransformButton = makeButton('Apply transform', 'Apply position, rotation and uniform scale to the selected object', 'pf-g3d__button--primary')
    applyTransformButton.addEventListener('click', () => {
      try {
        const values = transformInputs.map((field) => Number(field.input.value))
        if (values.some((value) => !Number.isFinite(value))) {
          throw new RangeError('All transform values must be finite numbers.')
        }
        if (values[6] <= 0) throw new RangeError('Uniform scale must be greater than zero.')
        const updated: Geometry3DSceneObject = {
          ...selected,
          transform: {
            translation: [values[0], values[1], values[2]],
            rotationRadians: [values[3], values[4], values[5]].map((value) => value * Math.PI / 180) as [number, number, number],
            uniformScale: values[6],
          },
        }
        const next = objects.map((object) => object.id === selected.id ? updated : object)
        if (selected.geometry.kind === 'polyhedral-mesh3') sectionLoop = null
        commit(next, selected.id, '3D transform applied. Undo is available.')
      } catch (error) {
        setStatus(error instanceof Error ? error.message : 'The 3D transform could not be applied.')
      }
    })
    transformPanel.append(transformGrid, applyTransformButton)

    if (selected.geometry.kind === 'polyhedral-mesh3') {
      const selectedMesh = selected.geometry
      const sectionPanel = makeElement('section', 'pf-g3d__transform-panel')
      sectionPanel.appendChild(makeElement('h3', 'pf-g3d__transform-title', 'Plane section'))
      const sectionControls = makeElement('div', 'pf-g3d__transform-grid')
      const axisLabel = makeElement('label', 'pf-g3d__param')
      axisLabel.appendChild(makeElement('span', undefined, 'Normal'))
      const axisSelect = makeElement('select', 'pf-g3d__input')
      for (const axis of ['X', 'Y', 'Z']) {
        const option = makeElement('option', undefined, axis)
        option.value = axis.toLowerCase()
        axisSelect.appendChild(option)
      }
      axisSelect.value = 'y'
      axisLabel.appendChild(axisSelect)
      const offsetField = createNumberInput('Offset', 0)
      sectionControls.append(axisLabel, offsetField.wrapper)
      const createSectionButton = makeButton('Create section', 'Calculate the selected mesh section', 'pf-g3d__button--primary')
      const clearSectionButton = makeButton('Clear section', 'Remove the current section overlay')
      clearSectionButton.disabled = sectionLoop === null
      createSectionButton.addEventListener('click', () => {
        const offset = Number(offsetField.input.value)
        if (!Number.isFinite(offset)) {
          setStatus('Section offset must be a finite number.')
          return
        }
        try {
          const mesh = selectedMesh
          const pivot = measurePolyhedralMesh3(mesh).centroid
          const matrix = objectTransformMatrix4(
            pivot,
            selected.transform.translation,
            selected.transform.rotationRadians,
            selected.transform.uniformScale,
          )
          const worldMesh: PolyhedralMesh3 = {
            ...mesh,
            vertices: mesh.vertices.map((point: Point3) => transformPoint3(point, matrix)),
          }
          const axis = axisSelect.value
          const plane = axis === 'x'
            ? createPlane3([offset, 0, 0], [1, 0, 0])
            : axis === 'z'
              ? createPlane3([0, 0, offset], [0, 0, 1])
              : createPlane3([0, offset, 0], [0, 1, 0])
          const result = sectionPolyhedralMesh3(worldMesh, plane)
          if (result.kind === 'none') {
            setStatus('The selected plane does not intersect this object.')
            return
          }
          commitSection(result.points, result.kind === 'loop'
            ? 'Closed section loop created (' + result.points.length + ' vertices). Undo is available.'
            : 'Tangent section contact created. Undo is available.')
        } catch (error) {
          setStatus(error instanceof Error ? error.message : 'The section could not be calculated.')
        }
      })
      clearSectionButton.addEventListener('click', () => {
        if (sectionLoop) commitSection(null, 'Section overlay removed. Undo is available.')
      })
      sectionPanel.append(sectionControls, createSectionButton, clearSectionButton)
      inspector.append(sectionPanel)
    }

    inspector.append(metrics, centerNote, transformPanel)
  }

  function render(): void {
    renderInspector()
    updateButtons()
  }

  function syncViewer(): void {
    viewer?.setObjects(objects)
    viewer?.setSelected(selectedId)
    viewer?.setSectionLoop(sectionLoop)
  }

  function commit(next: readonly Geometry3DSceneObject[], nextSelection: string | null, message: string): void {
    objects = next.slice()
    history = pushHistory(history, { objects, sectionLoop })
    const saved = persistProject()
    selectedId = nextSelection
    syncViewer()
    render()
    setStatus(saved ? message : message + ' Local autosave failed; use Export JSON to keep a copy.')
  }

  function commitSection(nextSection: readonly Point3[] | null, message: string): void {
    sectionLoop = nextSection ? nextSection.map((point) => [...point] as Point3) : null
    history = pushHistory(history, { objects, sectionLoop })
    const saved = persistProject()
    syncViewer()
    render()
    setStatus(saved ? message : message + ' Local autosave failed; use Export JSON to keep a copy.')
  }

  function readParameters(): Geometry3DParameters {
    const value = (input: HTMLInputElement, label: string): number => {
      const parsed = Number(input.value)
      if (!Number.isFinite(parsed)) throw new RangeError(label + ' must be a finite number')
      return parsed
    }
    return {
      center: [
        value(parameterInputs.centerX, 'Center X'),
        value(parameterInputs.centerY, 'Center Y'),
        value(parameterInputs.centerZ, 'Center Z'),
      ],
      radius: value(parameterInputs.radius, 'Radius'),
      width: value(parameterInputs.width, 'Width'),
      height: value(parameterInputs.height, 'Height'),
      depth: value(parameterInputs.depth, 'Depth'),
      sides: value(parameterInputs.sides, 'Sides'),
    }
  }

  function setParameterVisibility(tool: Geometry3DTool): void {
    radius.wrapper.hidden = tool === 'box3'
    width.wrapper.hidden = tool !== 'box3'
    height.wrapper.hidden = !['box3', 'cylinder3', 'cone3', 'prism', 'pyramid'].includes(tool)
    depth.wrapper.hidden = tool !== 'box3'
    sides.wrapper.hidden = tool !== 'prism' && tool !== 'pyramid'
  }

  function loadObjectParameters(object: Geometry3DSceneObject): void {
    const parameters = object.parameters
    parameterInputs.centerX.value = String(parameters.center[0])
    parameterInputs.centerY.value = String(parameters.center[1])
    parameterInputs.centerZ.value = String(parameters.center[2])
    parameterInputs.radius.value = String(parameters.radius ?? DEFAULT_GEOMETRY3D_PARAMETERS.radius)
    parameterInputs.width.value = String(parameters.size?.[0] ?? DEFAULT_GEOMETRY3D_PARAMETERS.width)
    parameterInputs.height.value = String(parameters.height ?? parameters.size?.[1] ?? DEFAULT_GEOMETRY3D_PARAMETERS.height)
    parameterInputs.depth.value = String(parameters.size?.[2] ?? DEFAULT_GEOMETRY3D_PARAMETERS.depth)
    parameterInputs.sides.value = String(parameters.sideCount ?? DEFAULT_GEOMETRY3D_PARAMETERS.sides)
    selectTool(parameters.primitive)
    const paletteColor = DRAWING_COLORS.find((color) => color === object.color)
    if (paletteColor) activeColor = paletteColor
  }

  function createObject(): void {
    try {
      sequence += 1
      const object = createGeometry3DObject(
        'solid-' + sequence,
        activeTool,
        readParameters(),
        activeColor,
      )
      commit([...objects, object], object.id, object.name + ' created.')
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'The 3D object could not be created.')
    }
  }

  function updateSelectedObject(): void {
    const selected = findSelected()
    if (!selected) return
    try {
      const replacement = {
        ...createGeometry3DObject(
          selected.id,
          activeTool,
          readParameters(),
          activeColor,
        ),
        transform: selected.transform,
      }
      const next = objects.map((object) => object.id === selected.id ? replacement : object)
      if (selected.geometry.kind === 'polyhedral-mesh3') sectionLoop = null
      commit(next, replacement.id, replacement.name + ' updated.')
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'The selected 3D object could not be updated.')
    }
  }

  function duplicateSelected(): void {
    const selected = findSelected()
    if (!selected) {
      setStatus('Select a 3D object before duplicating it.')
      return
    }

    let duplicateId: string
    do {
      sequence += 1
      duplicateId = 'solid-' + sequence
    } while (objects.some((object) => object.id === duplicateId))

    try {
      const duplicateName = createUniqueDuplicateName(
        selected.name,
        objects.map((object) => object.name),
      )
      const duplicate = duplicateGeometry3DObject(selected, duplicateId, duplicateName)
      if (selected.geometry.kind === 'polyhedral-mesh3') sectionLoop = null
      commit(
        [...objects, duplicate],
        duplicate.id,
        selected.name + ' duplicated 1 unit along +X. Adjust its position in the inspector.',
      )
    } catch (error) {
      sequence -= 1
      setStatus(error instanceof Error ? error.message : 'The selected object could not be duplicated.')
    }
  }

  function selectColor(color: WorkspaceColor): void {
    activeColor = color
    const selected = findSelected()
    if (selected) {
      const next = objects.map((object) => object.id === selected.id
        ? { ...object, color }
        : object)
      commit(next, selected.id, 'Selected object recolored.')
    } else {
      render()
      setStatus('New objects will use the selected color.')
    }
  }

  function selectTool(tool: Geometry3DTool): void {
    activeTool = tool
    setParameterVisibility(tool)
    const definition = TOOL_DEFINITIONS.find((item) => item.tool === tool)
    for (const [entry, button] of toolButtons) {
      button.setAttribute('aria-pressed', entry === tool ? 'true' : 'false')
    }
    setStatus(definition?.hint ?? 'Choose a 3D primitive.')
  }

  function select(id: string | null): void {
    selectedId = id && objects.some((object) => object.id === id) ? id : null
    const object = findSelected()
    if (object) loadObjectParameters(object)
    viewer?.setSelected(selectedId)
    render()
    if (object) {
      setStatus(object.name + ' selected. Change dimensions and choose Apply to edit it.')
    } else {
      setStatus('Selection cleared.')
    }
  }

  function deleteSelected(): void {
    if (!selectedId) return
    const selected = findSelected()
    const next = objects.filter((object) => object.id !== selectedId)
    if (next.length === objects.length) return
    if (selected?.geometry.kind === 'polyhedral-mesh3') sectionLoop = null
    commit(next, null, 'Selected object deleted. Undo is available.')
  }

  function undo(): void {
    if (!canUndoHistory(history)) return
    history = undoHistory(history)
    const snapshot = currentHistoryValue(history)
    objects = snapshot.objects
    sectionLoop = snapshot.sectionLoop
    const saved = persistProject()
    selectedId = null
    syncViewer()
    render()
    setStatus(saved ? 'Undid the last 3D modeling change.' : 'Undo completed, but local autosave failed; export a JSON copy.')
  }

  function redo(): void {
    if (!canRedoHistory(history)) return
    history = redoHistory(history)
    const snapshot = currentHistoryValue(history)
    objects = snapshot.objects
    sectionLoop = snapshot.sectionLoop
    const saved = persistProject()
    selectedId = null
    syncViewer()
    render()
    setStatus(saved ? 'Restored the 3D modeling change.' : 'Redo completed, but local autosave failed; export a JSON copy.')
  }

  for (const color of DRAWING_COLORS) {
    const swatch = makeElement('button', 'pf-g3d__swatch')
    swatch.type = 'button'
    swatch.style.setProperty('--swatch-color', color)
    swatch.setAttribute('aria-label', 'Use 3D object color ' + color)
    swatch.setAttribute('aria-pressed', color === activeColor ? 'true' : 'false')
    swatch.addEventListener('click', () => selectColor(color))
    colorButtons.set(color, swatch)
    swatches.appendChild(swatch)
  }

  for (const definition of TOOL_DEFINITIONS) {
    const button = makeElement('button', 'pf-g3d__tool')
    button.type = 'button'
    button.setAttribute('aria-label', definition.label + ' tool')
    button.setAttribute('aria-pressed', definition.tool === activeTool ? 'true' : 'false')
    const symbol = makeElement('span', 'pf-g3d__tool-symbol', definition.symbol)
    symbol.setAttribute('aria-hidden', 'true')
    button.append(symbol, makeElement('span', undefined, definition.label))
    button.addEventListener('click', () => selectTool(definition.tool))
    toolButtons.set(definition.tool, button)
    tools.appendChild(button)
  }

  undoButton.addEventListener('click', undo)
  redoButton.addEventListener('click', redo)
  duplicateButton.addEventListener('click', duplicateSelected)
  deleteButton.addEventListener('click', deleteSelected)
  fitButton.addEventListener('click', () => viewer?.fitToView())
  resetButton.addEventListener('click', () => {
    viewer?.fitToView()
    setStatus('Camera reset to fit the current scene.')
  })
  createButton.addEventListener('click', createObject)
  updateButton.addEventListener('click', updateSelectedObject)

  saveProjectButton.addEventListener('click', () => {
    persistProject(true)
  })

  exportProjectButton.addEventListener('click', () => {
    try {
      const serialized = serializeGeometry3DProject(objects, sectionLoop)
      const blob = new Blob([serialized], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const link = makeElement('a')
      link.href = url
      link.download = 'polyforge-geometry3d-project.json'
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      setStatus('Project JSON exported.')
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Project export failed.')
    }
  })

  openProjectButton.addEventListener('click', () => projectFileInput.click())
  projectFileInput.addEventListener('change', async () => {
    const file = projectFileInput.files?.[0]
    projectFileInput.value = ''
    if (!file) return
    try {
      if (file.size > 5 * 1024 * 1024) throw new Error('Project file exceeds the 5 MiB size limit.')
      const document = parseGeometry3DProject(await file.text())
      objects = document.objects
      sectionLoop = document.sectionLoop
      selectedId = null
      history = createHistory<Geometry3DWorkspaceSnapshot>({ objects, sectionLoop })
      sequence = objects.reduce((maximum, object) => {
        const match = /^solid-(\\d+)$/.exec(object.id)
        return match ? Math.max(maximum, Number(match[1])) : maximum
      }, 0)
      syncViewer()
      render()
      const saved = persistProject()
      setStatus(saved
        ? 'Project "' + document.name + '" opened and saved on this device.'
        : 'Project opened, but local autosave failed; export a JSON copy.')
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Project import failed.')
    }
  })

  function onKeyDown(event: KeyboardEvent): void {
    if (!active) return
    const target = event.target
    if (
      target instanceof HTMLButtonElement ||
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
    } else if (key === 'd' && event.shiftKey && !modifier) {
      event.preventDefault()
      duplicateSelected()
    } else if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault()
      deleteSelected()
    } else if (event.key === 'Escape') {
      select(null)
    } else if (key >= '1' && key <= '6') {
      selectTool(TOOL_DEFINITIONS[Number(key) - 1].tool)
    } else if (key === 'enter' && activeTool) {
      createObject()
    }
  }
  window.addEventListener('keydown', onKeyDown)

  render()
  selectTool(activeTool)
  if (projectLoadWarning) setStatus('Saved project was ignored: ' + projectLoadWarning)
  else if (objects.length > 0) setStatus('Restored ' + objects.length + ' object(s) from this device.')

  return {
    sceneHost,
    connectViewer(nextViewer): void {
      viewer = nextViewer
      sceneError.hidden = true
      viewer.setObjects(objects)
      viewer.setSelected(selectedId)
      viewer.setSectionLoop(sectionLoop)
      viewer.setActive(active)
    },
    select,
    setActive(isActive: boolean): void {
      active = isActive
      viewer?.setActive(isActive)
    },
    getStatus(): string {
      return statusText.textContent ?? '3D Geometry'
    },
    showError(message: string): void {
      sceneError.textContent = message
      sceneError.hidden = false
      setStatus('3D viewer unavailable. Use 2D Construction or retry with WebGL enabled.')
    },
  }
}
