import * as T from './vendor/three.module.min.js'
import { clamp, step } from './motion.js'
const V = T.Vector3,
  M = T.Matrix4
const xAxis = new V(1, 0, 0),
  yAxis = new V(0, 1, 0),
  zAxis = new V(0, 0, 1)
const mix = (a, b, t) => a + (b - a) * t
function keyed(t, list) {
  let i = 1
  while (i < list.length - 1 && list[i][0] < t) i++
  let [a, ...x] = list[i - 1],
    [b, ...y] = list[i]
  return x.map((v, k) => mix(v, y[k], step(a, b, t)))
}
function skeleton(data) {
  let chains = data.chains.map((c) => c.map((v) => new V(...v)))
  let transforms = [new M()],
    segments = []
  for (let c of chains)
    for (let i = 0; i < 3; i++) {
      segments.push(new T.Line3(c[i], c[i === 2 ? 4 : i + 1]))
      transforms.push(new M())
    }
  let idx = [],
    wt = [],
    p = new V(),
    v = new V()
  for (let i = 0; i < data.pos.length; i += 3) {
    p.fromArray(data.pos, i)
    let costs = segments.map((s, j) => [j + 1, p.distanceTo(s.closestPointToPoint(p, true, v))])
    let [j, l] = costs.reduce((a, b) => (a[1] < b[1] ? a : b))
    let c = Math.floor((j - 1) / 3),
      base = chains[c][0]
    let f = step(-12, 13, base.x - p.x)
    if (l > 13) f *= 1 - step(13, 20, l)
    let weights = costs.slice(c * 3, c * 3 + 3).map(([j, d]) => Math.exp(-(d - l) * 0.56))
    let sum = weights.reduce((a, b) => a + b)
    idx.push(c * 3 + 1)
    wt.push(1 - f, ...weights.map((w) => (f * w) / sum))
  }
  let last = -100
  function pose(mesh, open, curl) {
    if (Math.abs(last - open - curl * 0.28) < 0.001) return
    last = open + curl * 0.28
    for (let c = 0; c < 5; c++)
      for (let j = 0; j < 3; j++) {
        let id = 3 * c + j + 1,
          base = chains[c][j],
          tr = transforms[id]
        let rz =
          c === 0 ? [0.2, 0.18, 0.1][j] * open : c === 1 ? [-0.15, -0.19, -0.18][j] * open : -0.035 * open
        let ry = c === 0 ? -0.09 * open : c === 1 ? 0.11 * open : (0.16 + 0.08 * j) * curl
        tr.makeTranslation(...base.toArray())
          .multiply(new M().makeRotationZ(rz))
          .multiply(new M().makeRotationY(ry))
          .multiply(new M().makeTranslation(-base.x, -base.y, -base.z))
        if (j) tr.premultiply(transforms[id - 1])
      }
    let a = mesh.geometry.attributes.position
    for (let i = 0; i < idx.length; i++) {
      let b = i * 4
      p.fromArray(data.pos, i * 3)
      v.copy(p).multiplyScalar(wt[b])
      for (let j = 0; j < 3; j++)
        if (wt[b + j + 1] > 0.0001)
          v.addScaledVector(tmp.copy(p).applyMatrix4(transforms[idx[i] + j]), wt[b + j + 1])
      a.setXYZ(i, v.x, v.y, v.z)
    }
    a.needsUpdate = true
    mesh.geometry.computeVertexNormals()
  }
  let tmp = new V()
  return pose
}
export function createHand(data, h) {
  let geo = new T.BufferGeometry()
  geo.setIndex(data.tris)
  geo.setAttribute('position', new T.Float32BufferAttribute(data.pos, 3))
  geo.computeVertexNormals()
  // A single nearest surface keeps the opacity independent of finger overlap.
  // Studio shading and a narrow rim keep the knuckles and finger pads
  // legible as they cross both the dark tongue and the light background.
  let mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthFunc: T.EqualDepth,
    vertexShader: `
    varying vec3 N;
    void main(){
     N=normalMatrix*normal;
     gl_Position=projectionMatrix*(modelViewMatrix*vec4(position,1.0));
    }`,
    fragmentShader: `
    varying vec3 N;
    void main(){
     vec3 n=normalize(N);
     float key=max(0.,dot(n,normalize(vec3(-.52,.72,.66))));
     float rim=1.-smoothstep(.025,.35,n.z);
     float edge=1.-smoothstep(.0,.62,n.z);
     vec3 mid=mix(vec3(.38,.44,.50),vec3(.84,.88,.92),key);
     gl_FragColor=vec4(mix(mid,vec3(.90,.94,.97),rim),.42+.14*edge);
    }`,
  })
  let obj = new T.Mesh(geo, mat),
    depth = new T.Mesh(geo, new T.MeshBasicMaterial({ colorWrite: false }))
  let group = new T.Group()
  group.add(obj, depth)
  group.scale.x = h
  let skin = skeleton(data)
  function update(t, first, second, strands) {
    const active = h === -first,
      thread = h === -second
    let get = (s, i) => {
      let a = strands[s < 0 ? 0 : 1],
        j = Math.floor(i)
      return a[j].clone().lerp(a[j + 1], i - j)
    }
    let [i] = keyed(t, [
      [0, 20],
      [1.4, 20],
      [2.6, 36],
      [3.35, 43],
      [4.24, 53],
      [4.44, 53],
      [4.86, active ? 112 : 54],
      [5.15, active ? 165 : 54],
      [5.47, active ? 169 : 55],
      [5.87, active ? 166 : 55],
      [6.06, active ? 171 : 55],
      [6.33, active ? 156 : 55],
      [6.63, active ? 139 : 55],
      [6.84, active ? 127 : 56],
      [7.55, active ? 91 : 61],
      [8.43, 68],
      [9.05, 57],
      [9.93, 62],
      [10.54, 68],
      [11.5, 69],
      [12.2, 70],
      [13.08, thread ? 77 : 69],
      [13.45, thread ? 77 : 69],
      [14.15, thread ? 81 : 69],
      [14.95, thread ? 86 : 68],
      [15.7, thread ? 88 : 67],
      [16.35, thread ? 82 : 67],
      [17.32, 81],
      [18.55, 83],
    ])
    // Receive the upper strand a beat before the lower one is released.
    const lag = active ? -0.11 : 0.11,
      lag2 = thread ? -0.1 : 0.1
    let p = get(h, i).lerp(get(-h, i), step(3.46 + lag, 4.14 + lag, t))
    if (t > 11.5) p.lerp(get(h, i), step(12.32 + lag2, 12.94 + lag2, t))
    let poseTime =
      t -
      lag * step(3, 3.35, t) * (1 - step(4.3, 4.7, t)) -
      lag2 * step(11.7, 12.15, t) * (1 - step(13.15, 13.45, t))
    let [open, curl, turn, roll, pitch] = keyed(poseTime, [
      [0, 1, 0.87, -0.77, 0, 0.24],
      [1, 0.8, 0.6, -0.6, -0.1, 0.14],
      [1.36, 0.05, 0.33, -0.58, 0, 0.13],
      [2.6, 0.04, 0.2, -0.54, 0.04, 0.12],
      [3.32, 0.04, 0.21, -0.69, 0.13, 0.04],
      [3.77, 0.8, 0.49, -0.45, active ? -0.28 : 0.21, 0.15],
      [4.26, 0.04, 0.23, -0.48, 0.03, 0.1],
      [4.8, active ? 0.66 : 0.06, 0.3, -0.48, 0.07, 0.11],
      [5.15, 0.05, 0.31, -0.44, -0.1, 0.2],
      [5.48, 0.06, 0.27, active ? -0.32 : -0.54, active ? -0.36 : 0.1, 0.18],
      [5.88, active ? 0.68 : 0.04, 0.38, active ? -0.65 : -0.44, active ? -0.54 : 0.19, 0.23],
      [6.24, 0.065, 0.26, active ? -0.76 : -0.44, active ? -0.16 : 0.19, 0.14],
      [6.8, 0.03, 0.1, active ? -0.69 : -0.42, 0.04, 0.15],
      [7.57, 0.02, 0.12, -0.36, 0.02, 0.17],
      [8.43, 0.02, 0.19, -0.45, 0.19, 0.24],
      [9, 0.62, 0.46, -0.63, 0.04, 0.15],
      [9.9, 0.12, 0.65, -0.64, -0.18, 0.1],
      [10.47, 0.39, 0.72, -0.67, -0.26, 0.11],
      [11.5, 0.08, 0.15, -0.66, 0.04, 0.11],
      [12.22, 0.07, 0.1, -0.65, 0.07, 0.16],
      [12.62, 0.58, 0.48, -0.42, thread ? -0.25 : 0.19, 0.13],
      [13.11, 0.05, 0.28, -0.6, 0.02, 0.11],
      [13.54, 0.05, 0.24, -0.6, 0, 0.07],
      [14.18, thread ? 0.34 : 0.09, 0.35, thread ? -0.19 : -0.51, thread ? -0.4 : 0, 0.23],
      [14.96, thread ? 0.73 : 0.08, 0.45, thread ? -0.63 : -0.59, thread ? -0.7 : -0.07, 0.26],
      [15.71, thread ? 0.17 : 0.06, 0.3, thread ? -0.88 : -0.51, thread ? -0.24 : 0, 0.25],
      [16.32, 0.07, 0.19, thread ? -0.57 : -0.4, 0, 0.18],
      [17.32, 0.04, 0.13, -0.36, 0, 0.18],
      [17.69, 0.93, 0.54, -0.44, -0.15, 0.23],
      [19, 1, 0.76, -0.72, 0, 0.22],
    ])
    let approach = 1 - step(0.44, 1.36, t),
      retreat = step(17.38, 18.48, t)
    let reach = approach + retreat
    p.x += h * reach * 126
    p.y -= reach * 118
    p.z += reach * 76
    let exchange =
      Math.sin(Math.PI * step(3.34, 4.26, poseTime)) + Math.sin(Math.PI * step(12.21, 13.08, poseTime))
    p.x += h * exchange * 11
    p.z += exchange * 6
    if (active) p.z += 8 * Math.sin(Math.PI * step(5.55, 6.22, t))
    if (thread) p.z += 8 * Math.sin(Math.PI * step(14.1, 15.76, t))
    // Close the pad surfaces against the cord, opening only during a release.
    open = Math.max(-0.05, open - 0.085)
    group.position.copy(p)
    group.rotation.set(roll, -pitch * h, turn * h, 'ZYX')
    group.visible = t > 0.45 && t < 18.48
    if (group.visible) skin(obj, open, curl)
  }
  return { group, update }
}
