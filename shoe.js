import * as T from './vendor/three.module.min.js'
import { step } from './motion.js'
const V = T.Vector3
export const colors = ['#00caed', '#ff742e']
const mats = new Map()
function weave() {
  let c = document.createElement('canvas')
  c.width = c.height = 128
  let g = c.getContext('2d')
  g.fillStyle = '#ddd'
  g.fillRect(0, 0, 128, 128)
  for (let i = 0; i < 16; i++)
    for (let j = 0; j < 16; j++) {
      let x = i * 8 + (j % 2) * 4,
        y = j * 8
      g.beginPath()
      g.ellipse(x, y, 2.6, 3.6, 0.56, 0, Math.PI * 2)
      g.fillStyle = '#999'
      g.fill()
      g.beginPath()
      g.ellipse(x + 1, y + 2, 1.3, 3, 0.56, 0, Math.PI * 2)
      g.fillStyle = '#fff'
      g.fill()
    }
  let m = new T.CanvasTexture(c)
  m.wrapS = m.wrapT = T.RepeatWrapping
  m.anisotropy = 4
  return m
}
let grain
function mat(color, fabric = false) {
  if (color.isMaterial) return color
  let key = color + fabric
  if (!mats.has(key)) {
    let m = new T.MeshStandardMaterial({ color, roughness: 0.8, side: T.DoubleSide })
    if (fabric) {
      grain ??= weave()
      m.map = m.bumpMap = grain
      m.bumpScale = 0.29
    }
    mats.set(key, m)
  }
  return mats.get(key)
}
function add(g, geo, m) {
  let obj = new T.Mesh(geo, mat(m))
  g.add(obj)
  obj.castShadow = obj.receiveShadow = true
  return obj
}
function rod(g, points, r, col, smooth = true) {
  const curve = new T.CatmullRomCurve3(points)
  return add(
    g,
    new T.TubeGeometry(curve, smooth ? Math.max(15, points.length * 2) : points.length - 1, r, 7),
    col,
  )
}
function patch(g, f, nu, nv, col) {
  const pos = [],
    uv = [],
    id = []
  for (let i = 0; i <= nv; i++)
    for (let j = 0; j <= nu; j++) {
      let a = i * (nu + 1) + j,
        p = f(j / nu, i / nv)
      pos.push(...p.toArray())
      uv.push(p.x / 25, (p.y + p.z * 0.32) / 25)
      if (i * j) id.push(a - nu - 2, a - nu - 1, a, a - nu - 2, a, a - 1)
    }
  let b = new T.BufferGeometry()
  b.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  b.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  b.setIndex(id)
  b.computeVertexNormals()
  return add(g, b, col)
}
function seam(g, points, c = '#98a6ae', r = 0.34) {
  let curve = new T.CatmullRomCurve3(points),
    n = Math.ceil(curve.getLength() / 3.6),
    path = curve.getSpacedPoints(2 * n)
  let v = []
  for (let i = 0; i < 2 * n; i += 2) v.push(path[i], path[i + 1])
  const o = new T.LineSegments(
    new T.BufferGeometry().setFromPoints(v),
    new T.LineBasicMaterial({ color: c }),
  )
  g.add(o)
}
const range = (a, b, n, f) => Array.from({ length: n + 1 }, (_, i) => f(a + ((b - a) * i) / n))
const last = [
  [-104, 1, 0, -7],
  [-102, 15, 0, -6],
  [-94, 27, 0, -4],
  [-81, 35, 0, -3],
  [-61, 38, -1, -3],
  [-38, 39, -1, -1],
  [0, 42, 1, -1],
  [32, 45, 3, -5],
  [66, 51, 3, -12],
  [91, 54, 2, -18],
  [117, 52, -1, -23],
  [145, 45, -6, -26],
  [159, 37, -9, -30],
  [171, 24, -12, -35],
  [177, 12, -13, -39],
  [179, 1, -13, -44],
]
function profile(y) {
  let i = 1
  while (i < last.length - 1 && y > last[i][0]) i++
  let a = last[i - 1],
    b = last[i],
    f = (y - a[0]) / (b[0] - a[0])
  return a.map((x, j) => x + (b[j] - x) * f)
}
export function sneaker(foot) {
  const g = new T.Group()
  const upper = '#334356',
    panel = '#48586a',
    dark = '#172332',
    light = '#8797a2',
    cream = '#e7e1d0'
  const surf = (u, y, h = 0) => {
    let [, w, c, z] = profile(y)
    return new V(c * foot + w * u, y, z - (z + 48) * Math.pow(Math.abs(u), 4.4) + h)
  }
  let edge = (s, y, scale, z) => {
    let [, w, c] = profile(y)
    return new V(c * foot + s * (w + scale), y, z)
  }
  // Stacked rubber outsole and recessed midsole stripe
  for (let s of [-1, 1]) {
    let sole = (a, b, z1, z2, c) =>
      patch(g, (u, v) => edge(s, -104 + 283 * v, a + (b - a) * u, z1 + (z2 - z1) * u), 3, 146, c)
    sole(4.1, 5.2, -58, -53, dark)
    sole(5.2, 4.7, -53, -48, cream)
    sole(4.7, 4.2, -48, -46, '#b0afa7')
    sole(4.2, 3.7, -46, -42, cream)
    patch(g, (u, v) => edge(s, -104 + 283 * v, 3.7 - u * 5, -42 + u * 2), 3, 146, cream)
    for (let y = -94; y < 172; y += 6)
      rod(g, [edge(s, y, 4.7, -56), edge(s, y + 1, 5, -53)], 0.53, '#263442', false)
  }
  for (let y of [-104, 179]) {
    let [, w, c] = profile(y)
    let o = add(g, new T.BoxGeometry(11, 2, 11), cream)
    o.position.set(c * foot, y, -49)
  }
  patch(g, (u, v) => surf(u * 2 - 1, -104 + v * 283), 58, 145, mat(upper, true))
  // Curved mudguard, toe cap, double rows of topstitching
  function guard(u) {
    return 153 - 46 * Math.pow(Math.abs(u), 2) - 4 * u * foot
  }
  const cap = (u, v) => surf(u, guard(u) + (179 - guard(u)) * v, 1.1)
  patch(g, (u, v) => cap(2 * u - 1, v), 80, 30, panel)
  rod(
    g,
    range(-1, 1, 72, (x) => cap(x, 0)),
    0.74,
    dark,
  )
  for (let h of [0.105, 0.19])
    seam(
      g,
      range(-0.95, 0.95, 72, (x) => cap(x, h).add(new V(0, 0, 0.32))),
    )
  for (let i = -3; i <= 3; i++)
    for (let j = 0; j < 3; j++) {
      let p = surf(0.157 * i, 115 + 9 * j - 1.15 * i * i, 0.35)
      let m = add(g, new T.CircleGeometry(1.42, 10), dark)
      m.position.copy(p)
    }
  // Padded collar with a deep footbed, lining and heel pull
  function rim(t, u, h = 0) {
    let z = Math.cos(t),
      y = -56 + (37 + 9 * u) * z
    return new V(-foot + (24 + 10 * u) * Math.sin(t) * (1 - z * 0.14), y, 4 + 5 * z + h)
  }
  patch(g, (u, v) => rim(u * Math.PI * 2, v, -7 + 12 * Math.sin(Math.PI * v)), 92, 16, mat(panel, true))
  patch(g, (u, v) => rim(u * Math.PI * 2, -0.09 + v * 0.18, -6 - v * 12), 80, 8, dark)
  patch(
    g,
    (u, v) => {
      let p = rim(u * Math.PI * 2, 0)
      p.x *= v
      p.y = -56 + (p.y + 56) * v
      p.z = 1
      return p
    },
    80,
    4,
    '#101c2a',
  )
  rod(
    g,
    range(0, Math.PI * 2, 94, (t) => rim(t, 0.17, 0)),
    1.3,
    upper,
  )
  rod(
    g,
    range(0, Math.PI * 2, 94, (t) => rim(t, 0.82, 0.2)),
    0.9,
    dark,
  )
  for (let i = 0; i < 3; i++)
    rod(
      g,
      [new V(-8, -60 + i * 5, 1.3), new V(-1, -55 + i * 5, 1.3), new V(6, -60 + i * 5, 1.3)],
      1.3,
      '#516176',
    )
  patch(g, (u, v) => new V(u * 16 - 8, -89 - v * 18, 6 + Math.sin(Math.PI * v) * 4), 5, 15, dark)
  for (let i of [-1, 1])
    rod(g, [new V(i * 5, -91, 9), new V(i * 5, -101, 10), new V(i * 5, -106, 7)], 0.76, '#ed743d')
  // Tongue and woven label
  let tongue = (u, y, h = 0) => {
    let p = surf(u * 0.65, y)
    p.z = profile(y)[3] + 1.2 + 10 * (1 - step(-37, 0, y)) - 2 * u * u + h
    return p
  }
  patch(g, (u, v) => tongue(u * 2 - 1, -37 + 4 * (u * 2 - 1) ** 2 + v * 142), 36, 76, mat('#202d3e', true))
  rod(
    g,
    range(-1, 1, 36, (u) => tongue(u, -37 + 4 * u * u)),
    1.5,
    dark,
  )
  patch(g, (u, v) => tongue((u - 0.5) * 1.08, -32 + v * 20, 1), 10, 10, '#e5e3d9')
  for (let i of [-1, 1])
    rod(
      g,
      [
        tongue(-0.28, -22 + i * 3, 2),
        tongue(-0.11, -19 + i * 3, 2),
        tongue(0.09, -25 + i * 3, 2),
        tongue(0.28, -22 + i * 3, 2),
      ],
      1.2,
      i === 1 ? '#19768f' : '#eb6122',
    )
  // Articulated side overlays
  for (let s of [-1, 1]) {
    patch(g, (u, v) => surf(s * (0.61 + 0.39 * u), -69 + v * 174 + 12 * u, 1.4), 16, 64, mat(panel, true))
    for (let y of [7, 27, 47]) {
      patch(g, (u, v) => surf(s * (0.68 + 0.29 * v), y + u * 11 - v * 28, 2.8), 6, 12, '#80909c')
      seam(
        g,
        range(0, 1, 16, (v) => surf(s * (0.7 + 0.25 * v), y + 2 - v * 28, 3.3)),
      )
    }
    let stay = (u, v) => {
      let y = -17 + v * 121 + 6 * u
      return surf(s * (0.385 + u * 0.39 + 0.067 * Math.sin(v * 3.5)), y, 3.1 + 2 * Math.sin(u * Math.PI))
    }
    patch(g, stay, 16, 70, panel)
    rod(
      g,
      range(0, 1, 58, (v) => stay(0, v)),
      1.25,
      dark,
    )
    for (let h of [0.09, 0.87])
      seam(
        g,
        range(0, 1, 60, (v) => stay(h, v).add(new V(0, 0, 0.4))),
      )
  }
  function fixedCord(points, color) {
    let o = rod(g, points, 2.55, color)
    o.material = o.material.clone()
    o.userData.cord = color
  }
  const eye = (s, i) => new V(s * (26 + i * 0.6), 18 * i, profile(i * 18)[3] + 3)
  for (let s of [-1, 1])
    for (let i = 0; i < 6; i++) {
      let p = eye(s, i)
      let ring = add(g, new T.TorusGeometry(4.1, 1.24, 8, 28), light)
      ring.position.copy(p)
      let hole = add(g, new T.CircleGeometry(3.6, 24), dark)
      hole.position.copy(p)
      hole.position.z += 0.3
      if (i === 5) continue
      let q = eye(-s, i + 1)
      let pts = range(0, 1, 20, (u) => {
        let v = p.clone().lerp(q, u)
        v.z += 2 + Math.sin(Math.PI * u) * (s === 1 ? 7 : 2.4)
        return v
      })
      fixedCord(pts, colors[(s > 0 ? 1 : 0) ^ (i % 2)])
    }
  // One split-color bridge at the toe.
  for (let s of [-1, 1])
    fixedCord([eye(s, 5), new V(s * 23, 97, -10), new V(0, 99, -11)], colors[s > 0 ? 0 : 1])
  return g
}
