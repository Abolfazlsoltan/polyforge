const STYLE_ID = 'polyforge-net-preview-styles'

export function ensureNetPreviewStyles(): void {
  if (document.getElementById(STYLE_ID)) return

  const style = document.createElement('style')
  style.id = STYLE_ID
  style.textContent = `
    .pf-net-preview {
      display: flex;
      flex-direction: column;
      height: 100%;
      min-height: 0;
      background: #0c1218;
      border-left: 1px solid rgba(220, 232, 245, 0.08);
      color: #e7edf5;
    }

    .pf-net-preview__header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 10px 14px;
      border-bottom: 1px solid rgba(220, 232, 245, 0.08);
      flex-shrink: 0;
    }

    .pf-net-preview__title {
      margin: 0;
      font-size: 13px;
      font-weight: 650;
      letter-spacing: 0.02em;
    }

    .pf-net-preview__toolbar {
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .pf-net-preview__button {
      min-width: 32px;
      min-height: 28px;
      padding: 0 8px;
      border: 1px solid rgba(148, 163, 184, 0.25);
      border-radius: 6px;
      background: #111c27;
      color: #cbd5e1;
      font: inherit;
      font-size: 12px;
      cursor: pointer;
    }

    .pf-net-preview__button:focus-visible {
      outline: 2px solid #5eead4;
      outline-offset: 1px;
    }

    .pf-net-preview__button:disabled {
      opacity: 0.45;
      cursor: not-allowed;
    }

    .pf-net-preview__zoom {
      min-width: 42px;
      text-align: center;
      font-size: 11px;
      color: #94a3b8;
    }

    .pf-net-preview__status {
      margin: 0;
      padding: 6px 14px;
      font-size: 11px;
      line-height: 1.4;
      color: #94a3b8;
      border-bottom: 1px solid rgba(220, 232, 245, 0.06);
      flex-shrink: 0;
    }

    .pf-net-preview__status[data-tone="warning"] {
      color: #fbbf24;
      background: rgba(251, 191, 36, 0.06);
    }

    .pf-net-preview__status[data-tone="error"] {
      color: #f87171;
      background: rgba(248, 113, 113, 0.06);
    }

    .pf-net-preview__viewport {
      position: relative;
      flex: 1;
      min-height: 0;
      overflow: hidden;
    }

    .pf-net-preview__svg {
      display: block;
      width: 100%;
      height: 100%;
      touch-action: none;
      outline: none;
    }

    .pf-net-preview__empty {
      position: absolute;
      inset: 0;
      display: grid;
      place-items: center;
      padding: 24px;
      text-align: center;
      color: #94a3b8;
      font-size: 13px;
    }

    .pf-net-face {
      fill: rgba(45, 212, 191, 0.12);
      stroke: none;
      cursor: pointer;
    }

    .pf-net-face--selected {
      fill: rgba(45, 212, 191, 0.28);
    }

    .pf-net-tab {
      fill: rgba(251, 191, 36, 0.18);
    }

    .pf-net-cut-line {
      stroke: #e2e8f0;
      stroke-width: 0.018;
      fill: none;
      stroke-linecap: round;
    }

    .pf-net-fold-line {
      stroke: #60a5fa;
      stroke-width: 0.014;
      stroke-dasharray: 0.06 0.04;
      fill: none;
      stroke-linecap: round;
    }

    .pf-net-tab-base {
      stroke: #fbbf24;
      stroke-width: 0.012;
      stroke-dasharray: 0.04 0.03;
      fill: none;
    }

    .pf-net-face-label {
      fill: #99f6e4;
      font-family: inherit;
      font-weight: 650;
      pointer-events: none;
      user-select: none;
    }

    @media (max-width: 860px) {
      .pf-net-preview {
        border-left: none;
        border-top: 1px solid rgba(220, 232, 245, 0.08);
      }
    }
  `
  document.head.appendChild(style)
}
