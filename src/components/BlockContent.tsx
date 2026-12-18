import { ImageIcon } from 'lucide-react'
import { memo, useState } from 'react'
import type { Block, ButtonProps, ContainerProps, ImageProps, TextProps } from '@/types/block'
import { sanitizeUrl } from '@/utils/sanitize'

/**
 * Renders a block's content. Used by both the editor canvas and the preview.
 *
 * Security: user text is only ever rendered as React text nodes (escaped);
 * this app never uses dangerouslySetInnerHTML. URLs are checked again here
 * (defence in depth) even though the store only holds sanitised values, and
 * style values are validated hex colours and clamped numbers.
 */

const ALIGN_TO_FLEX = { left: 'flex-start', center: 'center', right: 'flex-end' } as const

const buttonClass =
  'inline-flex h-full max-w-full items-center justify-center truncate px-5 leading-tight font-semibold no-underline'

function TextView({ props, editing }: { props: TextProps; editing: boolean }) {
  return (
    <div
      className="size-full overflow-hidden rounded-sm px-2 py-1 leading-snug wrap-anywhere whitespace-pre-wrap"
      style={{
        fontSize: props.fontSize,
        fontWeight: props.fontWeight,
        color: props.color,
        background: props.background,
        textAlign: props.align,
      }}
    >
      {props.text ||
        (editing ? <span className="text-muted-foreground/70 italic">Empty text</span> : null)}
    </div>
  )
}

function ImagePlaceholder({ message }: { message: string }) {
  return (
    <div className="flex size-full flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-input bg-muted p-2 text-center text-[13px] text-muted-foreground">
      <ImageIcon className="size-[18px]" aria-hidden="true" />
      <span>{message}</span>
    </div>
  )
}

function LoadedImage({ src, props }: { src: string; props: ImageProps }) {
  const [failed, setFailed] = useState(false)
  if (failed) return <ImagePlaceholder message="Image couldn't be loaded" />
  return (
    <img
      className="block size-full"
      src={src}
      alt={props.alt}
      style={{ objectFit: props.fit, borderRadius: props.radius }}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      draggable={false}
      onError={() => setFailed(true)}
    />
  )
}

function ImageView({ props }: { props: ImageProps }) {
  const src = sanitizeUrl(props.src)
  if (!src) return <ImagePlaceholder message="Add an image URL" />
  // Keyed by src so a new URL gets a fresh load attempt.
  return <LoadedImage key={src} src={src} props={props} />
}

function ButtonView({ props, editing }: { props: ButtonProps; editing: boolean }) {
  const href = sanitizeUrl(props.href)
  const style = {
    fontSize: props.fontSize,
    color: props.color,
    background: props.background,
    borderRadius: props.radius,
  }
  const label = props.label || 'Button'
  return (
    <div
      className="flex size-full items-center p-0.5"
      style={{ justifyContent: ALIGN_TO_FLEX[props.align] }}
    >
      {!editing && href ? (
        <a
          className={`${buttonClass} hover:brightness-110 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring`}
          style={style}
          href={href}
          target="_blank"
          rel="noopener noreferrer nofollow"
        >
          {label}
        </a>
      ) : (
        <span className={buttonClass} style={style}>
          {label}
        </span>
      )}
    </div>
  )
}

function ContainerView({ props }: { props: ContainerProps }) {
  return (
    <div
      className="size-full"
      style={{
        background: props.background,
        borderStyle: 'solid',
        borderColor: props.borderColor,
        borderWidth: props.borderWidth,
        borderRadius: props.radius,
      }}
    />
  )
}

interface BlockContentProps {
  block: Block
  /** In the editor, links don't navigate and empty blocks show hints. */
  editing: boolean
}

export const BlockContent = memo(function BlockContent({ block, editing }: BlockContentProps) {
  switch (block.type) {
    case 'text':
      return <TextView props={block.props} editing={editing} />
    case 'image':
      return <ImageView props={block.props} />
    case 'button':
      return <ButtonView props={block.props} editing={editing} />
    case 'container':
      return <ContainerView props={block.props} />
  }
})
