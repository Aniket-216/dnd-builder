/** Canvas grid. Blocks are positioned in whole cells, which gives snap-to-grid for free. */
export const GRID_COLUMNS = 12
export const ROW_HEIGHT_PX = 20
export const MAX_ROWS = 4000
export const MAX_BLOCK_ROWS = 60
/** Empty rows kept below the lowest block so there is always room to drop. */
export const CANVAS_SPARE_ROWS = 12
export const CANVAS_MIN_ROWS = 30

/** Hard limits applied to user input and imported data. */
export const MAX_BLOCKS = 5000
export const MAX_IMPORT_BYTES = 2 * 1024 * 1024
export const MAX_TEXT_LENGTH = 2000
export const MAX_LABEL_LENGTH = 80
export const MAX_ALT_LENGTH = 200
export const MAX_URL_LENGTH = 2048

export const HISTORY_LIMIT = 100
/** Consecutive edits to the same field within this window become one undo step. */
export const HISTORY_COALESCE_MS = 800

export const STORAGE_KEY = 'dnd-builder:layout:v1'
export const AUTOSAVE_DELAY_MS = 400
