import '@testing-library/jest-dom/vitest'

// jsdom has no ResizeObserver. Radix checkboxes and selects measure
// themselves with one when they sit inside a <form>.
if (!('ResizeObserver' in globalThis)) {
  class ResizeObserverStub {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  globalThis.ResizeObserver = ResizeObserverStub
}
