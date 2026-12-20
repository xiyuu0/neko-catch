import * as T from 'three'

// Cut one continuous panel around the shoulders. Each row gives the height,
// width and depth radii, half opening angle and extra lift over the forelegs.
const pattern = [
  [.527, .204, .175, .13, .000],
  [.480, .244, .214, .16, .000],
  [.445, .262, .241, .35, .004],
  [.415, .274, .256, .61, .012],
  [.386, .285, .272, .80, .017],
  [.348, .304, .284, .92, .018],
  [.304, .322, .295, .99, .017],
  [.260, .343, .301, 1.04, .014],
  [.219, .354, .302, 1.06, .011],
  [.185, .360, .301, 1.08, .010],
  [.158, .357, .299, 1.13, .009],
  [.138, .346, .292, 1.21, .005],
  [.125, .330, .282, 1.32, .000],
]

export function cuddleCape({ hood, trim }, { paint }) {
  const cols = 48, rows = pattern.length - 1
  const count = (cols + 1) * (rows + 1)
  const at = (u, v) => v * (cols + 1) + u
  const panel = [], normals = [], radii = []
  const positions = [], faces = [], lining = []
  const { sin, cos, PI } = Math
  function point(p, line) {
    positions.push(...p)
    if (line) lining.push(positions.length / 3 - 1)
  }
  for (const [v, [height, width, depth, opening, rise]] of pattern.entries()) {
    const fall = v / rows
    for (let u = 0; u <= cols; u++) {
      const across = 2 * u / cols - 1
      const a = across * (PI - opening)
      const front = Math.abs(across) ** 4
      // Gentle gathered folds at the shoulder continue down the back. The
      // front edges turn forwards, curling back under at the bottom corner.
      const drape = (.004 + fall * .005) * (cos(9*a + .55*fall) + .45*sin(5*a - fall))
      const x = sin(a) * (width + drape)
      const y = height + rise * front + fall * fall * (.008*cos(5*a) + .003*sin(7*a))
      const z = -.008 - cos(a) * (depth + drape) + front * .045 * sin(PI*fall)
      panel.push(new T.Vector3(x, y, z))
      radii.push(.014 + .006 * sin(PI*fall))
    }
  }

  // Offset the quilt in both directions along the local surface normal, so
  // the lining stays parallel even where the fabric rolls over the shoulders.
  for (let v = 0; v <= rows; v++) {
    for (let u = 0; u <= cols; u++) {
      const i = at(u, v)
      const du = panel[u === cols ? i : i+1].clone().sub(panel[u ? i-1 : i])
      const dv = panel[v === rows ? i : i+cols+1].clone().sub(panel[v ? i-cols-1 : i])
      const n = du.cross(dv).normalize()
      normals.push(n)
      point(panel[i].clone().addScaledVector(n, radii[i]), false)
      if (u === cols || v === rows) continue
      const j = i + cols + 1
      faces.push(i, i+1, j, j, i+1, j+1)
      faces.push(count+i, count+j, count+i+1, count+j, count+j+1, count+i+1)
    }
  }
  for (let i = 0; i < count; i++) {
    point(panel[i].clone().addScaledVector(normals[i], -radii[i]), true)
  }

  // Roll the edge continuously around neckline, front opening and hem.
  const edge = []
  for (let x = 0; x < cols; x++) edge.push(at(x, 0))
  for (let y = 0; y < rows; y++) edge.push(at(cols, y))
  for (let x = cols; x > 0; x--) edge.push(at(x, rows))
  for (let y = rows; y > 0; y--) edge.push(at(0, y))
  const size = edge.length
  const outward = edge.map((i, j) => {
    const p = panel[edge[(j + size - 1) % size]]
    const q = panel[edge[(j + 1) % size]]
    return q.clone().sub(p).cross(normals[i]).normalize()
  })
  let start = edge
  for (let step = 1; step <= 5; step++) {
    const t = step * PI / 5
    const end = edge.map((i, j) => {
      if (step === 5) return count + i
      point(panel[i].clone().addScaledVector(normals[i], radii[i] * cos(t))
        .addScaledVector(outward[j], radii[i] * sin(t)), step >= 2)
      return positions.length / 3 - 1
    })
    for (let i = 0; i < size; i++) {
      const j = (i + 1) % size
      faces.push(start[i], end[i], start[j], start[j], end[i], end[j])
    }
    start = end
  }

  const geo = new T.BufferGeometry()
  geo.setIndex(faces)
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new T.BufferAttribute(new Float32Array(positions.length / 3 * 2), 2))
  geo.computeVertexNormals()
  paint(geo, hood)
  const c = new T.Color(trim)
  for (const i of lining) geo.attributes.color.setXYZ(i, c.r, c.g, c.b)
}
