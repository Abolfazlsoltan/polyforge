import { PLATONIC_SOLIDS } from '../core/polyhedra/platonicSolids'

export interface AppShellElements {
  viewerHost: HTMLElement
  netPreviewHost: HTMLElement
  solidSelector: HTMLSelectElement
}

const STYLE_ID = 'polyforge-app-shell-styles'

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

    .pf-header-actions {
      display: flex;
      align-items: center;
      gap: 12px;
      min-width: 0;
    }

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

    .pf-workspace {
      position: relative;
      min-width: 0;
      min-height: 0;
      overflow: hidden;
      isolation: isolate;
    }

    .pf-viewer {
      position: absolute;
      inset: 0 auto 0 0;
      width: 50%;
      height: 100%;
      min-width: 0;
      min-height: 0;
      border-right: 1px solid rgba(220, 232, 245, 0.08);
    }

    .pf-net-preview {
      position: absolute;
      inset: 0 0 0 auto;
      display: flex;
      width: 50%;
      height: 100%;
      min-width: 0;
      min-height: 0;
      overflow: hidden;
      border-left: 1px solid rgba(220, 232, 245, 0.08);
      background: radial-gradient(ellipse at 50% 45%, rgba(22, 52, 65, 0.16), transparent 62%), #0a1119;
    }

    .pf-net-preview__panel {
      display: flex;
      flex: 1;
      flex-direction: column;
      min-width: 0;
      min-height: 0;
      gap: 10px;
      padding: clamp(12px, 2vw, 22px);
    }

    .pf-net-preview__header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      min-height: 42px;
    }

    .pf-net-preview__title-copy { min-width: 0; }

    .pf-net-preview__title-copy h2 {
      margin: 0;
      color: #e7edf5;
      font-size: 15px;
      font-weight: 700;
    }

    .pf-net-preview__title-copy p {
      margin: 4px 0 0;
      color: #77889b;
      font-size: 10px;
    }

    .pf-net-preview__toolbar {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 5px;
      flex-wrap: wrap;
    }

    .pf-net-preview__button {
      min-width: 30px;
      height: 30px;
      padding: 0 9px;
      border: 1px solid rgba(148, 163, 184, 0.2);
      border-radius: 7px;
      color: #cbd5e1;
      background: rgba(17, 28, 39, 0.92);
      font: inherit;
      font-size: 11px;
      cursor: pointer;
    }

    .pf-net-preview__button:hover:not(:disabled) {
      border-color: rgba(94, 234, 212, 0.5);
      color: #5eead4;
    }

    .pf-net-preview__button:focus-visible,
    .pf-view-mode__button:focus-visible {
      outline: 2px solid #5eead4;
      outline-offset: 2px;
    }

    .pf-net-preview__button:disabled {
      opacity: 0.35;
      cursor: not-allowed;
    }

    .pf-net-preview__zoom {
      min-width: 40px;
      color: #8190a1;
      text-align: center;
      font: 10px/1 ui-monospace, monospace;
    }

    .pf-net-preview__state {
      min-height: 30px;
      margin: 0;
      padding: 7px 9px;
      border: 1px solid rgba(94, 234, 212, 0.13);
      border-radius: 7px;
      color: #91a5b6;
      background: rgba(17, 28, 39, 0.56);
      font-size: 10px;
      line-height: 1.45;
    }

    .pf-net-preview__state[data-tone="warning"] {
      border-color: rgba(251, 191, 36, 0.24);
      color: #f5cd70;
    }

    .pf-net-preview__state[data-tone="error"] {
      border-color: rgba(248, 113, 113, 0.25);
      color: #fca5a5;
    }

    .pf-net-preview__viewport {
      position: relative;
      display: grid;
      flex: 1;
      min-width: 0;
      min-height: 0;
      place-items: center;
      overflow: hidden;
      border: 1px solid rgba(148, 163, 184, 0.13);
      border-radius: 13px;
      background-color: rgba(8, 13, 19, 0.58);
      background-image: radial-gradient(rgba(148, 163, 184, 0.12) 0.8px, transparent 0.8px);
      background-size: 18px 18px;
    }

    .pf-net-preview__svg {
      display: block;
      width: 100%;
      height: 100%;
      overflow: visible;
      touch-action: none;
      cursor: grab;
      outline: none;
      user-select: none;
    }

    .pf-net-preview__svg:active { cursor: grabbing; }

    .pf-net-face {
      fill: rgba(45, 212, 191, 0.12);
      stroke: rgba(94, 234, 212, 0.38);
      stroke-width: 0.018;
      vector-effect: non-scaling-stroke;
      cursor: pointer;
    }

    .pf-net-face:hover,
    .pf-net-face:focus-visible {
      fill: rgba(94, 234, 212, 0.27);
      stroke: #5eead4;
      stroke-width: 0.04;
    }

    .pf-net-face--selected {
      fill: rgba(251, 191, 36, 0.34);
      stroke: #fbbf24;
      stroke-width: 0.045;
    }

    .pf-net-cut-line {
      fill: none;
      stroke: #e5edf5;
      stroke-width: 0.025;
      stroke-linecap: round;
      vector-effect: non-scaling-stroke;
      pointer-events: none;
    }

    .pf-net-fold-line,
    .pf-net-tab-base {
      fill: none;
      stroke: #60a5fa;
      stroke-width: 0.026;
      stroke-dasharray: 0.12 0.08;
      stroke-linecap: round;
      vector-effect: non-scaling-stroke;
      pointer-events: none;
    }

    .pf-net-tab {
      fill: rgba(96, 165, 250, 0.16);
      stroke: #93c5fd;
      stroke-width: 0.022;
      vector-effect: non-scaling-stroke;
      pointer-events: none;
    }

    .pf-net-face-label {
      fill: rgba(224, 242, 254, 0.72);
      font: 0.18px/1 system-ui, sans-serif;
      pointer-events: none;
      user-select: none;
    }

    .pf-net-preview__empty {
      max-width: 360px;
      padding: 24px;
      color: #9aaabd;
      font-size: 12px;
      line-height: 1.6;
      text-align: center;
    }

    .pf-net-preview__legend {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px 14px;
      min-height: 18px;
      color: #718196;
      font-size: 9px;
    }

    .pf-net-preview__legend-item {
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }

    .pf-net-preview__legend-swatch {
      display: inline-block;
      width: 14px;
      height: 5px;
      border-radius: 3px;
      background: #5eead4;
    }

    .pf-net-preview__legend-swatch--cut { background: #e5edf5; }
    .pf-net-preview__legend-swatch--fold { background: #60a5fa; }
    .pf-net-preview__legend-swatch--tab { background: #93c5fd; }

    .pf-view-mode {
      display: none;
      align-items: center;
      gap: 3px;
      padding: 3px;
      border: 1px solid rgba(148, 163, 184, 0.17);
      border-radius: 9px;
      background: rgba(17, 28, 39, 0.8);
    }

    .pf-view-mode__button {
      height: 27px;
      min-width: 34px;
      padding: 0 8px;
      border: 0;
      border-radius: 6px;
      color: #91a0b0;
      background: transparent;
      font: inherit;
      font-size: 10px;
      cursor: pointer;
    }

    .pf-view-mode__button[aria-pressed="true"] {
      color: #e6fffb;
      background: rgba(45, 212, 191, 0.18);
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
      left: max(18px, env(safe-area-inset-left));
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

    body .pf-measure {
      top: calc(84px + env(safe-area-inset-top));
      left: max(18px, env(safe-area-inset-left));
      width: min(248px, calc(100vw - 36px));
    }

    @media (max-width: 760px) {
      .pf-view-mode { display: flex; }
      .pf-viewer,
      .pf-net-preview {
        inset: 0;
        display: none;
        width: 100%;
        border: 0;
      }
      .pf-workspace[data-active-view="3d"] .pf-viewer { display: block; }
      .pf-workspace[data-active-view="2d"] .pf-net-preview { display: flex; }
      .pf-workspace[data-active-view="2d"] .pf-workspace__hint { display: none; }
      .pf-workspace__hint { left: 12px; bottom: 12px; }
    }

    @media (max-width: 560px) {
      .pf-shell { grid-template-rows: 60px minmax(0, 1fr) 30px; }
      .pf-topbar { gap: 10px; padding-inline: 14px; }
      .pf-brand { gap: 9px; }
      .pf-brand__mark { width: 32px; height: 32px; flex-basis: 32px; }
      .pf-brand__tagline { display: none; }
      .pf-header-actions { gap: 6px; }
      .pf-solid-control__label { display: none; }
      .pf-solid-select { max-width: 112px; height: 32px; padding-inline: 8px; font-size: 11px; }
      .pf-view-mode { gap: 1px; }
      .pf-view-mode__button { min-width: 30px; padding-inline: 6px; }
      .pf-stage { display: none; }
      .pf-net-preview__panel { gap: 7px; padding: 10px; }
      .pf-net-preview__title-copy h2 { font-size: 13px; }
      .pf-net-preview__title-copy p { display: none; }
      .pf-net-preview__toolbar { gap: 3px; }
      .pf-net-preview__button { min-width: 27px; height: 28px; padding-inline: 7px; }
      .pf-net-preview__legend { gap: 6px 10px; }
      body .pf-measure {
        top: calc(72px + env(safe-area-inset-top));
        left: max(12px, env(safe-area-inset-left));
        width: min(224px, calc(100vw - 24px));
        padding: 12px 12px 6px;
      }
      .pf-workspace__hint { right: 12px; bottom: 12px; font-size: 10px; }
      .pf-footer { padding-inline: 14px; }
    }

    @media (max-height: 480px) and (orientation: landscape) {
      .pf-shell { grid-template-rows: 48px minmax(0, 1fr) 24px; }
      .pf-topbar { gap: 8px; }
      .pf-brand__mark { width: 28px; height: 28px; flex-basis: 28px; }
      .pf-workspace__hint { right: 10px; bottom: 8px; }
      body .pf-measure {
        top: calc(56px + env(safe-area-inset-top));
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
  tagline.textContent = 'Geometry to fabrication'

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

  const viewMode = document.createElement('div')
  viewMode.className = 'pf-view-mode'
  viewMode.setAttribute('aria-label', 'Workspace view')

  const view3dButton = document.createElement('button')
  view3dButton.type = 'button'
  view3dButton.className = 'pf-view-mode__button'
  view3dButton.textContent = '3D'
  view3dButton.setAttribute('aria-pressed', 'true')

  const view2dButton = document.createElement('button')
  view2dButton.type = 'button'
  view2dButton.className = 'pf-view-mode__button'
  view2dButton.textContent = '2D'
  view2dButton.setAttribute('aria-pressed', 'false')

  const setActiveView = (view: '3d' | '2d'): void => {
    workspace.dataset.activeView = view
    view3dButton.setAttribute('aria-pressed', String(view === '3d'))
    view2dButton.setAttribute('aria-pressed', String(view === '2d'))
  }
  view3dButton.addEventListener('click', () => setActiveView('3d'))
  view2dButton.addEventListener('click', () => setActiveView('2d'))
  viewMode.append(view3dButton, view2dButton)

  headerActions.append(solidControl, viewMode, stage)
  header.append(brand, headerActions)

  const workspace = document.createElement('main')
  workspace.className = 'pf-workspace'
  workspace.setAttribute('aria-label', 'Polyhedron workspace')

  workspace.dataset.activeView = '3d'

  const viewerHost = document.createElement('section')
  viewerHost.className = 'pf-viewer'
  viewerHost.setAttribute('aria-label', 'Interactive 3D model viewer')

  const netPreviewHost = document.createElement('section')
  netPreviewHost.className = 'pf-net-preview'
  netPreviewHost.setAttribute('aria-label', 'Interactive 2D net workspace')

  const hint = document.createElement('p')
  hint.className = 'pf-workspace__hint'
  hint.textContent = 'Drag to orbit · Scroll to zoom'
  hint.setAttribute('aria-hidden', 'true')

  workspace.append(viewerHost, netPreviewHost, hint)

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

  return { viewerHost, netPreviewHost, solidSelector }
}
