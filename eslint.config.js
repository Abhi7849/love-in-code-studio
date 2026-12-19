// ESLint flat config (v130 WS8). Vanilla browser JS, no build step.
// Goal: catch genuine bugs (undefined names like the v98 `r is not defined`,
// duplicate keys, unreachable code) without flooding legacy code with style noise.
// Style rules are warnings; CI fails only on errors.
'use strict';

const browserGlobals = {
  window: 'readonly', document: 'readonly', navigator: 'readonly',
  location: 'readonly', history: 'readonly', localStorage: 'readonly',
  sessionStorage: 'readonly', console: 'readonly', fetch: 'readonly',
  setTimeout: 'readonly', clearTimeout: 'readonly', setInterval: 'readonly',
  clearInterval: 'readonly', requestAnimationFrame: 'readonly',
  cancelAnimationFrame: 'readonly', performance: 'readonly',
  URL: 'readonly', URLSearchParams: 'readonly', Blob: 'readonly',
  File: 'readonly', FileReader: 'readonly', FormData: 'readonly',
  Headers: 'readonly', Request: 'readonly', Response: 'readonly',
  AbortController: 'readonly', AbortSignal: 'readonly',
  Audio: 'readonly', AudioContext: 'readonly', webkitAudioContext: 'readonly',
  OfflineAudioContext: 'readonly', MediaRecorder: 'readonly',
  MediaStream: 'readonly', Image: 'readonly', ImageData: 'readonly',
  Path2D: 'readonly', DOMParser: 'readonly', XMLSerializer: 'readonly',
  MutationObserver: 'readonly', IntersectionObserver: 'readonly',
  ResizeObserver: 'readonly', Worker: 'readonly', ServiceWorker: 'readonly',
  caches: 'readonly', indexedDB: 'readonly', crypto: 'readonly',
  TextEncoder: 'readonly', TextDecoder: 'readonly', atob: 'readonly',
  btoa: 'readonly', alert: 'readonly', confirm: 'readonly', prompt: 'readonly',
  getComputedStyle: 'readonly', matchMedia: 'readonly',
  devicePixelRatio: 'readonly', innerWidth: 'readonly', innerHeight: 'readonly',
  scrollX: 'readonly', scrollY: 'readonly', scrollTo: 'readonly',
  addEventListener: 'readonly', removeEventListener: 'readonly',
  dispatchEvent: 'readonly', CustomEvent: 'readonly', Event: 'readonly',
  KeyboardEvent: 'readonly', MouseEvent: 'readonly', PointerEvent: 'readonly',
  TouchEvent: 'readonly', WheelEvent: 'readonly', DragEvent: 'readonly',
  ClipboardEvent: 'readonly', InputEvent: 'readonly', FocusEvent: 'readonly',
  HTMLElement: 'readonly', HTMLCanvasElement: 'readonly', Element: 'readonly',
  Node: 'readonly', NodeList: 'readonly', SVGElement: 'readonly',
  CanvasRenderingContext2D: 'readonly', OffscreenCanvas: 'readonly',
  createImageBitmap: 'readonly', structuredClone: 'readonly',
  queueMicrotask: 'readonly', self: 'readonly', globalThis: 'readonly',
  // UMD guards (`typeof module !== 'undefined'`) in dual browser/Node modules.
  module: 'readonly', exports: 'readonly', require: 'readonly',
  // Cross-file module globals assigned via window.* in sibling scripts.
  LCVAgentsApi: 'readonly', LCVAudioEngine: 'readonly', LCVBgEngine: 'readonly',
  LCVCipher: 'readonly', LCVCore: 'readonly', LCVEditorGrade: 'readonly',
  LCVExport: 'readonly', LCVFilters: 'readonly', LCVFinalValidate: 'readonly',
  LCVIndependentAsr: 'readonly', LCVMusicSync: 'readonly',
  LCVQualityJudge: 'readonly', LCVRecovery: 'readonly', LCVUtils: 'readonly',
  requestIdleCallback: 'readonly', cancelIdleCallback: 'readonly',
  VideoEncoder: 'readonly', AudioEncoder: 'readonly', VideoFrame: 'readonly',
  AudioData: 'readonly', MP4Mux: 'readonly', LCV: 'readonly', Buffer: 'readonly',
  RomanLyrics: 'readonly', SongMood: 'readonly', SyncedLyrics: 'readonly',
  TranscriptPaste: 'readonly', TrendingSongs: 'readonly', WhisperChain: 'readonly',
};
const nodeGlobals = {
  console: 'readonly', process: 'readonly', Buffer: 'readonly',
  __dirname: 'readonly', __filename: 'readonly', module: 'writable',
  exports: 'writable', require: 'readonly', setTimeout: 'readonly',
  clearTimeout: 'readonly', setInterval: 'readonly', clearInterval: 'readonly',
  setImmediate: 'readonly', clearImmediate: 'readonly', URL: 'readonly',
  URLSearchParams: 'readonly', TextEncoder: 'readonly', TextDecoder: 'readonly',
  fetch: 'readonly', AbortController: 'readonly', AbortSignal: 'readonly',
  crypto: 'readonly', structuredClone: 'readonly', queueMicrotask: 'readonly',
  globalThis: 'readonly', performance: 'readonly',
};
const bugRules = {
  'no-undef': 'error',
  'no-dupe-keys': 'error',
  'no-dupe-args': 'error',
  'no-duplicate-case': 'error',
  'no-unreachable': 'error',
  'no-debugger': 'error',
  'no-const-assign': 'error',
  'no-self-assign': 'error',
  'no-self-compare': 'warn',
  'no-constant-condition': ['warn', { checkLoops: false }],
  'no-empty': ['warn', { allowEmptyCatch: true }],
  'no-unused-vars': ['warn', { args: 'none', caughtErrors: 'none' }],
  eqeqeq: ['warn', 'smart'],
};

module.exports = [
  { ignores: ['node_modules/**', 'backend/node_modules/**', 'screenshots/**', 'test-results/**', 'playwright-report/**'] },
  {
    files: ['*.js'],
    languageOptions: { ecmaVersion: 2022, sourceType: 'script', globals: browserGlobals },
    rules: bugRules,
  },
  {
    // Service worker + ASR worker: worker scope.
    files: ['sw.js', 'asr-worker.js'],
    languageOptions: {
      ecmaVersion: 2022, sourceType: 'script',
      globals: { ...browserGlobals, importScripts: 'readonly', clients: 'readonly', registration: 'readonly', skipWaiting: 'readonly', postMessage: 'readonly', onmessage: 'writable' },
    },
    rules: bugRules,
  },
  {
    files: ['backend/**/*.js', 'tools/**/*.js', 'agents/**/*.js', 'eslint.config.js', 'playwright.config.js', 'tests/**/*.js'],
    languageOptions: { ecmaVersion: 2022, sourceType: 'commonjs', globals: nodeGlobals },
    rules: bugRules,
  },
];
