export interface HistoryState<T> {
  readonly entries: readonly T[]
  readonly cursor: number
  readonly limit: number
}

export function createHistory<T>(initial: T, limit = 100): HistoryState<T> {
  if (!Number.isInteger(limit) || limit < 2) {
    throw new RangeError('History limit must be an integer of at least two')
  }
  return { entries: [initial], cursor: 0, limit }
}

export function currentHistoryValue<T>(history: HistoryState<T>): T {
  return history.entries[history.cursor]
}

export function pushHistory<T>(history: HistoryState<T>, value: T): HistoryState<T> {
  const nextEntries = history.entries.slice(0, history.cursor + 1)
  nextEntries.push(value)
  const overflow = Math.max(0, nextEntries.length - history.limit)
  const entries = overflow > 0 ? nextEntries.slice(overflow) : nextEntries
  return { entries, cursor: entries.length - 1, limit: history.limit }
}

export function undoHistory<T>(history: HistoryState<T>): HistoryState<T> {
  return history.cursor > 0 ? { ...history, cursor: history.cursor - 1 } : history
}

export function redoHistory<T>(history: HistoryState<T>): HistoryState<T> {
  return history.cursor < history.entries.length - 1
    ? { ...history, cursor: history.cursor + 1 }
    : history
}

export function canUndoHistory<T>(history: HistoryState<T>): boolean {
  return history.cursor > 0
}

export function canRedoHistory<T>(history: HistoryState<T>): boolean {
  return history.cursor < history.entries.length - 1
}
