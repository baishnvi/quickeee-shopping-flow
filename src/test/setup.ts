import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

// The success page fires confetti on mount; keep jsdom quiet.
vi.mock('canvas-confetti', () => ({ default: vi.fn() }));

// Plain functions (not vi.fn) so `restoreMocks: true` never strips them.
function createMediaQueryList(query: string): MediaQueryList {
  return {
    matches: false,
    media: query,
    onchange: null,
    addListener: () => undefined,
    removeListener: () => undefined,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    dispatchEvent: () => false,
  } as MediaQueryList;
}

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  configurable: true,
  value: (query: string) => createMediaQueryList(query),
});

Object.defineProperty(window, 'scrollTo', {
  writable: true,
  configurable: true,
  value: () => undefined,
});

Object.defineProperty(Element.prototype, 'scrollIntoView', {
  writable: true,
  configurable: true,
  value: () => undefined,
});

if (typeof window.requestAnimationFrame !== 'function') {
  Object.defineProperty(window, 'requestAnimationFrame', {
    writable: true,
    configurable: true,
    value: (callback: FrameRequestCallback) => window.setTimeout(() => callback(Date.now()), 0),
  });
  Object.defineProperty(window, 'cancelAnimationFrame', {
    writable: true,
    configurable: true,
    value: (handle: number) => window.clearTimeout(handle),
  });
}

Object.defineProperty(navigator, 'clipboard', {
  writable: true,
  configurable: true,
  value: {
    writeText: async () => undefined,
    readText: async () => '',
  },
});

Object.defineProperty(URL, 'createObjectURL', {
  writable: true,
  configurable: true,
  value: () => 'blob:nimbu-mock',
});

Object.defineProperty(URL, 'revokeObjectURL', {
  writable: true,
  configurable: true,
  value: () => undefined,
});

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  document.body.className = '';
  document.body.style.overflow = '';
  document.title = '';
});
