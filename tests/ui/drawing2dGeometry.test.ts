import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  fitViewToPoints2D,
  matchViewAspect2D,
  panViewByPixels2D,
  pinchView2D,
  screenToWorld2D,
  snapPointToGrid2D,
  zoomViewAt2D,
} from '../../src/ui/drawing2d/geometryView.ts'
import {
  canRedoHistory,
  canUndoHistory,
  createHistory,
  currentHistoryValue,
  pushHistory,
  redoHistory,
  undoHistory,
} from '../../src/ui/drawing2d/history.ts'

describe('2D drawing view transforms', () => {
  it('expands the view rather than distorting geometry on narrow screens', () => {
    const wide = matchViewAspect2D({ x: -5, y: -5, width: 10, height: 10 }, 300, 600)
    assert.equal(wide.width, 10)
    assert.equal(wide.height, 20)
    const landscape = matchViewAspect2D({ x: -5, y: -5, width: 10, height: 10 }, 800, 400)
    assert.equal(landscape.width, 20)
    assert.equal(landscape.height, 10)
  })

  it('converts screen coordinates to Cartesian world coordinates', () => {
    assert.deepEqual(
      screenToWorld2D({ x: 50, y: 25 }, { x: -10, y: -5, width: 20, height: 10 }, 100, 50),
      [0, 0],
    )
  })

  it('zooms around a world anchor without moving the anchor on screen', () => {
    const start = { x: -10, y: -5, width: 20, height: 10 }
    const anchor = [2, 1] as const
    const next = zoomViewAt2D(start, anchor, 0.5)
    assert.equal(next.width, 10)
    assert.equal(next.height, 5)
    assert.equal((anchor[0] - next.x) / next.width, (anchor[0] - start.x) / start.width)
    assert.equal((anchor[1] - next.y) / next.height, (anchor[1] - start.y) / start.height)
  })

  it('pans in the natural direction of a finger drag', () => {
    const next = panViewByPixels2D({ x: 0, y: 0, width: 100, height: 50 }, 20, 10, 200, 100)
    assert.deepEqual(next, { x: -10, y: 5, width: 100, height: 50 })
  })

  it('keeps the original world anchor beneath the moving pinch midpoint', () => {
    const start = { x: -10, y: -5, width: 20, height: 10 }
    const next = pinchView2D(start, [0, 0], 100, 200, { x: 120, y: 50 }, 200, 100)
    assert.equal(next.width, 10)
    assert.equal(next.height, 5)
    assert.equal(next.x + (120 / 200) * next.width, 0)
    assert.equal(next.y + (1 - 50 / 100) * next.height, 0)
  })

  it('snaps to a configurable grid and rejects invalid spacing', () => {
    assert.deepEqual(snapPointToGrid2D([1.26, -2.74], 0.5), [1.5, -2.5])
    assert.throws(() => snapPointToGrid2D([1, 2], 0), /spacing/)
  })

  it('fits a collection of points and returns a usable default for empty drawings', () => {
    const view = fitViewToPoints2D([[-2, -1], [4, 3]], 1.5)
    assert.equal(view.width, 9)
    assert.equal(view.x, -3.5)
    assert.equal(view.y, -3.5)
    assert.deepEqual(fitViewToPoints2D([]), { x: -5, y: -5, width: 10, height: 10 })
  })
})

describe('2D drawing undo and redo history', () => {
  it('supports adding, undoing, redoing, and branching after undo', () => {
    let history = createHistory<readonly string[]>([])
    history = pushHistory(history, ['point'])
    history = pushHistory(history, ['point', 'segment'])
    assert.deepEqual(currentHistoryValue(history), ['point', 'segment'])
    history = undoHistory(history)
    assert.deepEqual(currentHistoryValue(history), ['point'])
    assert.equal(canRedoHistory(history), true)
    history = pushHistory(history, ['point', 'circle'])
    assert.deepEqual(currentHistoryValue(history), ['point', 'circle'])
    assert.equal(canRedoHistory(history), false)
    history = undoHistory(history)
    history = redoHistory(history)
    assert.deepEqual(currentHistoryValue(history), ['point', 'circle'])
  })

  it('enforces history limits and handles no-op boundaries', () => {
    let history = createHistory(0, 3)
    history = pushHistory(history, 1)
    history = pushHistory(history, 2)
    history = pushHistory(history, 3)
    assert.deepEqual(history.entries, [1, 2, 3])
    assert.equal(currentHistoryValue(undoHistory(history)), 2)
    assert.equal(canUndoHistory(history), true)
    history = undoHistory(history)
    history = undoHistory(history)
    history = undoHistory(history)
    assert.equal(currentHistoryValue(history), 1)
    assert.equal(undoHistory(history), history)
    assert.equal(canUndoHistory(history), false)
    assert.throws(() => createHistory(0, 1), /at least two/)
  })
})
