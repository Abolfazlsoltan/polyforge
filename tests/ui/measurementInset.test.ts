import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { measurementInsetTop } from '../../src/ui/measurementInset.ts'

describe('measurement inset below the application header', () => {
  it('keeps the readout below the measured header bottom', () => {
    assert.equal(measurementInsetTop(72), '72px')
    assert.equal(measurementInsetTop(140.2), '141px')
  })

  it('treats a missing header measurement as the top of the viewport', () => {
    assert.equal(measurementInsetTop(Number.NaN), '0px')
    assert.equal(measurementInsetTop(-8), '0px')
  })
})
