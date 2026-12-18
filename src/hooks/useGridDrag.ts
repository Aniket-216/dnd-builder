import {
  type PointerEvent as ReactPointerEvent,
  type RefObject,
  useCallback,
  useEffect,
  useRef,
} from 'react'
import { GRID_COLUMNS, ROW_HEIGHT_PX } from '../config/limits'
import { type CellDelta, type GridDragMode, pixelsToCells } from '../dnd/gridMath'
import { useBuilderStore } from '../state/builderStore'
import type { Geometry } from '../types/block'

/** Mouse/pen: pixels of movement before a press becomes a drag (so clicks still select). */
const MOUSE_THRESHOLD_PX = 4
/** Touch: long-press before dragging, so a swipe still scrolls the page. */
const TOUCH_DELAY_MS = 180
const TOUCH_TOLERANCE_PX = 6
/** Auto-scroll when the pointer is this close to the canvas edge. */
const EDGE_PX = 48
const MAX_SCROLL_SPEED_PX = 18

interface Session {
  id: string
  mode: GridDragMode
  pointerId: number
  pointerType: string
  el: HTMLElement
  start: Geometry
  originX: number
  originY: number
  lastX: number
  lastY: number
  scrollTop: number
  scrollLeft: number
  colWidth: number
  scrollerRect: DOMRect | null
  active: boolean
  cells: CellDelta
  frame: number
  timer: number
}

/**
 * Pointer-driven move and resize for canvas blocks.
 *
 * Why not dnd-kit here: every `useDraggable` subscribes to dnd-kit's shared
 * context, which changes when a drag starts and ends, so every block on the
 * board re-renders twice per drag (measured: O(n) renders, a ~75 ms stall at
 * 1,000 blocks). This hook keeps React out of the drag entirely:
 *
 * - one delegated `pointerdown` on the grid, so blocks need no handlers;
 * - while moving, it writes the snapped transform (or the new size) straight
 *   to the dragged element's style in a rAF loop: zero React renders per frame;
 * - on drop it commits one store update, so only that block re-renders.
 */
