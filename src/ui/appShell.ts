import { PLATONIC_SOLIDS } from '../core/polyhedra/platonicSolids'
import { createHelpDisclosure } from './helpPanel'
import { measurementInsetTop } from './measurementInset'

export type WorkspaceMode = '2d' | 'geometry3d' | 'polyhedra'

export interface AppShellElements {
  viewerHost: HTMLElement
  geometry3DHost: HTMLElement
  drawingHost: HTMLElement
  netPreviewHost: HTMLElement
  setPolyhedraView(view: '3d' | 'net'): void
  setWorkspace(mode: WorkspaceMode): void
  onWorkspaceChange(listener: (mode: WorkspaceMode) => void): void
  solidSelector: HTMLSelectElement
  stageBadge: HTMLElement
  workspaceHint: HTMLElement
  footerStatus: HTMLElement
}

const STYLE_ID = 'polyforge-app-shell-styles'
const HEADER_BOTTOM_VAR = '--pf-header-bottom'

function bindMeasurementInset(header: HTMLElement): void {
  const apply = () => {
    document.documentElement.style.setProperty(
      HEADER_BOTTOM_VAR,
      measurementInsetTop(header.getBoundingClientRect().bottom),
    )
  }

  apply()
  if (typeof ResizeObserver !== 'undefined') {
    const observer = new ResizeObserver(apply)
    observer.observe(header)
  }
  window.addEventListener('resize', apply)
}

