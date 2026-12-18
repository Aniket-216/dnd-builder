import { ImageIcon, type LucideIcon, RectangleHorizontal, SquareDashed, Type } from 'lucide-react'
import type { BlockType } from '@/types/block'

/** One icon per block type, shared by the palette and the layers list. */
export const blockIcons: Record<BlockType, LucideIcon> = {
  text: Type,
  image: ImageIcon,
  button: RectangleHorizontal,
  container: SquareDashed,
}
