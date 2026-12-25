// Each scenario runs in a fresh process with its own deterministic city and save.
const T = require('three')
const assert = require('node:assert/strict')
const { buildSync } = require('esbuild')
const { outputFiles } = buildSync({
  stdin: {
    contents: "export * from './tutorial'; export * from './parkour'; export * from './chase'; export * from './streets'",
    resolveDir: process.cwd()
  },
  bundle: true, external: ['three'], platform: 'node', write: false
})
const mod = {}
new Function('module', 'require', outputFiles[0].text)(mod, require)
const { createPark, createChase, streets, training } = mod.exports
const g = new T.Group()
const noop = () => {}
const p = createPark(g, null, { value: 0 }, noop, noop, true)
let seed = 381
const c = createChase(g, p, noop, () => (seed = seed * 16807 % 2147483647) / 2147483647)
const canvas = { getContext: () => new Proxy({}, { get: () => noop }) }
global.document = { getElementById: () => canvas, createElement: () => canvas }
const save = new Map()
global.localStorage = { setItem: (k, v) => save.set(k, v), getItem: k => save.get(k), removeItem: k => save.delete(k) }
const town = streets(g, p, c, noop, noop)
module.exports = { T, assert, createPark, training, p, c, town, save, noop }
