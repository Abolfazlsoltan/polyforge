import assert from 'node:assert/strict'
import { afterEach, describe, it } from 'node:test'
import { createHelpDisclosure, helpGuide } from '../../src/ui/helpPanel.ts'

class FakeNode {
  tagName: string
  className = ''
  textContent = ''
  children: FakeNode[] = []
  readonly attributes = new Map<string, string>()

  constructor(tagName: string) {
    this.tagName = tagName
  }

  setAttribute(name: string, value: string): void {
    this.attributes.set(name, value)
  }

  getAttribute(name: string): string | null {
    return this.attributes.get(name) ?? null
  }

  append(...nodes: FakeNode[]): void {
    this.children.push(...nodes)
  }

  appendChild(node: FakeNode): FakeNode {
    this.children.push(node)
    return node
  }
}

function installDocument(): void {
  Object.assign(globalThis, {
    document: {
      createElement(tagName: string) {
        return new FakeNode(tagName)
      },
      createTextNode(text: string) {
        const node = new FakeNode('#text')
        node.textContent = text
        return node
      },
    },
  })
}

describe('in-app help panel', () => {
  afterEach(() => {
    delete (globalThis as { document?: unknown }).document
  })

  it('explains the implemented Phase 1 workflow and does not advertise later features', () => {
    const copy = helpGuide.steps.map((step) => `${step.title} ${step.body}`).join(' ')

    assert.match(copy, /Platonic solids/)
    assert.match(copy, /Drag to rotate/)
    assert.match(copy, /Scroll or pinch to zoom/)
    assert.match(copy, /face, edge, or vertex/)
    assert.match(copy, /tap/)
    assert.match(copy, /Escape to clear the selection/)
    assert.doesNotMatch(copy, /\b(net|SVG|STL|3MF|export|printing)\b/i)
  })

  it('builds a closed, labelled disclosure from a summary and an ordered guide', () => {
    installDocument()

    const help = createHelpDisclosure() as unknown as FakeNode
    const trigger = help.children[0]
    const panel = help.children[1]
    const title = panel?.children[0]
    const list = panel?.children[1]

    assert.equal(help.tagName, 'details')
    assert.equal(help.className, 'pf-help')
    assert.equal(help.getAttribute('open'), null)
    assert.equal(help.children.length, 2)

    assert.equal(trigger?.tagName, 'summary')
    assert.equal(trigger?.className, 'pf-help__trigger')
    assert.equal(trigger?.textContent, helpGuide.triggerLabel)

    assert.equal(panel?.tagName, 'section')
    assert.equal(panel?.className, 'pf-help__panel')
    assert.equal(panel?.getAttribute('aria-label'), helpGuide.panelLabel)
    assert.equal(title?.tagName, 'h2')
    assert.equal(title?.textContent, helpGuide.title)
    assert.equal(list?.tagName, 'ol')
    assert.equal(list?.children.length, helpGuide.steps.length)

    helpGuide.steps.forEach((step, index) => {
      const item = list?.children[index]
      assert.equal(item?.tagName, 'li')
      assert.equal(item?.children[0]?.tagName, 'strong')
      assert.equal(item?.children[0]?.textContent, `${step.title}: `)
      assert.equal(item?.children[1]?.textContent, step.body)
    })
  })
})
