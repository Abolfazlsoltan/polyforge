import type { PolyhedronMeasurements } from '../core/measurements/measurePolyhedron'

const STYLE_ID = 'polyforge-measurements-style'

function formatQuantity(value: number): string {
  return value.toLocaleString('en-US', {
    maximumFractionDigits: 3,
    minimumFractionDigits: 0,
  })
}

function ensureStyles(): void {
  if (document.getElementById(STYLE_ID)) return

  const style = document.createElement('style')
  style.id = STYLE_ID
  style.textContent = `
    .pf-measure[hidden] { display: none !important; }
    .pf-measure {
      position: fixed;
      z-index: 2;
      top: max(16px, env(safe-area-inset-top));
      left: max(16px, env(safe-area-inset-left));
      width: min(260px, calc(100vw - 32px));
      padding: 16px 16px 8px;
      border-radius: 14px;
      background: rgba(11, 16, 22, 0.84);
      border: 1px solid rgba(232, 238, 244, 0.12);
      box-shadow: 0 18px 44px rgba(0, 0, 0, 0.38);
      backdrop-filter: blur(16px);
      color: #e8eef4;
      font-family: "Segoe UI", system-ui, sans-serif;
    }
    .pf-measure__kicker {
      margin: 0;
      font-size: 11px;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: #2dd4bf;
    }
    .pf-measure__title {
      margin: 4px 0 0;
      font-size: 20px;
      font-weight: 600;
      letter-spacing: -0.02em;
    }
    .pf-measure__meta {
      margin: 4px 0 12px;
      font-size: 12px;
      line-height: 1.4;
      color: rgba(232, 238, 244, 0.62);
    }
    .pf-measure__list {
      margin: 0;
    }
    .pf-measure__list div {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 12px;
      padding: 7px 0;
      border-top: 1px solid rgba(232, 238, 244, 0.08);
      font-size: 13px;
    }
    .pf-measure__list dt {
      color: rgba(232, 238, 244, 0.68);
    }
    .pf-measure__list dd {
      margin: 0;
      font-variant-numeric: tabular-nums;
      font-weight: 600;
    }
  `
  document.head.appendChild(style)
}

function addRow(list: HTMLDListElement, label: string, value: string): void {
  const row = document.createElement('div')
  const term = document.createElement('dt')
  term.textContent = label
  const detail = document.createElement('dd')
  detail.textContent = value
  row.append(term, detail)
  list.append(row)
}

export interface MeasurementsPanelController {
  update(solidName: string, measurements: PolyhedronMeasurements): void
  setVisible(visible: boolean): void
}

/** Mounts a compact readout and keeps it synchronized with the active solid. */
export function mountMeasurementsPanel(
  host: HTMLElement,
  solidName: string,
  measurements: PolyhedronMeasurements,
): MeasurementsPanelController {
  ensureStyles()

  const panel = document.createElement('aside')
  panel.className = 'pf-measure'

  const kicker = document.createElement('p')
  kicker.className = 'pf-measure__kicker'
  kicker.textContent = 'Measurements'

  const title = document.createElement('h1')
  title.className = 'pf-measure__title'

  const meta = document.createElement('p')
  meta.className = 'pf-measure__meta'
  meta.textContent = 'Canonical model · model units'

  const list = document.createElement('dl')
  list.className = 'pf-measure__list'

  panel.append(kicker, title, meta, list)
  host.appendChild(panel)

  function update(nextSolidName: string, nextMeasurements: PolyhedronMeasurements): void {
    panel.setAttribute('aria-label', nextSolidName + ' measurements')
    title.textContent = nextSolidName
    list.replaceChildren()
    addRow(list, 'Vertices', String(nextMeasurements.vertexCount))
    addRow(list, 'Edges', String(nextMeasurements.edgeCount))
    addRow(list, 'Faces', String(nextMeasurements.faceCount))
    addRow(list, 'Euler characteristic', String(nextMeasurements.eulerCharacteristic))
    addRow(list, 'Surface area', formatQuantity(nextMeasurements.surfaceArea))
    addRow(list, 'Volume', formatQuantity(nextMeasurements.volume))
    addRow(
      list,
      'Centroid',
      '(' + nextMeasurements.centroid.map(formatQuantity).join(', ') + ')',
    )
  }

  update(solidName, measurements)
  return {
    update,
    setVisible(visible: boolean): void {
      panel.hidden = !visible
    },
  }
}
