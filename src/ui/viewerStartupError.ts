/**
 * Accessible recovery UI when the 3D viewer cannot be created.
 * Geometry stays in src/core and Three.js stays in src/viewer.
 */

export const viewerStartupErrorCopy = {
  title: '3D preview unavailable',
  description:
    'PolyForge could not start the 3D viewer. Use a browser and device that support WebGL, update the browser if needed, then reload.',
  reloadLabel: 'Reload PolyForge',
  stageLabel: 'VIEWER UNAVAILABLE',
  stageAriaLabel: '3D viewer unavailable',
  footerStatus: 'Viewer unavailable',
} as const

export interface ViewerStartupShell {
  viewerHost: HTMLElement
  solidSelector: HTMLSelectElement
  stageBadge?: HTMLElement
  workspaceHint?: HTMLElement
  footerStatus?: HTMLElement
}

/** Replaces the viewer with a recovery message and stops the shell implying a live model. */
export function showViewerStartupError(
  shell: ViewerStartupShell,
  reload: () => void = () => window.location.reload(),
): HTMLElement {
  const { viewerHost, solidSelector } = shell

  solidSelector.disabled = true
  solidSelector.setAttribute('aria-disabled', 'true')
  solidSelector.setAttribute('aria-describedby', 'pf-viewer-error-description')

  if (shell.stageBadge) {
    shell.stageBadge.textContent = viewerStartupErrorCopy.stageLabel
    shell.stageBadge.setAttribute('aria-label', viewerStartupErrorCopy.stageAriaLabel)
    shell.stageBadge.setAttribute('data-state', 'error')
  }

  if (shell.workspaceHint) {
    shell.workspaceHint.hidden = true
  }

  if (shell.footerStatus) {
    shell.footerStatus.textContent = viewerStartupErrorCopy.footerStatus
    shell.footerStatus.setAttribute('data-state', 'error')
  }

  viewerHost.setAttribute('aria-label', viewerStartupErrorCopy.stageAriaLabel)
  viewerHost.setAttribute('data-state', 'error')

  const panel = document.createElement('section')
  panel.className = 'pf-viewer-error'
  panel.setAttribute('role', 'alert')
  panel.setAttribute('aria-labelledby', 'pf-viewer-error-title')

  const title = document.createElement('h2')
  title.id = 'pf-viewer-error-title'
  title.textContent = viewerStartupErrorCopy.title

  const description = document.createElement('p')
  description.id = 'pf-viewer-error-description'
  description.textContent = viewerStartupErrorCopy.description

  const reloadButton = document.createElement('button')
  reloadButton.type = 'button'
  reloadButton.textContent = viewerStartupErrorCopy.reloadLabel
  reloadButton.addEventListener('click', () => reload())

  panel.append(title, description, reloadButton)
  viewerHost.replaceChildren(panel)
  return panel
}
