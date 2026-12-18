import { MAX_ALT_LENGTH, MAX_LABEL_LENGTH, MAX_TEXT_LENGTH } from '../config/limits'
import type {
  Block,
  BlockPropsMap,
  BlockType,
  Geometry,
  ObjectFit,
  TextAlign,
} from '../types/block'
import { clampGeometry } from '../utils/helpers'
import {
  sanitizeColor,
  sanitizeEnum,
  sanitizeInt,
  sanitizeOptionalUrl,
  sanitizeText,
} from '../utils/sanitize'

/**
 * Block registry: one entry per block type holding its defaults, its
 * validation schema and the fields the properties panel shows. The palette,
 * renderer, properties panel and import validation all read from here, so a
 * new block type is added in one place.
 */

type Validator<V> = (raw: unknown) => V | undefined
type PropSchema<P> = { [K in keyof P]-?: Validator<P[K]> }

interface FieldBase<P> {
  key: keyof P & string
  label: string
}

export type FieldDef<P> = FieldBase<P> &
  (
    | { kind: 'text'; maxLength: number; multiline?: boolean; placeholder?: string }
    | { kind: 'url'; placeholder?: string }
    | { kind: 'number'; min: number; max: number; unit?: string }
    | { kind: 'color'; allowTransparent?: boolean }
    | { kind: 'select'; options: readonly { value: string; label: string }[] }
  )

export interface BlockDefinition<T extends BlockType> {
  type: T
  label: string
  description: string
  defaultSize: Pick<Geometry, 'w' | 'h'>
  createProps: () => BlockPropsMap[T]
  schema: PropSchema<BlockPropsMap[T]>
  fields: readonly FieldDef<BlockPropsMap[T]>[]
}

const ALIGNS: readonly TextAlign[] = ['left', 'center', 'right']
const FITS: readonly ObjectFit[] = ['cover', 'contain']
const ALIGN_OPTIONS = [
  { value: 'left', label: 'Left' },
  { value: 'center', label: 'Center' },
  { value: 'right', label: 'Right' },
] as const

const fontSize = (v: unknown) => sanitizeInt(v, 10, 96)
const radius = (v: unknown) => sanitizeInt(v, 0, 64)
const solidColor = (v: unknown) => sanitizeColor(v)
const anyColor = (v: unknown) => sanitizeColor(v, true)
const align = (v: unknown) => sanitizeEnum(v, ALIGNS)

const text: BlockDefinition<'text'> = {
  type: 'text',
  label: 'Text',
  description: 'Paragraph or heading',
  defaultSize: { w: 6, h: 3 },
  createProps: () => ({
    text: 'Your text here',
    fontSize: 18,
    fontWeight: 'normal',
    color: '#1f2937',
    background: 'transparent',
    align: 'left',
  }),
  schema: {
    text: (v) => sanitizeText(v, MAX_TEXT_LENGTH),
    fontSize,
    fontWeight: (v) => sanitizeEnum(v, ['normal', 'bold'] as const),
    color: solidColor,
    background: anyColor,
    align,
  },
  fields: [
    { key: 'text', label: 'Text', kind: 'text', maxLength: MAX_TEXT_LENGTH, multiline: true },
    { key: 'fontSize', label: 'Font size', kind: 'number', min: 10, max: 96, unit: 'px' },
    {
      key: 'fontWeight',
      label: 'Weight',
      kind: 'select',
      options: [
        { value: 'normal', label: 'Regular' },
        { value: 'bold', label: 'Bold' },
      ],
    },
    { key: 'align', label: 'Alignment', kind: 'select', options: ALIGN_OPTIONS },
    { key: 'color', label: 'Text colour', kind: 'color' },
    { key: 'background', label: 'Background', kind: 'color', allowTransparent: true },
  ],
}

const image: BlockDefinition<'image'> = {
  type: 'image',
  label: 'Image',
  description: 'Picture from a URL',
  defaultSize: { w: 4, h: 8 },
  createProps: () => ({ src: '', alt: '', fit: 'cover', radius: 8 }),
  schema: {
    src: sanitizeOptionalUrl,
    alt: (v) => sanitizeText(v, MAX_ALT_LENGTH),
    fit: (v) => sanitizeEnum(v, FITS),
    radius,
  },
  fields: [
    { key: 'src', label: 'Image URL', kind: 'url', placeholder: 'https://example.com/photo.jpg' },
    {
      key: 'alt',
      label: 'Alt text',
      kind: 'text',
      maxLength: MAX_ALT_LENGTH,
      placeholder: 'Describe the image',
    },
    {
      key: 'fit',
      label: 'Fit',
      kind: 'select',
      options: [
        { value: 'cover', label: 'Fill (crop)' },
        { value: 'contain', label: 'Fit (letterbox)' },
      ],
    },
    { key: 'radius', label: 'Corner radius', kind: 'number', min: 0, max: 64, unit: 'px' },
  ],
}