function ensureStyles(): void {
  if (document.getElementById(STYLE_ID)) return

  const style = document.createElement('style')
  style.id = STYLE_ID
  style.textContent = `
    :root {
      color-scheme: dark;
      font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      background: #080d13;
      color: #e7edf5;
      font-synthesis: none;
      text-rendering: optimizeLegibility;
    }

    *, *::before, *::after { box-sizing: border-box; }

    html, body, #app {
      width: 100%;
      height: 100%;
      min-height: 100%;
      margin: 0;
    }

    body {
      overflow: hidden;
      background: #080d13;
    }

    .pf-shell {
      display: grid;
      grid-template-rows: 68px minmax(0, 1fr) 32px;
      width: 100%;
      height: 100%;
      min-height: 0;
      overflow: hidden;
      background:
        radial-gradient(ellipse at 50% 42%, rgba(22, 52, 65, 0.22), transparent 58%),
        #080d13;
    }

    .pf-topbar {
      position: relative;
      z-index: 3;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 20px;
      padding: 0 clamp(16px, 3vw, 34px);
      border-bottom: 1px solid rgba(220, 232, 245, 0.09);
      background: rgba(8, 13, 19, 0.88);
    }

    .pf-brand {
      display: flex;
      align-items: center;
      gap: 12px;
      min-width: 0;
    }

    .pf-brand__mark {
      display: grid;
      width: 36px;
      height: 36px;
      flex: 0 0 36px;
      place-items: center;
      border: 1px solid rgba(45, 212, 191, 0.38);
      border-radius: 11px;
      background: linear-gradient(145deg, rgba(45, 212, 191, 0.2), rgba(45, 212, 191, 0.04));
      color: #5eead4;
      font-size: 13px;
      font-weight: 800;
      letter-spacing: -0.06em;
    }

    .pf-brand__copy { min-width: 0; }

    .pf-brand__name {
      margin: 0;
      color: #f1f5f9;
      font-size: 15px;
      font-weight: 700;
      letter-spacing: 0.015em;
    }

    .pf-brand__tagline {
      margin: 3px 0 0;
      color: #8190a1;
      font-size: 11px;
      letter-spacing: 0.025em;
    }

    .pf-stage {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 7px 10px;
      border: 1px solid rgba(148, 163, 184, 0.16);
      border-radius: 999px;
      color: #aab7c6;
      background: rgba(18, 27, 38, 0.72);
      font-size: 10px;
      font-weight: 650;
      letter-spacing: 0.12em;
      white-space: nowrap;
    }

    .pf-stage::before {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #5eead4;
      box-shadow: 0 0 12px rgba(94, 234, 212, 0.55);
      content: "";
    }

    .pf-stage[data-state="error"]::before {
      background: #f87171;
      box-shadow: none;
    }

    .pf-help {
      position: relative;
    }

    .pf-help__trigger {
      display: inline-flex;
      align-items: center;
      min-height: 34px;
      padding: 0 12px;
      border: 1px solid rgba(148, 163, 184, 0.2);
      border-radius: 9px;
      color: #cbd5e1;
      background: #111c27;
      font: inherit;
      font-size: 12px;
      cursor: pointer;
      list-style: none;
    }

    .pf-help__trigger::-webkit-details-marker { display: none; }

    .pf-help__trigger:focus-visible {
      outline: 2px solid #5eead4;
      outline-offset: 2px;
    }

    .pf-help__panel {
      position: absolute;
      top: calc(100% + 10px);
      right: 0;
      z-index: 5;
      width: min(320px, calc(100vw - 28px));
      padding: 16px 18px;
      border: 1px solid rgba(148, 163, 184, 0.2);
      border-radius: 12px;
      color: #dbe5ef;
      background: #111c27;
      box-shadow: 0 18px 48px rgba(0, 0, 0, 0.42);
      font-size: 12px;
      line-height: 1.55;
    }

    .pf-help__title {
      margin: 0 0 10px;
      color: #f1f5f9;
      font-size: 13px;
      font-weight: 700;
    }

    .pf-help__list {
      display: grid;
      gap: 8px;
      margin: 0;
      padding-left: 18px;
    }

    .pf-help__list strong { color: #99f6e4; }

    .pf-header-actions {
      display: flex;
      align-items: center;
      gap: 12px;
      min-width: 0;
    }


    .pf-workspace-switcher {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      padding: 3px;
      border: 1px solid rgba(148, 163, 184, 0.18);
      border-radius: 10px;
      background: rgba(15, 25, 36, 0.88);
    }

    .pf-workspace-switcher__button {
      min-width: 39px;
      min-height: 31px;
      padding: 0 9px;
      border: 1px solid transparent;
      border-radius: 7px;
      color: #8294a8;
      background: transparent;
      font: inherit;
      font-size: 11px;
      font-weight: 750;
      cursor: pointer;
      touch-action: manipulation;
    }

    .pf-workspace-switcher__button[aria-pressed="true"] {
      border-color: rgba(45, 212, 191, 0.3);
      color: #99f6e4;
      background: rgba(45, 212, 191, 0.12);
    }

    .pf-workspace-switcher__button:focus-visible {
      outline: 2px solid #5eead4;
      outline-offset: 2px;
    }

    .pf-solid-control[hidden],
    .pf-drawing2d-host[hidden],
    .pf-net-preview-host[hidden],
    .pf-geometry3d-host[hidden],
    .pf-viewer[hidden], .pf-net-preview-host[hidden] { display: none !important; }

    .pf-solid-control {
      display: flex;
      align-items: center;
      gap: 8px;
      color: #aab7c6;
      font-size: 11px;
      white-space: nowrap;
    }

    .pf-solid-select {
      min-width: 0;
      max-width: 190px;
      height: 34px;
      padding: 0 30px 0 11px;
      border: 1px solid rgba(94, 234, 212, 0.28);
      border-radius: 9px;
      color: #e7edf5;
      background: #111c27;
      font: inherit;
      font-size: 12px;
      cursor: pointer;
    }

    .pf-solid-select:focus-visible {
      outline: 2px solid #5eead4;
      outline-offset: 2px;
    }

    .pf-solid-select:disabled {
      opacity: 0.45;
      cursor: not-allowed;
    }

    .pf-workspace {
      position: relative;
      min-width: 0;
      min-height: 0;
      overflow: hidden;
      isolation: isolate;
    }

    .pf-net-preview-host {
      position: absolute;
      inset: 0;
      min-width: 0;
      min-height: 0;
      overflow: hidden;
    }

    .pf-net-preview {
      display: grid;
      grid-template-rows: auto auto minmax(0, 1fr);
      width: 100%;
      height: 100%;
      min-height: 0;
      padding: clamp(12px, 2vw, 24px);
      gap: 12px;
      background: radial-gradient(ellipse at 50% 40%, rgba(22, 52, 65, 0.18), transparent 62%);
    }

    .pf-net-preview__header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }

    .pf-net-preview__header h2 {
      margin: 0;
      color: #e7edf5;
      font-size: 15px;
    }

    .pf-net-preview__controls { display: flex; gap: 6px; }
    .pf-net-preview__controls button {
      min-width: 38px;
      min-height: 34px;
      padding: 0 10px;
      border: 1px solid rgba(148, 163, 184, 0.22);
      border-radius: 8px;
      color: #cbd5e1;
      background: #111c27;
      font: inherit;
      cursor: pointer;
      touch-action: manipulation;
    }
    .pf-net-preview__controls button:focus-visible { outline: 2px solid #5eead4; outline-offset: 2px; }
    .pf-net-preview__status { margin: 0; color: #99f6e4; font-size: 12px; }
    .pf-net-preview__status[data-tone="warning"] { color: #fbbf24; }
    .pf-net-preview__status[data-tone="error"] { color: #f87171; }
    .pf-net-preview__viewport {
      min-height: 0;
      overflow: hidden;
      border: 1px solid rgba(148, 163, 184, 0.16);
      border-radius: 14px;
      background: #f8fafc;
      touch-action: none;
      cursor: grab;
    }
    .pf-net-preview__viewport:active { cursor: grabbing; }

    .pf-viewer {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      min-width: 0;
      min-height: 0;
    }

    .pf-viewer[data-state="error"] {
      display: grid;
      place-items: center;
      padding: 16px;
      background:
        radial-gradient(ellipse at center, rgba(127, 29, 29, 0.16), transparent 68%),
        #0b0f14;
    }

    .pf-viewer-error {
      display: grid;
      justify-items: start;
      gap: 12px;
      width: min(440px, 100%);
      padding: 22px 22px 20px;
      border: 1px solid rgba(248, 113, 113, 0.32);
      border-radius: 16px;
      background: rgba(15, 23, 32, 0.96);
      color: #e7edf5;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.35);
    }

    .pf-viewer-error h2 {
      margin: 0;
      font-size: 18px;
      line-height: 1.3;
    }

    .pf-viewer-error p {
      margin: 0;
      color: #aab7c6;
      font-size: 13px;
      line-height: 1.6;
    }

    .pf-viewer-error button {
      min-height: 40px;
      padding: 0 14px;
      border: 1px solid rgba(45, 212, 191, 0.4);
      border-radius: 9px;
      background: rgba(45, 212, 191, 0.12);
      color: #99f6e4;
      font: inherit;
      font-size: 13px;
      font-weight: 650;
      cursor: pointer;
    }

    .pf-viewer-error button:focus-visible {
      outline: 2px solid #5eead4;
      outline-offset: 2px;
    }

    .pf-viewer canvas {
      display: block;
      width: 100%;
      height: 100%;
      touch-action: none;
      outline: none;
    }

    .pf-workspace__hint {
      position: absolute;
      right: max(18px, env(safe-area-inset-right));
      bottom: 18px;
      z-index: 1;
      margin: 0;
      padding: 8px 11px;
      border: 1px solid rgba(220, 232, 245, 0.09);
      border-radius: 9px;
      color: rgba(198, 211, 225, 0.58);
      background: rgba(8, 13, 19, 0.56);
      font-size: 11px;
      pointer-events: none;
    }

    .pf-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 0 clamp(16px, 3vw, 34px);
      border-top: 1px solid rgba(220, 232, 245, 0.07);
      color: #687789;
      background: rgba(8, 13, 19, 0.9);
      font-size: 10px;
      letter-spacing: 0.035em;
    }

    .pf-footer__status {
      display: inline-flex;
      align-items: center;
      gap: 7px;
    }

    .pf-footer__status::before {
      width: 5px;
      height: 5px;
      border-radius: 50%;
      background: #5eead4;
      content: "";
    }

    .pf-footer__status[data-state="error"]::before {
      background: #f87171;
    }

    body .pf-measure {
      top: calc(var(--pf-header-bottom, 84px) + 12px);
      left: max(18px, env(safe-area-inset-left));
      width: min(248px, calc(100vw - 36px));
    }

    @media (max-width: 560px) {
      .pf-shell { grid-template-rows: auto minmax(0, 1fr) 30px; }
      .pf-topbar {
        flex-wrap: wrap;
        align-items: center;
        height: auto;
        min-height: 60px;
        gap: 10px;
        padding: 8px 14px;
      }
      .pf-brand { gap: 9px; }
      .pf-brand__mark { width: 32px; height: 32px; flex-basis: 32px; }
      .pf-brand__tagline { display: none; }
      .pf-header-actions {
        flex: 1 1 auto;
        flex-wrap: wrap;
        justify-content: flex-end;
        gap: 8px;
      }
      .pf-solid-control__label { display: none; }
      .pf-solid-select { max-width: 148px; height: 32px; padding-inline: 8px; font-size: 11px; }
      .pf-stage { display: none; }
      .pf-help[open] { flex: 1 0 100%; }
      .pf-help[open] .pf-help__panel {
        position: static;
        top: auto;
        right: auto;
        width: auto;
        max-height: 34vh;
        margin-top: 8px;
        overflow: auto;
        box-shadow: none;
      }
      body .pf-measure {
        top: calc(var(--pf-header-bottom, 72px) + 8px);
        left: max(12px, env(safe-area-inset-left));
        width: min(224px, calc(100vw - 24px));
        padding: 12px 12px 6px;
      }
      .pf-workspace__hint { right: 12px; bottom: 12px; font-size: 10px; }
      .pf-footer { padding-inline: 14px; }
    }

    @media (max-height: 480px) and (orientation: landscape) {
      .pf-shell { grid-template-rows: auto minmax(0, 1fr) 24px; }
      .pf-topbar { flex-wrap: wrap; align-items: center; height: auto; gap: 8px; }
      .pf-header-actions { flex: 1 1 auto; flex-wrap: wrap; justify-content: flex-end; }
      .pf-brand__mark { width: 28px; height: 28px; flex-basis: 28px; }
      .pf-help[open] { flex: 1 0 100%; }
      .pf-help[open] .pf-help__panel {
        position: static;
        top: auto;
        right: auto;
        width: auto;
        max-height: 28vh;
        margin-top: 8px;
        overflow: auto;
        box-shadow: none;
      }
      .pf-workspace__hint { right: 10px; bottom: 8px; }
      body .pf-measure {
        top: calc(var(--pf-header-bottom, 56px) + 8px);
        width: min(210px, calc(100vw - 24px));
        padding: 10px 11px 5px;
      }
      .pf-footer { font-size: 9px; }
    }

    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after { scroll-behavior: auto !important; }
    }
  `
  document.head.appendChild(style)
}

