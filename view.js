import * as T from './vendor/three.module.min.js'
import { step, homeLace } from './motion.js'
import { colors, sneaker } from './shoe.js'
import { createHand } from './rig.js'
const V = T.Vector3,
  TAU = 2 * Math.PI
function rope(color) {
  let g = new T.Group(),
    geo = new T.BufferGeometry(),
    n = 176,
    k = 12
  let pos = new T.BufferAttribute(new Float32Array((n + 1) * (k + 1) * 3), 3),
    norm = pos.clone(),
    tri = [],
    uv = []
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= k; j++) {
      let x = i * (k + 1) + j
      uv.push(j / k, i / 8)
      if (i * j) tri.push(x - k - 2, x - k - 1, x, x - k - 2, x, x - 1)
    }
  geo.setIndex(tri)
  geo.setAttribute('position', pos)
  geo.setAttribute('normal', norm)
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  let tile = document.createElement('canvas')
  tile.width = tile.height = 128
  let ctx = tile.getContext('2d')
  ctx.fillStyle = '#eee'
  ctx.fillRect(0, 0, 128, 128)
  for (let j = -16; j < 32; j++) {
    ctx.strokeStyle = '#bbb'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.moveTo(0, j * 8)
    ctx.lineTo(128, j * 8 + 128)
    ctx.stroke()
    ctx.strokeStyle = '#fafafa'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(0, j * 8)
    ctx.lineTo(128, j * 8 - 128)
    ctx.stroke()
  }
  let map = new T.CanvasTexture(tile)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 4
  let mesh = new T.Mesh(geo, new T.MeshStandardMaterial({ color, map, roughness: 0.88 }))
  mesh.frustumCulled = false
  mesh.castShadow = mesh.receiveShadow = true
  g.add(mesh)
  let aglet = new T.Mesh(
    new T.CylinderGeometry(2.64, 2.47, 14, 12),
    new T.MeshStandardMaterial({ color: '#e9dfbd', metalness: 0.38, roughness: 0.32 }),
  )
  g.add(aglet)
  let q = new V(),
    u = new V(),
    v = new V(),
    r = new V(),
    tip = new V(),
    start = new V()
  function update(a) {
    start.copy(a[n - 6])
    tip.subVectors(a[n], start).normalize()
    for (let i = n - 5; i <= n; i++) a[i].copy(start).addScaledVector(tip, (i - n + 6) * 2)
    u.set(0, 1, 0)
    for (let i = 0; i <= n; i++) {
      q.subVectors(a[Math.min(n, i + 1)], a[Math.max(0, i - 1)]).normalize()
      u.addScaledVector(q, -u.dot(q)).normalize()
      v.crossVectors(q, u)
      for (let j = 0; j <= k; j++) {
        let ang = (TAU * j) / k,
          l = i * (k + 1) + j
        r.copy(u).multiplyScalar(Math.cos(ang)).addScaledVector(v, Math.sin(ang))
        norm.setXYZ(l, r.x, r.y, r.z)
        r.multiplyScalar(i > n - 6 ? 1.85 : 2.55).add(a[i])
        pos.setXYZ(l, r.x, r.y, r.z)
      }
    }
    pos.needsUpdate = norm.needsUpdate = true
    aglet.position.copy(a[n]).lerp(a[n - 6], 0.5)
    aglet.quaternion.setFromUnitVectors(new V(0, 1, 0), q.subVectors(a[n], a[n - 6]).normalize())
  }
  return { g, update }
}
export async function makeView(canvas) {
  let renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true })
  renderer.setClearColor(0xffffff, 0)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.autoClear = false
  let scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 1800)
  let shoes = [sneaker(-1), sneaker(1)],
    laces = colors.map(rope),
    hands = new T.Scene()
  scene.add(...shoes, ...laces.map((r) => r.g))
  let light = new T.DirectionalLight('#fff4e6', 2.22)
  light.position.set(-175, 285, 420)
  light.castShadow = true
  Object.assign(light.shadow.camera, {
    left: -225,
    right: 225,
    top: 240,
    bottom: -220,
    near: 150,
    far: 900,
  })
  light.shadow.mapSize.set(1536, 1536)
  light.shadow.bias = -0.00023
  light.shadow.normalBias = 0.37
  light.shadow.radius = 3
  scene.add(light, new T.HemisphereLight('#fbfdff', '#bac0c7', 1.94))
  let fill = new T.DirectionalLight('#c0e7ff', 0.69)
  fill.position.set(110, -110, 100)
  scene.add(fill)
  let floor = new T.Mesh(new T.PlaneGeometry(1300, 1300), new T.ShadowMaterial({ opacity: 0.072 }))
  floor.position.z = -59
  floor.receiveShadow = true
  scene.add(floor)
  let shade = document.createElement('canvas')
  shade.width = shade.height = 256
  let ctx = shade.getContext('2d'),
    gradient = ctx.createRadialGradient(128, 128, 15, 128, 128, 128)
  gradient.addColorStop(0, '#10172066')
  gradient.addColorStop(0.54, '#1e253150')
  gradient.addColorStop(1, '#18253800')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 256, 256)
  let contact = new T.Mesh(
    new T.PlaneGeometry(175, 395),
    new T.MeshBasicMaterial({ map: new T.CanvasTexture(shade), transparent: true, depthWrite: false }),
  )
  contact.position.set(1, 38, -58.7)
  scene.add(contact)
  let fixed = []
  for (let shoe of shoes)
    shoe.traverse((o) => {
      if (o.userData.cord) fixed.push(o)
    })
  const neutral = new T.Color('#536579')
  let prepared = Promise.all([
    fetch('./hand.json').then((r) => r.json()),
    fetch('./cord.bin').then((r) => r.arrayBuffer()),
  ])
  hands.add(new T.HemisphereLight('#f6f7fe', '#acb5ce', 1.5), fill.clone())
  let l = light.clone()
  l.castShadow = false
  hands.add(l)
  let rig = [],
    data
  const ready = prepared.then(([model, buffer]) => {
    rig = [-1, 1].map((s) => createHand(model, s))
    hands.add(...rig.map((r) => r.group))
    data = new Int16Array(buffer)
  })
  let strands = [-1, 1].map((s) => homeLace(s))
  function frame(t, first, second) {
    let time = Math.min(570, t * 30),
      f = Math.floor(time),
      delta = time - f
    const id = (k) => k + (first === second && k > 345 ? 225 : 0)
    let m = -first
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 177; j++) {
        let off = ((m === 1 ? i : 1 - i) * 177 + j) * 3
        let a = id(f) * 1062 + off,
          b = id(Math.min(570, f + 1)) * 1062 + off
        let read = (k) => (data[a + k] * (1 - delta) + data[b + k] * delta) * 0.01
        strands[i][j].set(m * read(0), read(1), read(2))
      }
  }
  function draw({
    foot = -1,
    t = 0,
    first = -1,
    second = 1,
    home = false,
    others = false,
    width,
    height,
    az = 0,
    tilt = 0,
    hide = false,
  }) {
    let dpr = home ? 1 : Math.min(2, window.devicePixelRatio || 1, Math.sqrt(2100000 / (width * height)))
    let w = Math.round(width * dpr),
      h = Math.round(height * dpr)
    if (canvas.width !== w || canvas.height !== h) renderer.setSize(w, h, false)
    let ratio = w / h,
      zoom = home ? 0 : step(0, 1.35, t),
      end = step(17.35, 18.95, t)
    let detail =
      step(5.1, 6.05, t) -
      step(6.85, 8.43, t) +
      step(9, 11.5, t) +
      0.48 * (step(11.5, 13.08, t) - step(16.3, 17.32, t))
    let reach = step(3.98, 4.98, t) - step(5.16, 6.05, t)
    let close = Math.max((209 - 24 * detail) * ratio, 265 - 53 * detail) + end * 14 + reach * 39
    let far = Math.max(356 * ratio, 246)
    let span = far + (close - far) * zoom
    if (az || tilt) span = 300
    let pitch =
      0.3 +
      zoom *
        (0.08 + 0.19 * (Math.sin(Math.PI * step(4.5, 7.6, t)) + Math.sin(Math.PI * step(13.3, 16.65, t)))) +
      tilt
    const facing = others ? -1 : 1
    const target = new V(0, facing * 33 * (1 - zoom) + zoom * 26 * (1 - end), -16 + zoom * 31)
    camera.up.set(0, 1, 0)
    camera.position
      .set(0, -Math.sin(pitch) * 700, Math.cos(pitch) * 700)
      .applyAxisAngle(new V(0, 1, 0), az)
      .add(target)
    camera.lookAt(target)
    camera.rotateZ(foot * 0.095 * (1 - zoom))
    Object.assign(camera, {
      left: -span / 2,
      right: span / 2,
      top: span / ratio / 2,
      bottom: -span / ratio / 2,
    })
    camera.updateProjectionMatrix()
    shoes[0].visible = foot === -1
    shoes[1].visible = foot === 1
    for (let o of fixed) o.material.color.set(o.userData.cord).lerp(neutral, zoom)
    let flex = Math.sin(Math.PI * step(17.65, 18.73, t)) * 0.018
    // Rotate about the line between the top eyelets. Working hands and
    // crossing directions stay in the person tying the shoe’s frame.
    contact.position.y = 38 * facing
    for (let shoe of shoes) shoe.rotation.set(flex, 0, others ? Math.PI : 0)
    if (!home) {
      frame(t, first, second)
      rig.forEach((r) => r.update(t, first, second, strands))
    }
    laces.forEach((r, i) => {
      r.g.rotation.z = home && others ? Math.PI : 0
      r.update(home ? homeLace(i ? 1 : -1) : strands[others ? 1 - i : i])
    })
    renderer.setClearColor(0xffffff, 0)
    renderer.clear()
    renderer.render(scene, camera)
    if (!home && !hide && t > 0.4 && t < 18.49) {
      renderer.clearDepth()
      renderer.render(hands, camera)
    }
  }
  function card(c, foot, others) {
    draw({ foot, others, home: true, width: 670, height: 768 })
    c.width = canvas.width
    c.height = canvas.height
    c.getContext('2d').drawImage(canvas, 0, 0)
  }
  return { draw, card, ready, renderer }
}
