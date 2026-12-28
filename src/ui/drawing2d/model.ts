import type {
  Circle2,
  Line2,
  Point2,
  Polygon2,
  Ray2,
  Segment2,
  Triangle2,
  Arc2,
  Sector2,
  StarPolygon2,
  Angle2,
} from '../../core/geometry2d/types'

export type DrawingEntity =
  | { readonly id: string; readonly kind: 'point'; readonly geometry: Point2; readonly color: string }
  | { readonly id: string; readonly kind: 'line'; readonly geometry: Line2; readonly color: string }
  | { readonly id: string; readonly kind: 'ray'; readonly geometry: Ray2; readonly color: string }
  | { readonly id: string; readonly kind: 'segment'; readonly geometry: Segment2; readonly color: string }
  | { readonly id: string; readonly kind: 'circle'; readonly geometry: Circle2; readonly color: string }
  | { readonly id: string; readonly kind: 'polygon'; readonly geometry: Polygon2; readonly color: string }
  | { readonly id: string; readonly kind: 'triangle'; readonly geometry: Triangle2; readonly color: string }
  | { readonly id: string; readonly kind: 'arc'; readonly geometry: Arc2; readonly color: string }
  | { readonly id: string; readonly kind: 'sector'; readonly geometry: Sector2; readonly color: string }
  | { readonly id: string; readonly kind: 'star-polygon'; readonly geometry: StarPolygon2; readonly color: string }
  | { readonly id: string; readonly kind: 'angle'; readonly geometry: Angle2; readonly color: string }

export type DrawingTool =
  | 'select'
  | 'point'
  | 'segment'
  | 'line'
  | 'ray'
  | 'circle'
  | 'triangle'
  | 'regular-polygon'
  | 'star-polygon'
  | 'arc'
  | 'sector'
  | 'angle'
  | 'angle-bisector'
  | 'tangent'
  | 'parallel'
  | 'perpendicular'
  | 'intersection'
  | 'pan'

export type WorkspaceColor = '#5eead4' | '#60a5fa' | '#fbbf24' | '#c084fc' | '#fb7185' | '#e2e8f0'

export const DRAWING_COLORS: readonly WorkspaceColor[] = [
  '#5eead4',
  '#60a5fa',
  '#fbbf24',
  '#c084fc',
  '#fb7185',
  '#e2e8f0',
]
