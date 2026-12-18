import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { initialBuilderState, useBuilderStore } from '../state/builderStore'
import { useToastStore } from '../state/toastStore'

// jsdom gaps used by the app.
if (!HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.open = false
    this.dispatchEvent(new Event('close'))
  }
}
Element.prototype.scrollIntoView ??= () => {}

afterEach(() => {
  cleanup()
  useBuilderStore.setState(initialBuilderState)
  useToastStore.setState({ toasts: [] })
  localStorage.clear()
})
