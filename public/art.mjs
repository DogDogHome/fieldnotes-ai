// Sample an elliptical tube along a trefoil. Local frame follows the tangent.
const tau = 2 * Math.PI,
  { sin, cos } = Math
function center(t) {
  return [sin(t) + 2 * sin(2 * t), cos(t) - 2 * cos(2 * t), -1.25 * sin(3 * t)]
}
const unit = (v) => v.map((a) => a / Math.hypot(...v))
const cross = ([a, b, c], [x, y, z]) => [b * z - c * y, c * x - a * z, a * y - b * x]
export function sculpture(c) {
  let points = [],
    rot = -0.28,
    tilt = 0.48,
    hold = false,
    active = true,
    prev = 0
  const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches
  for (let i = 0; i < 270; i++) {
    let t = (tau * i) / 270,
      p = center(t),
      f = unit(center(t + 0.001).map((v, j) => v - p[j]))
    let u = unit(cross(f, [0, 0, 1])),
      v = cross(f, u)
    for (let j = 0; j < 56; j++) {
      let a = (tau * j) / 56 + t * 2,
        n = u.map((x, k) => cos(a) * x + sin(a) * v[k])
      points.push([...p.map((x, k) => x + n[k] * (0.64 + 0.11 * sin(t * 3))), ...n, i])
    }
  }
  const ctx = c.getContext('2d')
  function draw() {
    const s = (Math.min(2, devicePixelRatio) * c.clientWidth) / 540
    if (c.width !== Math.floor(540 * s)) {
      c.width = 540 * s
      c.height = 404 * s
    }
    ctx.setTransform(s, 0, 0, s, 0, 0)
    ctx.clearRect(0, 0, 540, 404)
    const C = cos(rot),
      S = sin(rot),
      A = cos(tilt),
      B = sin(tilt)
    const proj = (x, y, z) => [x * C - y * S, (x * S + y * C) * A - z * B, (x * S + y * C) * B + z * A]
    const buckets = Array.from({ length: 48 }, () => [])
    for (const [x, y, z, n, m, l, i] of points) {
      const [X, Y, Z] = proj(x, y, z),
        [nx, ny, nz] = proj(n, m, l)
      if (nz < -0.16) continue
      const k = 55 + Z * 1.8,
        r = 0.64 + 1.06 * nz + 0.17 * ny
      buckets[Math.max(0, Math.min(47, Math.floor((Z + 4) * 6)))].push([
        272 + X * k,
        207 + Y * k,
        r,
        ny * 0.35 + nx * 0.25 - Z * 0.16,
        i,
      ])
    }
    for (const list of buckets)
      for (const [x, y, r, b, i] of list) {
        ctx.fillStyle =
          i > 103 && i < 109
            ? '#ff5a24'
            : b < -0.45
              ? '#0b219c'
              : b < 0.02
                ? '#1539e7'
                : b < 0.41
                  ? '#335fff'
                  : '#799eff'
        ctx.beginPath()
        ctx.arc(x, y, r, 0, tau)
        ctx.fill()
      }
  }
  c.onpointerdown = (e) => {
    hold = true
    c.setPointerCapture(e.pointerId)
  }
  c.onpointermove = (e) => {
    if (hold) {
      rot += e.movementX * 0.011
      tilt += e.movementY * 0.011
      draw()
    }
  }
  c.onlostpointercapture = () => (hold = false)
  new ResizeObserver(draw).observe(c)
  new IntersectionObserver(([e]) => (active = e.isIntersecting)).observe(c)
  function tick(t) {
    if (!c.isConnected) return
    if (active && !hold && t - prev > 65 && !document.querySelector('dialog').open) {
      rot += 0.003
      prev = t
      draw()
    }
    requestAnimationFrame(tick)
  }
  draw()
  if (motion) requestAnimationFrame(tick)
}
export function cover(i) {
  const path = (d, fill = 'none', stroke = 'currentColor', sw = 2) =>
    '<path d="' + d + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + sw + '"/>'
  const rep = (n, f) => Array.from({ length: n }, (_, j) => f(j)).join('')
  const ring = (x, y, r, f) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + f + '"/>'
  let art = [
    rep(4, (j) =>
      path(
        'M0 ' +
          (40 + 32 * j) +
          'H105 Q130 ' +
          (40 + 32 * j) +
          ' 148 100 H372 Q395 ' +
          (40 + 32 * j) +
          ' 420 ' +
          (40 + 32 * j) +
          'H520',
        'none',
        'currentColor',
        1,
      ),
    ) +
      rep(
        4,
        (j) =>
          '<g transform="translate(0 ' +
          (35 - j * 13) +
          ')">' +
          path('M178 87l82 -44 82 44v10l-82 44-82-44z', j === 3 ? '#fff' : '#4561fc') +
          path('M178 87l82 44 82-44M260 131v10') +
          '</g>',
      ) +
      path('M230 82l22 1 8-19 10 18 20 1-20 3-10 17-9-17z', '#2349ff') +
      ring(119, 100, 6, '#ff6326') +
      ring(402, 100, 6, '#ff6326'),
    rep(
      6,
      (j) =>
        '<g transform="translate(' +
        (131 + 34 * j) +
        ' ' +
        (28 + Math.abs(j - 3) * 6) +
        ') skewY(-13)">' +
        path('M0 24h90v120H0z', j === 5 ? '#fafff7' : '#b2e2ca') +
        rep(5, (k) => path('M12 ' + (46 + k * 14) + 'h62', 'none', 'currentColor', 1.3)) +
        '</g>',
    ) +
      path('M67 116L448 64', 'none', '#fd592c', 2) +
      ring(350, 82, 21, '#ff6732') +
      path('M340 82h20m-10-10v20', 'none', 'white'),
    rep(
      3,
      (j) =>
        '<g transform="translate(' +
        (76 + j * 128) +
        ' 42)">' +
        rep(64, (k) => {
          const d = [
            '0111110001100110000001100001110000000110000001100110011000111100',
            '0001100000111000000110000001100000011000000110000001100001111110',
            '0011110001100110011001100011110001100110011001100110011000111100',
          ][j]
          return ring(
            14 * (k % 8),
            14 * Math.floor(k / 8),
            d[k] == 1 ? 6 : 1.5,
            d[k] == 1 ? (j === 1 ? '#fa5525' : 'currentColor') : '#bea792',
          )
        }) +
        '</g>',
    ),
    rep(
      4,
      (j) =>
        '<g transform="translate(' +
        (70 + 94 * j) +
        ' ' +
        (j % 2 ? 64 : 26) +
        ')">' +
        path('M0 10h91v96H0z', 'none', 'currentColor', 1) +
        path('M0 28V10h18m55 96h18V88', 'none', 'currentColor', 4) +
        ring(45, 58, 28, j === 2 ? '#fc6132' : '#9385db') +
        path('M45 17v82M6 58h78', 'none', 'white', 1) +
        '</g>',
    ),
  ][i]
  return '<svg aria-hidden="true" viewBox="0 0 520 192">' + art + '</svg>'
}
