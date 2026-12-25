/**
 * Replaces the viewer with an accessible recovery message when WebGL cannot start.
 * This is an application/UI concern; geometry and viewer rendering remain separate.
 */
export function showViewerStartupError(
  viewerHost: HTMLElement,
  solidSelector: HTMLSelectElement,
): void {
  solidSelector.disabled = true
  solidSelector.setAttribute('aria-describedby', 'pf-viewer-error-description')

  const panel = document.createElement('section')
  panel.className = 'pf-viewer-error'
  panel.setAttribute('role', 'alert')
  panel.setAttribute('aria-labelledby', 'pf-viewer-error-title')

  Object.assign(panel.style, {
    display: 'grid',
    justifyItems: 'start',
    gap: '12px',
    width: 'min(440px, calc(100% - 32px))',
    margin: 'auto',
    padding: '24px',
    border: '1px solid rgba(248, 113, 113, 0.28)',
    borderRadius: '16px',
    background: 'rgba(15, 23, 32, 0.96)',
    color: '#e7edf5',
    boxShadow: '0 20px 60px rgba(0, 0, 0, 0.35)',
    fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif',
  })

  const title = document.createElement('h2')
  title.id = 'pf-viewer-error-title'
  title.textContent = '3D preview unavailable'
  Object.assign(title.style, {
    margin: '0',
    fontSize: '18px',
    lineHeight: '1.3',
  })

  const description = document.createElement('p')
  description.id = 'pf-viewer-error-description'
  description.textContent =
    'PolyForge could not start the 3D viewer. Check that your browser and device support WebGL, then reload the page.'
  Object.assign(description.style, {
    margin: '0',
    color: '#aab7c6',
    fontSize: '13px',
    lineHeight: '1.6',
  })

  const reload = document.createElement('button')
  reload.type = 'button'
  reload.textContent = 'Reload PolyForge'
  Object.assign(reload.style, {
    minHeight: '40px',
    padding: '0 14px',
    border: '1px solid rgba(45, 212, 191, 0.4)',
    borderRadius: '9px',
    background: 'rgba(45, 212, 191, 0.12)',
    color: '#99f6e4',
    font: 'inherit',
    fontSize: '13px',
    fontWeight: '650',
    cursor: 'pointer',
  })
  reload.addEventListener('click', () => window.location.reload())

  panel.append(title, description, reload)
  Object.assign(viewerHost.style, {
    display: 'grid',
    placeItems: 'center',
    padding: '16px',
    background: 'radial-gradient(ellipse at center, rgba(127, 29, 29, 0.12), transparent 70%)',
  })
  viewerHost.replaceChildren(panel)
}
