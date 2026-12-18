import { Loader2 } from 'lucide-react'
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { type Device, type Mode, Toolbar } from './components/Toolbar'
import { Workspace } from './components/Workspace'
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts'
import { notify } from './state/toastStore'

// Not needed for the first paint: loaded the first time they're opened.
const ImportDialog = lazy(() =>
  import('./components/ImportDialog').then((m) => ({ default: m.ImportDialog })),
)
const Preview = lazy(() => import('./components/Preview').then((m) => ({ default: m.Preview })))

function Loading() {
  return (
    <div className="grid h-full place-items-center text-muted-foreground" role="status">
      <Loader2 className="size-5 animate-spin" aria-label="Loading" />
    </div>
  )
}

interface AppProps {
  /** Message from restoring the saved layout at startup, if any. */
  startupNotice?: string | null
}

/** App shell: owns only UI state (mode, preview width, import dialog). */
function App({ startupNotice = null }: AppProps) {
  const [mode, setMode] = useState<Mode>('edit')
  const [device, setDevice] = useState<Device>('desktop')
  const [importOpen, setImportOpen] = useState(false)
  const noticeShown = useRef(false)

  useKeyboardShortcuts(mode === 'edit' && !importOpen)

  useEffect(() => {
    if (startupNotice && !noticeShown.current) {
      noticeShown.current = true
      notify({ tone: 'error', message: startupNotice })
    }
  }, [startupNotice])

  const openImport = useCallback(() => setImportOpen(true), [])

  return (
    <TooltipProvider delayDuration={300}>
      <div className="flex min-h-dvh flex-col md:h-dvh">
        <Toolbar
          mode={mode}
          device={device}
          onModeChange={setMode}
          onDeviceChange={setDevice}
          onImport={openImport}
        />
        <main className="min-h-0 flex-1">
          {mode === 'edit' ? (
            <Workspace />
          ) : (
            <Suspense fallback={<Loading />}>
              <Preview device={device} />
            </Suspense>
          )}
        </main>
        {importOpen && (
          <Suspense fallback={null}>
            <ImportDialog open onOpenChange={setImportOpen} />
          </Suspense>
        )}
        <Toaster position="bottom-right" closeButton />
      </div>
    </TooltipProvider>
  )
}

export default App
