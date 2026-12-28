/**
 * Concise Phase 1 usage guide shown from the application header.
 * Presentation only: no geometry and no Three.js.
 */

export interface HelpGuideStep {
  title: string
  body: string
}

export const helpGuide = {
  triggerLabel: 'Help',
  title: 'Explore a solid',
  panelLabel: 'How to use PolyForge',
  steps: [
    {
      title: 'Choose a solid',
      body: 'Use the Solid menu to switch between the five Platonic solids.',
    },
    {
      title: 'Move the view',
      body: 'Drag to rotate the model. Scroll or pinch to zoom.',
    },
    {
      title: 'Inspect parts',
      body: 'Hover, click, or tap a face, edge, or vertex to highlight it. Press Escape to clear the selection.',
    },
    {
      title: 'Read measurements',
      body: 'The Measurements card shows the selected solid’s vertex, edge, and face counts, Euler characteristic, surface area, volume, and centroid.',
    },
    {
      title: 'Inspect the net',
      body: 'The 2D net sits beside the model on a wide screen. On a narrow screen, use the 2D view. Select a face in either view. SVG download stays off when the net reports overlap or a glue-tab collision.',
    },
  ],
} as const satisfies {
  triggerLabel: string
  title: string
  panelLabel: string
  steps: readonly HelpGuideStep[]
}

/** Native disclosure so the guide stays keyboard-accessible without extra widgets. */
export function createHelpDisclosure(): HTMLDetailsElement {
  const help = document.createElement('details')
  help.className = 'pf-help'

  const trigger = document.createElement('summary')
  trigger.className = 'pf-help__trigger'
  trigger.textContent = helpGuide.triggerLabel
  help.appendChild(trigger)

  const panel = document.createElement('section')
  panel.className = 'pf-help__panel'
  panel.setAttribute('aria-label', helpGuide.panelLabel)

  const title = document.createElement('h2')
  title.className = 'pf-help__title'
  title.textContent = helpGuide.title
  panel.appendChild(title)

  const list = document.createElement('ol')
  list.className = 'pf-help__list'
  for (const step of helpGuide.steps) {
    const item = document.createElement('li')
    const label = document.createElement('strong')
    label.textContent = `${step.title}: `
    item.append(label, document.createTextNode(step.body))
    list.appendChild(item)
  }
  panel.appendChild(list)
  help.appendChild(panel)

  help.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !help.open) return
    event.preventDefault()
    event.stopPropagation()
    help.open = false
    trigger.focus()
  })

  return help
}
