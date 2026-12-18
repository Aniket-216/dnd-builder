import { Loader2 } from 'lucide-react'
import { type FormEvent, useId, useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { MAX_IMPORT_BYTES } from '@/config/limits'
import { useBuilderActions } from '@/hooks/useBuilder'
import { notify } from '@/state/toastStore'
import { parseLayoutJson } from '@/utils/serialize'

type Source = 'file' | 'paste'

/** Lets the browser paint the loading state before parsing a large file. */
const nextFrame = () => new Promise((resolve) => setTimeout(resolve, 0))

/**
 * The form inside the dialog. Radix unmounts it when the dialog closes, so
 * every opening starts with a fresh, empty form.
 */
function ImportForm({ onDone }: { onDone: () => void }) {
  const { loadDoc } = useBuilderActions()
  const [source, setSource] = useState<Source>('file')
  const [file, setFile] = useState<File | null>(null)
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const ids = { file: useId(), paste: useId() }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    if (source === 'file' && !file) {
      setError('Choose a .json file first.')
      return
    }
    if (source === 'file' && file && file.size > MAX_IMPORT_BYTES) {
      setError('That file is too large to import (maximum 2 MB).')
      return
    }
    setLoading(true)
    try {
      const raw = source === 'file' && file ? await file.text() : text
      await nextFrame()
      const result = parseLayoutJson(raw)
      if (!result.ok) {
        setError(result.error)
        return
      }
      loadDoc(result.doc)
      const count = result.doc.order.length
      notify({
        tone: result.warnings.length > 0 ? 'info' : 'success',
        message:
          `Imported ${count} block${count === 1 ? '' : 's'}.` +
          (result.warnings.length > 0 ? ` ${result.warnings.join(' ')}` : ''),
      })
      onDone()
    } catch {
      setError("The file couldn't be read.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <form className="grid gap-4" onSubmit={handleSubmit} aria-busy={loading}>
      <Tabs
        value={source}
        onValueChange={(value) => {
          setSource(value === 'paste' ? 'paste' : 'file')
          setError(null)
        }}
      >
        <TabsList className="w-full">
          <TabsTrigger value="file">Upload file</TabsTrigger>
          <TabsTrigger value="paste">Paste JSON</TabsTrigger>
        </TabsList>
        <TabsContent value="file" className="grid gap-2 pt-2">
          <Label htmlFor={ids.file}>Layout file (.json)</Label>
          <Input
            id={ids.file}
            type="file"
            accept="application/json,.json"
            onChange={(e) => {
              setFile(e.target.files?.[0] ?? null)
              setError(null)
            }}
          />
        </TabsContent>
        <TabsContent value="paste" className="grid gap-2 pt-2">
          <Label htmlFor={ids.paste}>Layout JSON</Label>
          <Textarea
            id={ids.paste}
            className="min-h-44 font-mono text-xs"
            value={text}
            spellCheck={false}
            placeholder='{ "app": "dnd-builder", "version": 1, "blocks": [] }'
            onChange={(e) => {
              setText(e.target.value)
              setError(null)
            }}
          />
        </TabsContent>
      </Tabs>

      {error && (
        <p
          className="rounded-md bg-destructive/10 px-3 py-2.5 text-[13px] text-destructive"
          role="alert"
        >
          {error}
        </p>
      )}

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={loading}>
          {loading && <Loader2 className="animate-spin" aria-hidden="true" />}
          {loading ? 'Importing…' : 'Import'}
        </Button>
      </DialogFooter>
    </form>
  )
}

interface ImportDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/**
 * Imports a layout from a file or pasted JSON. The input is untrusted: it is
 * size-checked, parsed and validated, and the layout is replaced only if it
 * passes (as one undoable step).
 */
export function ImportDialog({ open, onOpenChange }: ImportDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Import layout</DialogTitle>
          <DialogDescription>
            Importing replaces the current layout. You can undo it.
          </DialogDescription>
        </DialogHeader>
        <ImportForm onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}
