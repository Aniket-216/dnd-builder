export type TextAlign = 'left' | 'center' | 'right'
export type FontWeight = 'normal' | 'bold'
export type ObjectFit = 'cover' | 'contain'

/** A hex colour (`#rrggbb`) or the literal `transparent`. */
export type Color = string

export interface TextProps {
  text: string
  fontSize: number
  fontWeight: FontWeight
  color: Color
  background: Color
  align: TextAlign
}

export interface ImageProps {
  src: string
  alt: string
  fit: ObjectFit
  radius: number
}

export interface ButtonProps {
  label: string
  href: string
  fontSize: number
  color: Color
  background: Color
  align: TextAlign
  radius: number
}

export interface ContainerProps {
  background: Color
  borderColor: Color
  borderWidth: number
  radius: number
}

export interface BlockPropsMap {
  text: TextProps
  image: ImageProps
  button: ButtonProps
  container: ContainerProps
}

export type BlockType = keyof BlockPropsMap

/** Position and size on the canvas grid, in grid cells (columns × rows). */
export interface Geometry {
  x: number
  y: number
  w: number
  h: number
}

export type BlockOf<T extends BlockType> = Geometry & {
  id: string
  type: T
  props: BlockPropsMap[T]
}

/** Discriminated union of every block kind. */
export type Block = { [T in BlockType]: BlockOf<T> }[BlockType]

export type AnyBlockProps = BlockPropsMap[BlockType]

/**
 * The layout document: the single source of truth the canvas renders from.
 * Blocks are normalised by id so one block can change without touching the
 * others; `order` is the stacking order (last = front-most).
 */
export interface LayoutDoc {
  blocks: ReadonlyMap<string, Block>
  order: readonly string[]
}

/** The on-disk / exported representation. Only layout data, nothing executable. */
export interface LayoutFile {
  app: 'dnd-builder'
  version: 1
  blocks: Block[]
}
