// Coordinates in millimetres, +y toward toes, +z away from the tongue.
import { Vector3 as V, CatmullRomCurve3 as Curve } from './vendor/three.module.min.js'
export const clamp = (x) => Math.max(0, Math.min(1, x)),
  step = (a, b, t) => {
    let f = clamp((t - a) / (b - a))
    return f * f * (3 - 2 * f)
  }
export const EARS = 11.5,
  START = 2.6,
  END = 19
const vec = (p) => new V(...p),
  mix = (a, b, t) => a.clone().lerp(b, t)
const path = (a, n = 100) => new Curve(a.map(vec), false, 'centripetal').getPoints(n)
function lengths(a) {
  let l = [0]
  for (let i = 1; i < a.length; i++) l.push(l[i - 1] + a[i].distanceTo(a[i - 1]))
  return l
}
function sample(a, l, d) {
  if (d >= l.at(-1))
    return a
      .at(-1)
      .clone()
      .addScaledVector(a.at(-1).clone().sub(a.at(-2)).normalize(), d - l.at(-1))
  let i = 1
  while (l[i] < d) i++
  return mix(a[i - 1], a[i], (d - l[i - 1]) / (l[i] - l[i - 1] || 1))
}
const N = 176,
  L = 352
function sized(a, len = L, n = N) {
  let l = lengths(a)
  return Array.from({ length: n + 1 }, (_, i) => sample(a, l, (len * i) / n))
}
function res(a, n) {
  return sized(a, lengths(a).at(-1), n)
}
const blend = (a, b, f) => a.map((p, i) => mix(p, b[i], f))
function interp(keys, t) {
  let k = 1
  while (k < keys.length - 1 && keys[k][0] < t) k++
  let [a, p] = keys[k - 1],
    [b, q] = keys[k]
  let mid = blend(p, q, step(a, b, t))
  // Phase out length correction on long free tails outside the view.
  let len = lengths(mid).at(-1)
  if (t >= 4.65 && t <= 6.85 && mid[0].x < 0) return res(mid, N)
  return sized(mid, Math.min(L, len + 24))
}
function twist(s, r, w, h) {
  let pts = []
  for (let i = 0; i <= 24; i++) {
    let u = i / 24,
      theta = u * Math.PI * 2
    pts.push(new V(s * w * (1 - 2 * u), s * r * Math.cos(theta), h + r * Math.sin(theta)))
  }
  return pts
}
function core(s) {
  let coil = twist(s, 3.45, 10, 8)
  return path([[26 * s, 0, 3.35], [19 * s, s * 2, 5.5], ...coil.map((v) => v.toArray())], 80)
}
function join(a, b) {
  return [...a, ...b.slice(1)]
}
function laid(s, compact = false) {
  let p = [
    [26, 0, 3.35],
    [35, 3, 3],
    [47, 5, -5],
    [60, 5, -23],
    [69, 2, -44],
    [82, 2, -55],
    [107, 14, -56],
    [139, 36, -56],
    [151, 79, -56],
    [140, 119, -56],
    [108, 157, -56],
    [100, 190, -56],
    [109, 247, -56],
  ]
  if (compact)
    p = [
      [26, 0, 2.9],
      [35, -1, 3],
      [47, -2, -9],
      [55, -1, -30],
      [63, 5, -47],
      [73, 14, -56],
      [88, 37, -56],
      [87, 59, -56],
      [72, 82, -56],
      [68, 103, -56],
      [77, 123, -56],
    ]
  return compact
    ? res(path(p.map(([x, y, z]) => [s * x, y + (s === -1 ? -9 : 2) * step(45, 85, x), z])), N)
    : sized(path(p.map(([x, y, z]) => [s * x, y, z])))
}
export const homeLace = (s) => laid(s, true)
function initial(s, t) {
  const A = s < 0,
    d = -s
  let k = [],
    put = (time, arr) => k.push([time, sized(path([[26 * s, 0, 3.35], ...arr]))])
  k.push([1.25, laid(s)])
  put(START, [
    [39 * s, 10, 22],
    [61 * s, 34, 42],
    [81 * s, 44, 36],
    [103 * s, 43, 11],
    [113 * s, 42, -24],
    [124 * s, 51, -54],
    [150 * s, 82, -56],
    [165 * s, 119, -56],
    [156 * s, 166, -56],
    [136 * s, 215, -56],
  ])
  // Lift the top end clear, exchange pinches at the X.
  put(3.35, [
    [34 * s, 15, A ? 35 : 19],
    [29 * s, 38, A ? 64 : 32],
    [15 * s, 63, A ? 72 : 33],
    [5 * s, 89, A ? 62 : 25],
    [9 * s, 116, A ? 43 : 10],
    [19 * s, 144, A ? 18 : 2],
    [32 * s, 181, -18],
    [45 * s, 221, -53],
    [74 * s, 258, -56],
    [90 * s, 299, -56],
  ])
  put(3.8, [
    [24 * s, 16, A ? 31 : 22],
    [12 * s, 39, A ? 58 : 34],
    [-4 * s, 60, A ? 70 : 37],
    [-24 * s, 78, A ? 68 : 29],
    [-51 * s, 109, A ? 46 : 11],
    [-69 * s, 144, A ? 3 : -22],
    [-91 * s, 186, -49],
    [-113 * s, 230, -56],
    [-150 * s, 265, -56],
  ])
  let cross = A
    ? [
        [-20, 22, 28],
        [-3, 46, 53],
        [19, 62, 61],
        [47, 72, 54],
        [76, 81, 24],
        [104, 80, -17],
        [137, 98, -46],
        [180, 104, -56],
        [197, 78, -56],
        [171, 16, -56],
      ]
    : [
        [20, 20, 19],
        [0, 46, 36],
        [-27, 63, 40],
        [-49, 70, 31],
        [-76, 79, -3],
        [-96, 93, -41],
        [-124, 110, -55],
        [-170, 100, -56],
        [-190, 64, -56],
        [-145, -2, -56],
      ]
  put(4.24, cross)
  put(4.65, cross)
  if (A) {
    // Route the actual aglet below the right-hand standing part and up
    // inside the gap. Store the spare length in a broad U on the right.
    function feed(time, arr) {
      let lo = 0.5,
        hi = 2,
        curve
      for (let j = 0; j < 12; j++) {
        let factor = (lo + hi) / 2
        curve = path([
          [-26, 0, 3.35],
          [-23, 21, 29],
          [-6, 41, 53],
          [21, 55, 55],
          ...arr.map(([x, y, z]) => [x < 40 ? x : 36 + (x - 36) * factor, y, z]),
        ])
        if (lengths(curve).at(-1) > L) hi = factor
        else lo = factor
      }
      k.push([time, res(curve, N)])
    }
    feed(5.08, [
      [70, 71, 34],
      [109, 72, 10],
      [139, 52, -10],
      [142, 24, -23],
      [123, 4, -28],
      [94, -2, -16],
      [77, 5, 0],
    ])
    feed(5.47, [
      [58, 62, 33],
      [90, 57, 12],
      [113, 43, -12],
      [116, 20, -21],
      [109, 6, -17],
      [89, 4, -6],
      [62, 10, 5],
      [41, 24, 13],
      [25, 30, 15],
    ])
    feed(5.78, [
      [51, 56, 34],
      [84, 52, 14],
      [103, 33, -6],
      [105, 12, -10],
      [83, 7, -3],
      [56, 17, 5],
      [35, 27, 12],
      [20, 29, 14],
      [7, 25, 15],
    ])
    feed(6.03, [
      [51, 55, 34],
      [82, 48, 14],
      [97, 32, -6],
      [95, 14, -9],
      [79, 9, -4],
      [54, 17, 6],
      [32, 25, 13],
      [16, 26, 15],
      [5, 20, 19],
      [3, 12, 34],
      [7, 7, 48],
    ])
    feed(6.33, [
      [51, 53, 34],
      [77, 38, 11],
      [78, 19, -3],
      [62, 13, 0],
      [36, 21, 10],
      [17, 23, 14],
      [5, 17, 22],
      [6, 9, 42],
      [23, 0, 61],
      [45, -8, 62],
      [60, -17, 50],
    ])
    feed(6.6, [
      [45, 49, 32],
      [60, 31, 12],
      [55, 17, 5],
      [38, 16, 10],
      [15, 19, 14],
      [5, 14, 24],
      [7, 7, 43],
      [23, -1, 58],
      [52, -10, 63],
      [81, -12, 52],
      [99, -16, 29],
    ])
    put(6.85, [
      [-23, 19, 28],
      [-7, 36, 48],
      [20, 46, 48],
      [36, 39, 30],
      [31, 23, 14],
      [12, 14, 14],
      [4, 11, 33],
      [16, -1, 55],
      [56, -13, 60],
      [96, -14, 36],
      [119, -22, 4],
      [154, -33, -55],
      [184, -75, -56],
    ])
    put(7.55, [
      [-21, 14, 20],
      [-6, 24, 34],
      [15, 30, 31],
      [24, 21, 15],
      [14, 10, 11],
      [9, 4, 21],
      [37, -6, 39],
      [77, -8, 36],
      [102, -9, 9],
      [121, -7, -35],
      [147, 12, -56],
      [186, 25, -56],
    ])
  } else {
    put(5.45, [
      [21, 21, 22],
      [11, 37, 36],
      [-9, 49, 39],
      [-36, 61, 43],
      [-68, 72, 32],
      [-80, 85, 7],
      [-100, 97, -26],
      [-129, 117, -55],
      [-162, 100, -56],
    ])
    put(6.85, [
      [20, 23, 23],
      [12, 34, 34],
      [-12, 47, 35],
      [-42, 54, 41],
      [-73, 58, 28],
      [-96, 68, -9],
      [-116, 77, -47],
      [-142, 88, -56],
      [-189, 83, -56],
    ])
    put(7.55, [
      [17, 18, 18],
      [6, 23, 21],
      [-19, 31, 26],
      [-50, 38, 34],
      [-81, 41, 27],
      [-105, 44, -10],
      [-123, 50, -51],
      [-153, 57, -56],
      [-201, 52, -56],
    ])
  }
  const root = core(s),
    tip = root.at(-1).toArray()
  const after = (arr) => sized(join(root, path([tip, ...arr.map(([x, y, z]) => [x * d, y, z])])))
  k.push([
    8.43,
    after([
      [34, d * -7, 15],
      [80, d * -11, 24],
      [109, d * -13, 16],
      [128, 2, -17],
      [141, 17, -53],
      [175, 22, -56],
    ]),
  ])
  k.push([
    9.05,
    after([
      [30, 6, 16],
      [67, 18, 31],
      [99, 15, 19],
      [112, 7, -13],
      [129, 1, -51],
      [158, -22, -56],
      [198, -52, -56],
    ]),
  ])
  k.push([
    9.93,
    after([
      [25, 16, 19],
      [52, 42, 42],
      [68, 46, 36],
      [75, 29, 24],
      [69, 7, 12],
      [75, -16, -9],
      [108, -49, -43],
      [140, -65, -55],
    ]),
  ])
  return interp(k, t)
}
// Parallel transport the width of a folded lace along the path of its middle.
// A rounded bight joins the outgoing part and the return part at the nose.
function doubleBack(axis, seed, spread, tail, root, roll = 0) {
  let a = res(axis, 48),
    n = a.length - 1,
    up = vec(seed),
    b = [],
    c = [],
    q
  for (let i = 0; i <= n; i++) {
    q = a[Math.min(i + 1, n)]
      .clone()
      .sub(a[Math.max(i - 1, 0)])
      .normalize()
    up.addScaledVector(q, -q.dot(up)).normalize()
    if (roll) up.applyAxisAngle(q, roll / n)
    if (seed.fixed) {
      // The two strands of the finished bow straddle the central twist.
      up = seed.fixed(a[i], i / n)
    }
    let w = spread(i / n)
    b.push(a[i].clone().addScaledVector(up, w))
    c.push(a[i].clone().addScaledVector(up, -w))
  }
  let v = a[n],
    w = spread(1)
  for (let i = 1; i < 10; i++) {
    let f = (i * Math.PI) / 10
    b.push(
      v
        .clone()
        .addScaledVector(up, w * Math.cos(f))
        .addScaledVector(q, w * Math.sin(f)),
    )
  }
  let link = path([root.at(-1).toArray(), mix(b[0], root.at(-1), 0.5).toArray(), b[0].toArray()], 6)
  let out = join(root, link).concat(
    b.slice(1),
    c.reverse(),
    path([c.at(-1).toArray(), ...tail], 50).slice(1),
  )
  return sized(out)
}
function loop(s, over, t, good) {
  // s is the current side, over is the current side that passes over.
  const m = -over,
    u = s * m,
    A = u < 0,
    o = -u,
    root = core(-s),
    k = []
  const put = (time, p, w, tail, seed = [0, -1, 0], roll = 0) => {
    const flip = ([x, y, z]) => [x * m, y, z]
    const a = Array.isArray(p) ? path(p.map(flip)) : p.axis.map((pt) => vec(flip(pt.toArray())))
    let fn = (x) => w[0] + (w[1] - w[0]) * step(0.08, 0.77, x) + (w[2] - w[1]) * step(0.77, 1, x)
    const dir = flip(seed)
    if (p.axis) {
      dir.fixed = (v, f) => {
        let turn = step(0.37, 0.68, f)
        let normal = vec([0, Math.sign(u), 0]).applyAxisAngle(new V(0, 0, 1), roll * m)
        return mix(new V(0, 0, -1), normal, turn).normalize()
      }
    }
    k.push([time, doubleBack(a, dir, fn, tail.map(flip), root, p.axis ? 0 : roll * m)])
  }
  const down = [
    [31 * u, -10, 20],
    [49 * u, -25, 11],
    [73 * u, -36, -13],
    [101 * u, -52, -52],
    [137 * u, -65, -56],
  ]
  put(
    10.54,
    [
      [31 * u, 16, 28],
      [47 * u, 39, 44],
      [54 * u, 52, 47],
    ],
    [10, 12, 10],
    [
      [39 * u, -7, 19],
      [58 * u, -21, 8],
      [78 * u, -39, -17],
      [124 * u, -66, -55],
    ],
    [u * -1, 0, 0],
  )
  put(
    EARS,
    [
      [13 * u, 8, 21],
      [27 * u, 32, 40],
      [46 * u, 56, 49],
    ],
    [4.5, 12, 9],
    down,
    [-u, 0.26, 0],
  )
  put(
    12.18,
    [
      [14 * u, 7, 21],
      [23 * u, 32, A ? 52 : 33],
      [18 * u, 60, A ? 71 : 36],
    ],
    [4, 10, 8],
    down,
    [-u, 0.25, 0],
  )
  let X = A
    ? [
        [-13, 6, 21],
        [-18, 21, 43],
        [-4, 39, 58],
        [21, 55, 64],
      ]
    : [
        [13, 6, 21],
        [18, 22, 29],
        [4, 40, 36],
        [-24, 56, 38],
      ]
  put(13.08, X, [3.9, 7, 7], down, [-u, 0, 0])
  put(13.45, X, [3.9, 7, 7], down, [-u, 0, 0])
  if (A) {
    put(
      14.15,
      [
        [-13, 6, 21],
        [-15, 27, 46],
        [1, 41, 55],
        [22, 45, 49],
        [33, 34, 30],
      ],
      [3.7, 5, 6],
      down,
      [1, 0, 0],
    )
    put(
      14.95,
      [
        [-12, 6, 21],
        [-13, 23, 42],
        [4, 34, 49],
        [24, 34, 38],
        [28, 21, 20],
        [12, 12, 18],
      ],
      [3.5, 4, 5],
      down,
      [1, 0, 0],
    )
    put(
      15.7,
      [
        [-12, 5, 20],
        [-13, 21, 36],
        [3, 31, 43],
        [22, 28, 34],
        [24, 17, 18],
        [10, 10, 18],
        [5, 6, 36],
      ],
      [3.4, 4, 5],
      down,
      [1, 0, 0],
    )
    put(
      16.35,
      [
        [-12, 5, 18],
        [-13, 17, 32],
        [1, 27, 37],
        [19, 24, 26],
        [18, 13, 15],
        [9, 6, 19],
        [19, -5, 44],
      ],
      [3.4, 4.3, 6],
      down,
      [1, 0, 0],
    )
  } else {
    put(
      14.95,
      [
        [13, 5, 20],
        [19, 20, 35],
        [3, 39, 37],
        [-28, 52, 37],
      ],
      [4, 7, 7],
      down,
      [-1, 0, 0],
    )
    put(
      15.7,
      [
        [13, 5, 20],
        [16, 21, 31],
        [0, 34, 33],
        [-32, 46, 35],
      ],
      [4, 7, 7],
      down,
      [-1, 0, 0],
    )
    put(
      16.35,
      [
        [13, 5, 20],
        [10, 20, 28],
        [-10, 31, 28],
        [-38, 41, 34],
      ],
      [4, 7, 7],
      down,
      [-1, 0, 0],
    )
  }
  function finish(time, tight, angle) {
    let axis = twist(u, 5.8, 13, 20)
    let end = axis.at(-1)
    let rest = path([
      end.toArray(),
      [o * 26, u * 9, 22],
      [o * (43 + tight), u * (14 - 2 * tight), 14 + 14 * tight],
      [o * (55 + 7 * tight), u * (15 - 3 * tight), 3 + 30 * tight],
    ])
    axis = join(axis, rest)
    const spin = (p) => p.applyAxisAngle(new V(0, 0, 1), angle)
    axis.forEach((v) => {
      spin(v)
      v.z += Math.max(0, 1 - Math.abs(v.x) / 52) * (tight - 1)
    })
    let tail = [
      [25 * u, -22, 17],
      [42 * u, -39, 9],
      [61 * u, -54, -16],
      [83 * u, -62, -42],
      [128 * u, -77, -56],
    ].map((v) => spin(vec(v)).toArray())
    put(
      time,
      { axis },
      [3.05, 12 - 6 * tight, 9 - 4 * tight],
      tail,
      spin(vec([-u * 0.2, 0, 1])).toArray(),
      angle,
    )
  }
  finish(17.32, 1, 0)
  if (t > 17.32) {
    const release = step(17.32, 18.55, t)
    finish(t, 1 - release, release * (good ? 0.29 : 1.76))
    return k.at(-1)[1]
  }
  return interp(k, t)
}
export function raw(s, t, first, second) {
  // Compute in left-over-right coordinates, then reflect through the shoe centre.
  let m = -first
  let a =
    t < 10.54
      ? initial(s * m, t).map((p) => {
          p.x *= m
          return p
        })
      : null
  if (t <= 9.93) return a
  let b = loop(-s, second, t, first !== second)
  return a ? sized(blend(a, b, step(9.93, 10.54, t))) : b
}