/** Builds the responsive application frame and returns the dedicated 3D canvas host. */
export function mountAppShell(root: HTMLElement): AppShellElements {
  ensureStyles()

  const shell = document.createElement('div')
  shell.className = 'pf-shell'

  const header = document.createElement('header')
  header.className = 'pf-topbar'

  const brand = document.createElement('div')
  brand.className = 'pf-brand'

  const mark = document.createElement('span')
  mark.className = 'pf-brand__mark'
  mark.textContent = 'PF'
  mark.setAttribute('aria-hidden', 'true')

  const brandCopy = document.createElement('div')
  brandCopy.className = 'pf-brand__copy'

  const name = document.createElement('p')
  name.className = 'pf-brand__name'
  name.textContent = 'PolyForge'

  const tagline = document.createElement('p')
  tagline.className = 'pf-brand__tagline'
  tagline.textContent = '2D & 3D Geometry Studio'

  brandCopy.append(name, tagline)
  brand.append(mark, brandCopy)

  const headerActions = document.createElement('div')
  headerActions.className = 'pf-header-actions'

  const solidControl = document.createElement('div')
  solidControl.className = 'pf-solid-control'

  const solidLabel = document.createElement('label')
  solidLabel.className = 'pf-solid-control__label'
  solidLabel.htmlFor = 'pf-solid-selector'
  solidLabel.textContent = 'Solid'

  const solidSelector = document.createElement('select')
  solidSelector.id = 'pf-solid-selector'
  solidSelector.className = 'pf-solid-select'
  solidSelector.setAttribute('aria-label', 'Choose a Platonic solid')

  Object.values(PLATONIC_SOLIDS).forEach((solid) => {
    const option = document.createElement('option')
    option.value = solid.id
    option.textContent = solid.name
    solidSelector.appendChild(option)
  })

  solidControl.append(solidLabel, solidSelector)

  const stage = document.createElement('span')
  stage.className = 'pf-stage'
  stage.textContent = '3D WORKSPACE'
  stage.setAttribute('aria-label', '3D workspace')

  const workspaceSwitcher = document.createElement('div')
  workspaceSwitcher.className = 'pf-workspace-switcher'
  workspaceSwitcher.setAttribute('role', 'group')
  workspaceSwitcher.setAttribute('aria-label', 'Choose workspace')

  const twoDButton = document.createElement('button')
  twoDButton.type = 'button'
  twoDButton.className = 'pf-workspace-switcher__button'
  twoDButton.textContent = '2D'
  twoDButton.setAttribute('aria-label', 'Open 2D Construction workspace')
  twoDButton.setAttribute('aria-pressed', 'false')

  const geometry3DButton = document.createElement('button')
  geometry3DButton.type = 'button'
  geometry3DButton.className = 'pf-workspace-switcher__button'
  geometry3DButton.textContent = '3D'
  geometry3DButton.setAttribute('aria-label', 'Open general 3D Geometry workspace')
  geometry3DButton.setAttribute('aria-pressed', 'true')

  const polyhedraButton = document.createElement('button')
  polyhedraButton.type = 'button'
  polyhedraButton.className = 'pf-workspace-switcher__button'
  polyhedraButton.textContent = 'Solids'
  polyhedraButton.setAttribute('aria-label', 'Open Polyhedra and Fabrication workspace')
  polyhedraButton.setAttribute('aria-pressed', 'false')

  workspaceSwitcher.append(twoDButton, geometry3DButton, polyhedraButton)

  const help = createHelpDisclosure()

  const netPreviewButton = document.createElement('button')
  netPreviewButton.type = 'button'
  netPreviewButton.className = 'pf-help__trigger'
  netPreviewButton.textContent = '2D Net'
  netPreviewButton.setAttribute('aria-label', 'Open 2D net preview')
  netPreviewButton.hidden = true

  headerActions.append(workspaceSwitcher, solidControl, netPreviewButton, stage, help)
  header.append(brand, headerActions)

  const workspace = document.createElement('main')
  workspace.className = 'pf-workspace'
  workspace.setAttribute('aria-label', 'Geometry workspace')

  const viewerHost = document.createElement('section')
  viewerHost.className = 'pf-viewer'
  viewerHost.setAttribute('aria-label', 'Interactive 3D model viewer')

  const drawingHost = document.createElement('section')
  drawingHost.className = 'pf-drawing2d-host'
  drawingHost.hidden = true
  drawingHost.setAttribute('aria-label', 'Interactive 2D construction canvas')

  const netPreviewHost = document.createElement('section')
  netPreviewHost.className = 'pf-net-preview-host'
  netPreviewHost.hidden = true
  netPreviewHost.setAttribute('aria-label', 'Interactive 2D net preview')

  const geometry3DHost = document.createElement('section')
  geometry3DHost.className = 'pf-geometry3d-host'
  geometry3DHost.setAttribute('aria-label', 'General 3D geometry modeling workspace')

  const hint = document.createElement('p')
  hint.className = 'pf-workspace__hint'
  hint.textContent = 'Drag to orbit · Scroll to zoom'
  hint.setAttribute('aria-hidden', 'true')

  viewerHost.hidden = true
  workspace.append(viewerHost, drawingHost, netPreviewHost, geometry3DHost, hint)

  const footer = document.createElement('footer')
  footer.className = 'pf-footer'

  const footerLabel = document.createElement('span')
  footerLabel.textContent = 'POLYFORGE · PRE-ALPHA'

  const status = document.createElement('span')
  status.className = 'pf-footer__status'
  status.textContent = 'Interactive preview'

  footer.append(footerLabel, status)
  shell.append(header, workspace, footer)
  root.replaceChildren(shell)
  bindMeasurementInset(header)

  let currentWorkspace: WorkspaceMode = 'geometry3d'
  let currentPolyhedraView: '3d' | 'net' = '3d'

  function setPolyhedraView(view: '3d' | 'net'): void {
    currentPolyhedraView = view
    viewerHost.hidden = currentWorkspace !== 'polyhedra' || view !== '3d'
    netPreviewHost.hidden = currentWorkspace !== 'polyhedra' || view !== 'net'
    netPreviewButton.hidden = currentWorkspace !== 'polyhedra'
    netPreviewButton.textContent = view === 'net' ? '3D Model' : '2D Net'
    netPreviewButton.setAttribute('aria-label', view === 'net' ? 'Return to 3D model' : 'Open 2D net preview')
  }
  const workspaceListeners = new Set<(mode: WorkspaceMode) => void>()

  function setWorkspace(mode: WorkspaceMode): void {
    currentWorkspace = mode
    viewerHost.hidden = mode !== 'polyhedra' || currentPolyhedraView !== '3d'
    netPreviewHost.hidden = mode !== 'polyhedra' || currentPolyhedraView !== 'net'
    netPreviewButton.hidden = mode !== 'polyhedra'
    drawingHost.hidden = mode !== '2d'
    geometry3DHost.hidden = mode !== 'geometry3d'
    solidControl.hidden = mode !== 'polyhedra'
    twoDButton.setAttribute('aria-pressed', mode === '2d' ? 'true' : 'false')
    geometry3DButton.setAttribute('aria-pressed', mode === 'geometry3d' ? 'true' : 'false')
    polyhedraButton.setAttribute('aria-pressed', mode === 'polyhedra' ? 'true' : 'false')

    if (mode === '2d') {
      stage.textContent = '2D CONSTRUCTION'
      stage.setAttribute('aria-label', '2D Construction workspace')
      stage.dataset.state = 'ready'
      hint.hidden = true
      status.textContent = '2D Construction'
    } else if (mode === 'geometry3d') {
      stage.textContent = '3D GEOMETRY'
      stage.setAttribute('aria-label', '3D Geometry workspace')
      stage.dataset.state = 'ready'
      hint.hidden = true
      status.textContent = '3D Geometry'
    } else if (viewerHost.dataset.state === 'error') {
      stage.textContent = 'VIEWER UNAVAILABLE'
      stage.setAttribute('aria-label', '3D viewer unavailable')
      stage.dataset.state = 'error'
      hint.hidden = true
      status.textContent = 'Polyhedra viewer unavailable'
    } else {
      stage.textContent = 'POLYHEDRA & FABRICATION'
      stage.setAttribute('aria-label', 'Polyhedra and Fabrication workspace')
      stage.dataset.state = 'ready'
      hint.hidden = false
      status.textContent = 'Interactive polyhedra preview'
    }

    for (const listener of workspaceListeners) listener(mode)
  }

  twoDButton.addEventListener('click', () => setWorkspace('2d'))
  geometry3DButton.addEventListener('click', () => setWorkspace('geometry3d'))
  polyhedraButton.addEventListener('click', () => setWorkspace('polyhedra'))
  netPreviewButton.addEventListener('click', () => setPolyhedraView(currentPolyhedraView === '3d' ? 'net' : '3d'))

  setWorkspace(currentWorkspace)

  return {
    viewerHost,
    geometry3DHost,
    drawingHost,
    netPreviewHost,
    setPolyhedraView,
    solidSelector,
    stageBadge: stage,
    workspaceHint: hint,
    footerStatus: status,
    setWorkspace,
    onWorkspaceChange(listener) {
      workspaceListeners.add(listener)
      listener(currentWorkspace)
    },
  }
}
