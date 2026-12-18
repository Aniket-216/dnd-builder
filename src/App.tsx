import { useCallback, useEffect, useRef, useState } from 'react'
import { ImportDialog } from './components/ImportDialog'
import { Preview } from './components/Preview'
import { Toaster } from './components/Toaster'
import { type Device, type Mode, Toolbar } from './components/Toolbar'
import { Workspace } from './components/Workspace'
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts'
import { notify } from './state/toastStore'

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
  const closeImport = useCallback(() => setImportOpen(false), [])

  return (
    <div className="app">
      <Toolbar
        mode={mode}
        device={device}
        onModeChange={setMode}
        onDeviceChange={setDevice}
        onImport={openImport}
      />
      <main className="app-main">
        {mode === 'edit' ? <Workspace /> : <Preview device={device} />}
      </main>
      {importOpen && <ImportDialog onClose={closeImport} />}
      <Toaster />
    </div>
  )
}

export default App
