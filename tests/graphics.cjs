const assert = require('node:assert/strict')
const T = require('three')
const { buildSync } = require('esbuild')
const { outputFiles } = buildSync({
  stdin: { contents: "export * from './cinema';export * from './surfaces'", resolveDir: process.cwd() },
  external: ['three'], bundle: true, platform: 'node', write: false
})
const mod = {}
new Function('module', 'require', outputFiles[0].text)(mod, require)
const { cinema, finishMaterial } = mod.exports

// Verify render scheduling and the reflected viewpoint with real Three.js
// transforms. The browser suite separately compiles the shaders on WebGL.
const scene = new T.Scene(), cam = new T.PerspectiveCamera(74, 16/9, .12, 2000)
scene.fog = new T.FogExp2(0xffddcc, .007)
cam.position.set(0, 12, 0)
cam.updateMatrixWorld()
const concrete = finishMaterial('concrete')
assert.equal(concrete.normalMap, finishMaterial('concrete').normalMap)
assert(concrete.roughnessMap && concrete.roughnessMap !== concrete.normalMap)
scene.add(new T.Mesh(new T.BoxGeometry(), concrete))
const sky = { rain: 0, solar: { value: .48 } }
const roof = { x: 0, z: 0, base: 10, slope: .25, size: 12 }
const runner = { roofs: new Map([[0, roof]]) }
let target = null
const passes = []
const renderer = {
  domElement: { width: 1280, height: 720 },
  extensions: { has: () => true },
  setRenderTarget(t) { target = t },
  getRenderTarget() { return target },
  render(object, camera) {
    passes.push(target?.width || 'display')
    if (target?.width === 384) {
      const n = new T.Vector3(0, 1, -roof.slope).normalize()
      const ground = new T.Vector3(0, roof.base, 0)
      const midpoint = cam.position.clone().lerp(camera.position, .5)
      assert(Math.abs(midpoint.sub(ground).dot(n)) < 1e-6)
      assert(camera.projectionMatrix.elements.every(Number.isFinite))
    }
  }
}
const render = cinema(renderer, scene, cam, sky, { value: 0 })
function check(time, expected, low = false, underground = null) {
  passes.length = 0
  render(time, runner, low, underground)
  assert.deepEqual(passes, expected)
  assert.equal(target, null)
}
const hdr = [1280, 320, 160, 'display']
check(0, [384, ...hdr])
check(10, hdr)
check(60, [384, ...hdr])
check(110, ['display'], true)
check(160, ['display'], false, new T.Scene())
roof.slope = 0
check(220, hdr)
sky.rain = 1
check(280, [384, ...hdr])
renderer.domElement.width = 901
check(300, [901, 226, 113, 'display'])
console.log('Reflection plane, render budget, PBR maps, resizing and low graphics mode passed')
