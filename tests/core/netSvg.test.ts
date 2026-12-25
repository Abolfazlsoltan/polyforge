import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import { PLATONIC_SOLIDS } from '../../src/core/polyhedra/platonicSolids.ts'
import { generateGlueTabs } from '../../src/core/nets/glueTabs.ts'
import { exportNetSvg } from '../../src/core/export/netSvg.ts'
import { unfoldPolyhedron } from '../../src/core/nets/unfoldPolyhedron.ts'

function getValidNet() {
  const result = unfoldPolyhedron(PLATONIC_SOLIDS.tetrahedron)
  assert.equal(result.status, 'success')
  if (result.status !== 'success') throw new Error('Tetrahedron net is not available')
  return result.net
}

describe('exportNetSvg', () => {
  it('exports explicit millimetre dimensions, margins, cut and fold layers', () => {
    const net = getValidNet()
    const tabs = generateGlueTabs(net)
    assert.equal(tabs.status, 'success')
    if (tabs.status !== 'success') throw new Error('Tetrahedron tabs collided')

    const result = exportNetSvg(net, tabs, { scaleMmPerUnit: 10, marginMm: 7 })
    assert.equal(result.status, 'success')
    if (result.status !== 'success') return

    const { svg, widthMm, heightMm } = result.document
    assert.match(svg, /<svg[^>]*width="[0-9.]+mm"/)
    assert.match(svg, /height="[0-9.]+mm"/)
    assert.match(svg, /viewBox="0 0 [0-9.]+ [0-9.]+"/)
    assert.match(svg, /id="cut-lines"/)
    assert.match(svg, /id="fold-lines"/)
    assert.match(svg, /id="glue-tab-cut-lines"/)
    assert.match(svg, /Print at 100% scale/)
    assert.ok(widthMm > 14 && heightMm > 14)
    assert.ok(!/NaN|Infinity|-Infinity/.test(svg))

    const lines = [...svg.matchAll(/<line ([^>]*)\/>/g)]
    assert.ok(lines.length > 0)
    for (const [, attributes] of lines) {
      const coordinates = [...attributes.matchAll(/(?:x1|y1|x2|y2)="(-?[0-9.]+)"/g)]
      assert.equal(coordinates.length, 4)
      for (const [, value] of coordinates) assert.ok(Number.isFinite(Number(value)))
    }
  })

  it('exports a net without glue tabs when tab generation is omitted', () => {
    const result = exportNetSvg(getValidNet())
    assert.equal(result.status, 'success')
    if (result.status === 'success') {
      assert.match(result.document.svg, /id="glue-tab-cut-lines"><\/g>/)
      assert.match(result.document.svg, /data-kind="fold"/)
      assert.match(result.document.svg, /data-kind="cut"/)
    }
  })

  it('refuses SVG export if tab collisions are reported', () => {
    const net = getValidNet()
    const tabs = generateGlueTabs(net, { widthRatio: 0.5, insetRatio: 0 })
    if (tabs.status === 'collision') {
      const result = exportNetSvg(net, tabs)
      assert.equal(result.status, 'unsupported')
    }
  })

  it('refuses SVG export when the tab generator reports a collision', () => {
    const net = getValidNet()
    const result = exportNetSvg(
      net,
      {
        status: 'collision',
        tabs: [],
        collisions: [{
          tabIndex: 0,
          sourceEdge: [0, 1],
          ownerFaceIndex: 0,
          target: { kind: 'face', faceIndex: 2 },
        }],
        tolerance: net.tolerance,
      },
    )
    assert.equal(result.status, 'unsupported')
    if (result.status === 'unsupported') {
      assert.match(result.reason, /collisions must be resolved/)
    }
  })

  it('rejects invalid scale and margin options', () => {
    const net = getValidNet()
    assert.equal(exportNetSvg(net, undefined, { scaleMmPerUnit: 0 }).status, 'unsupported')
    assert.equal(exportNetSvg(net, undefined, { marginMm: -1 }).status, 'unsupported')
  })

  it('includes a dimensioned sample tetrahedron template with separate cut and fold lines', () => {
    const sample = readFileSync('samples/tetrahedron-net.svg', 'utf8')
    assert.match(sample, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/)
    assert.match(sample, /width="101\.650mm"/)
    assert.match(sample, /height="94\.882mm"/)
    assert.match(sample, /id="cut-lines"/)
    assert.match(sample, /id="fold-lines"/)
    assert.match(sample, /id="glue-tab-cut-lines"/)
    assert.equal((sample.match(/data-kind="fold"/g) ?? []).length, 6)
    assert.equal((sample.match(/data-kind="cut"/g) ?? []).length, 12)
    assert.match(sample, /Print at 100%/)
    assert.ok(!/NaN|Infinity|-Infinity/.test(sample))
    assert.match(sample, /<\/svg>\s*$/)
  })

  it('escapes the SVG title', () => {
    const net = getValidNet()
    const result = exportNetSvg(net, undefined, { title: '<PolyForge & net>' })
    assert.equal(result.status, 'success')
    if (result.status === 'success') {
      assert.match(result.document.svg, /&lt;PolyForge &amp; net&gt;/)
    }
  })
})
