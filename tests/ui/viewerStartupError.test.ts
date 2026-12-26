import assert from 'node:assert/strict'
import { afterEach, describe, it } from 'node:test'
import {
  showViewerStartupError,
  viewerStartupErrorCopy,
  type ViewerStartupShell,
} from '../../src/ui/viewerStartupError.ts'

class FakeElement {
  tagName: string
  className = ''
  id = ''
  textContent = ''
  type = ''
  disabled = false
  hidden = false
  children: FakeElement[] = []
  readonly attributes = new Map<string, string>()
  readonly listeners = new Map<string, Array<() => void>>()

  constructor(tagName: string) {
    this.tagName = tagName
  }

  setAttribute(name: string, value: string): void {
    this.attributes.set(name, value)
  }

  getAttribute(name: string): string | null {
    return this.attributes.get(name) ?? null
  }

  append(...nodes: FakeElement[]): void {
    this.children.push(...nodes)
  }

  replaceChildren(...nodes: FakeElement[]): void {
    this.children = [...nodes]
  }

  addEventListener(type: string, listener: () => void): void {
    const current = this.listeners.get(type) ?? []
    current.push(listener)
    this.listeners.set(type, current)
  }

  click(): void {
    for (const listener of this.listeners.get('click') ?? []) listener()
  }
}

function installDocument(): void {
  Object.assign(globalThis, {
    document: {
      createElement(tagName: string) {
        return new FakeElement(tagName)
      },
    },
  })
}

function element(tagName: string): FakeElement {
  return new FakeElement(tagName)
}

function shell(): ViewerStartupShell & {
  viewerHost: FakeElement
  solidSelector: FakeElement
  stageBadge: FakeElement
  workspaceHint: FakeElement
  footerStatus: FakeElement
} {
  const viewerHost = element('section')
  viewerHost.setAttribute('aria-label', 'Interactive 3D model viewer')
  viewerHost.append(element('canvas'))

  const solidSelector = element('select')
  const stageBadge = element('span')
  stageBadge.textContent = '3D WORKSPACE'
  const workspaceHint = element('p')
  workspaceHint.textContent = 'Drag to orbit · Scroll to zoom'
  const footerStatus = element('span')
  footerStatus.textContent = 'Interactive preview'

  return {
    viewerHost,
    solidSelector: solidSelector as unknown as HTMLSelectElement,
    stageBadge,
    workspaceHint,
    footerStatus,
  } as ViewerStartupShell & {
    viewerHost: FakeElement
    solidSelector: FakeElement
    stageBadge: FakeElement
    workspaceHint: FakeElement
    footerStatus: FakeElement
  }
}

describe('WebGL startup error state', () => {
  afterEach(() => {
    delete (globalThis as { document?: unknown }).document
  })

  it('explains the failure and a practical recovery step without a stack trace', () => {
    assert.match(viewerStartupErrorCopy.title, /3D preview unavailable/)
    assert.match(viewerStartupErrorCopy.description, /WebGL/)
    assert.match(viewerStartupErrorCopy.description, /reload/i)
    assert.equal(viewerStartupErrorCopy.reloadLabel, 'Reload PolyForge')
    assert.equal(viewerStartupErrorCopy.description.includes('TypeError'), false)
    assert.equal(viewerStartupErrorCopy.description.includes('\n'), false)
  })

  it('keeps the shell visible and stops implying an interactive viewer is available', () => {
    installDocument()
    let reloaded = 0
    const app = shell()

    const panel = showViewerStartupError(app, () => {
      reloaded += 1
    }) as unknown as FakeElement

    assert.equal(panel.getAttribute('role'), 'alert')
    assert.equal(panel.getAttribute('aria-labelledby'), 'pf-viewer-error-title')
    assert.equal(panel.children[0]?.textContent, viewerStartupErrorCopy.title)
    assert.equal(panel.children[0]?.id, 'pf-viewer-error-title')
    assert.equal(panel.children[1]?.id, 'pf-viewer-error-description')
    assert.equal(panel.children[1]?.textContent, viewerStartupErrorCopy.description)
    assert.equal(panel.children[2]?.tagName, 'button')
    assert.equal(panel.children[2]?.type, 'button')
    assert.equal(app.viewerHost.children.length, 1)
    assert.equal(app.viewerHost.children[0], panel)
    assert.equal(app.viewerHost.getAttribute('data-state'), 'error')
    assert.equal(app.viewerHost.getAttribute('aria-label'), viewerStartupErrorCopy.stageAriaLabel)

    assert.equal(app.solidSelector.disabled, true)
    assert.equal(app.solidSelector.getAttribute('aria-disabled'), 'true')
    assert.equal(app.solidSelector.getAttribute('aria-describedby'), 'pf-viewer-error-description')

    assert.equal(app.stageBadge.textContent, viewerStartupErrorCopy.stageLabel)
    assert.equal(app.stageBadge.getAttribute('data-state'), 'error')
    assert.equal(app.workspaceHint.hidden, true)
    assert.equal(app.footerStatus.textContent, viewerStartupErrorCopy.footerStatus)
    assert.equal(app.footerStatus.getAttribute('data-state'), 'error')
    assert.doesNotMatch(app.footerStatus.textContent, /Interactive/)

    panel.children[2]?.click()
    assert.equal(reloaded, 1)
  })
})