export function useGridDrag(
  gridRef: RefObject<HTMLElement | null>,
  scrollerRef: RefObject<HTMLElement | null>,
) {
  const teardownRef = useRef<(() => void) | null>(null)

  // Ends any drag in progress if the canvas unmounts mid-drag.
  useEffect(() => () => teardownRef.current?.(), [])

  return useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      if (teardownRef.current || !event.isPrimary) return
      if (event.pointerType === 'mouse' && event.button !== 0) return
      const target = event.target as HTMLElement
      const el = target.closest<HTMLElement>('[data-block-id]')
      const grid = gridRef.current
      const scroller = scrollerRef.current
      const id = el?.dataset.blockId
      if (!el || !grid || !scroller || !id) return
      const block = useBuilderStore.getState().doc.blocks.get(id)
      if (!block) return

      const s: Session = {
        id,
        mode: target.closest('[data-resize-handle]') ? 'resize' : 'move',
        pointerId: event.pointerId,
        pointerType: event.pointerType,
        el,
        start: { x: block.x, y: block.y, w: block.w, h: block.h },
        originX: event.clientX,
        originY: event.clientY,
        lastX: event.clientX,
        lastY: event.clientY,
        scrollTop: scroller.scrollTop,
        scrollLeft: scroller.scrollLeft,
        colWidth: 0,
        scrollerRect: null,
        active: false,
        cells: { dx: 0, dy: 0 },
        frame: 0,
        timer: 0,
      }

      const applyStyle = () => {
        const { dx, dy } = s.cells
        if (s.mode === 'move') {
          s.el.style.transform = `translate3d(${dx * s.colWidth}px, ${dy * ROW_HEIGHT_PX}px, 0)`
        } else {
          s.el.style.width = `${(s.start.w + dx) * s.colWidth}px`
          s.el.style.height = `${(s.start.h + dy) * ROW_HEIGHT_PX}px`
        }
      }

      const autoScroll = () => {
        const rect = s.scrollerRect
        if (!rect) return
        let speed = 0
        if (s.lastY < rect.top + EDGE_PX) {
          speed = -MAX_SCROLL_SPEED_PX * Math.min(1, (rect.top + EDGE_PX - s.lastY) / EDGE_PX)
        } else if (s.lastY > rect.bottom - EDGE_PX) {
          speed = MAX_SCROLL_SPEED_PX * Math.min(1, (s.lastY - rect.bottom + EDGE_PX) / EDGE_PX)
        }
        if (speed !== 0) scroller.scrollTop += speed
      }

      const tick = () => {
        autoScroll()
        const next = pixelsToCells(
          s.mode,
          s.start,
          s.lastX - s.originX + scroller.scrollLeft - s.scrollLeft,
          s.lastY - s.originY + scroller.scrollTop - s.scrollTop,
          s.colWidth,
        )
        if (next.dx !== s.cells.dx || next.dy !== s.cells.dy) {
          s.cells = next
          applyStyle()
        }
        s.frame = requestAnimationFrame(tick)
      }

      const activate = () => {
        if (s.active) return
        s.active = true
        s.colWidth = grid.getBoundingClientRect().width / GRID_COLUMNS
        s.scrollerRect = scroller.getBoundingClientRect()
        s.el.dataset.dragging = s.mode
        useBuilderStore.getState().actions.select(s.id)
        s.frame = requestAnimationFrame(tick)
      }

      const finish = () => {
        cancelAnimationFrame(s.frame)
        window.clearTimeout(s.timer)
        window.removeEventListener('pointermove', onMove)
        window.removeEventListener('pointerup', onUp)
        window.removeEventListener('pointercancel', finish)
        window.removeEventListener('keydown', onKeyDown, true)
        window.removeEventListener('blur', finish)
        window.removeEventListener('touchmove', onTouchMove)
        s.el.style.transform = ''
        s.el.style.width = ''
        s.el.style.height = ''
        delete s.el.dataset.dragging
        teardownRef.current = null
      }

      function onMove(e: PointerEvent) {
        if (e.pointerId !== s.pointerId) return
        s.lastX = e.clientX
        s.lastY = e.clientY
        if (s.active) return
        const distance = Math.hypot(s.lastX - s.originX, s.lastY - s.originY)
        if (s.pointerType === 'touch') {
          // Moved before the long-press finished: it's a scroll, not a drag.
          if (distance > TOUCH_TOLERANCE_PX) finish()
        } else if (distance > MOUSE_THRESHOLD_PX) {
          activate()
        }
      }

      function onUp(e: PointerEvent) {
        if (e.pointerId !== s.pointerId) return
        if (s.active) {
          const { dx, dy } = s.cells
          const { actions } = useBuilderStore.getState()
          // One store update per drag. Clamping keeps the block on the canvas.
          if (s.mode === 'move') actions.moveBlockBy(s.id, dx, dy)
          else actions.setGeometry(s.id, { w: s.start.w + dx, h: s.start.h + dy })
        }
        finish()
      }

      function onKeyDown(e: KeyboardEvent) {
        if (e.key === 'Escape' && s.active) {
          e.preventDefault()
          e.stopPropagation()
          finish()
        }
      }

      // Once a touch drag is active, stop the page from scrolling under it.
      function onTouchMove(e: TouchEvent) {
        if (s.active) e.preventDefault()
      }

      window.addEventListener('pointermove', onMove)
      window.addEventListener('pointerup', onUp)
      window.addEventListener('pointercancel', finish)
      window.addEventListener('keydown', onKeyDown, true)
      window.addEventListener('blur', finish)
      window.addEventListener('touchmove', onTouchMove, { passive: false })
      if (s.pointerType === 'touch') s.timer = window.setTimeout(activate, TOUCH_DELAY_MS)
      teardownRef.current = finish
    },
    [gridRef, scrollerRef],
  )
}