const button: BlockDefinition<'button'> = {
  type: 'button',
  label: 'Button',
  description: 'Call-to-action link',
  defaultSize: { w: 3, h: 3 },
  createProps: () => ({
    label: 'Click me',
    href: '',
    fontSize: 16,
    color: '#ffffff',
    background: '#4f46e5',
    align: 'center',
    radius: 8,
  }),
  schema: {
    label: (v) => sanitizeText(v, MAX_LABEL_LENGTH),
    href: sanitizeOptionalUrl,
    fontSize,
    color: solidColor,
    background: anyColor,
    align,
    radius,
  },
  fields: [
    { key: 'label', label: 'Label', kind: 'text', maxLength: MAX_LABEL_LENGTH },
    { key: 'href', label: 'Link URL', kind: 'url', placeholder: 'https://example.com' },
    { key: 'fontSize', label: 'Font size', kind: 'number', min: 10, max: 96, unit: 'px' },
    { key: 'align', label: 'Alignment', kind: 'select', options: ALIGN_OPTIONS },
    { key: 'color', label: 'Text colour', kind: 'color' },
    { key: 'background', label: 'Background', kind: 'color', allowTransparent: true },
    { key: 'radius', label: 'Corner radius', kind: 'number', min: 0, max: 64, unit: 'px' },
  ],
}

const container: BlockDefinition<'container'> = {
  type: 'container',
  label: 'Container',
  description: 'Box to group content',
  defaultSize: { w: 12, h: 10 },
  createProps: () => ({
    background: '#f3f4f6',
    borderColor: '#d1d5db',
    borderWidth: 1,
    radius: 12,
  }),
  schema: {
    background: anyColor,
    borderColor: solidColor,
    borderWidth: (v) => sanitizeInt(v, 0, 16),
    radius,
  },
  fields: [
    { key: 'background', label: 'Background', kind: 'color', allowTransparent: true },
    { key: 'borderColor', label: 'Border colour', kind: 'color' },
    { key: 'borderWidth', label: 'Border width', kind: 'number', min: 0, max: 16, unit: 'px' },
    { key: 'radius', label: 'Corner radius', kind: 'number', min: 0, max: 64, unit: 'px' },
  ],
}

export const blockDefinitions: { readonly [T in BlockType]: BlockDefinition<T> } = {
  text,
  image,
  button,
  container,
}

export const BLOCK_TYPES = Object.keys(blockDefinitions) as BlockType[]

export function isBlockType(value: unknown): value is BlockType {
  return typeof value === 'string' && Object.hasOwn(blockDefinitions, value)
}

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  const proto = Object.getPrototypeOf(value)
  return proto === Object.prototype || proto === null
}

/** Loosely typed view of a definition, for code that works across all block types. */
interface AnyDefinition {
  createProps: () => Record<string, unknown>
  schema: Record<string, Validator<unknown>>
}

/**
 * Validates block props against the type's schema and returns a fresh object
 * holding only the known keys. Missing keys fall back to defaults; a present
 * but invalid value rejects the whole object.
 */
export function sanitizeProps<T extends BlockType>(
  type: T,
  raw: unknown,
): BlockPropsMap[T] | undefined {
  if (!isPlainObject(raw)) return undefined
  const def = blockDefinitions[type] as unknown as AnyDefinition
  const defaults = def.createProps()
  const out: Record<string, unknown> = {}
  for (const [key, validate] of Object.entries(def.schema)) {
    if (!Object.hasOwn(raw, key)) {
      out[key] = defaults[key]
      continue
    }
    const value = validate(raw[key])
    if (value === undefined) return undefined
    out[key] = value
  }
  return out as unknown as BlockPropsMap[T]
}

export function createBlock(type: BlockType, id: string, at: Pick<Geometry, 'x' | 'y'>): Block {
  const def = blockDefinitions[type]
  const geometry = clampGeometry({ ...at, ...def.defaultSize })
  return { id, type, ...geometry, props: def.createProps() } as Block
}
