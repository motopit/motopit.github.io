/* MotoPit — motor 3D (WebGL2, tanpa pustaka).
   Bentuknya dibangun dari rumus: skutik sport (garis bodi bergaya Aerox Alpha), skutik standar, bebek, dan sport, dengan warna dan nomor polisi pengguna;
   ini ilustrasi, bukan tiruan persis suatu model. Satuan meter: x ke depan, y ke atas, z ke sisi kanan motor. */
(function () {
  'use strict';

  // ---------- Matriks (kolom dulu) ----------
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
  const move = (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
  const scaleY = (s) => new Float32Array([1, 0, 0, 0, 0, s, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  const rotZ = (a) => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); };
  function rotAxis(k, a) {
    const c = Math.cos(a), s = Math.sin(a), t = 1 - c, [x, y, z] = k;
    return new Float32Array([t * x * x + c, t * x * y + s * z, t * x * z - s * y, 0, t * x * y - s * z, t * y * y + c, t * y * z + s * x, 0, t * x * z + s * y, t * y * z - s * x, t * z * z + c, 0, 0, 0, 0, 1]);
  }
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function look(eye, at) {
    const f = norm(sub(at, eye)), s = norm(cross(f, [0, 1, 0])), u = cross(s, f);
    return new Float32Array([s[0], u[0], -f[0], 0, s[1], u[1], -f[1], 0, s[2], u[2], -f[2], 0, -dot(s, eye), -dot(u, eye), dot(f, eye), 1]);
  }

  // ---------- Bahan ----------
  const lin = (h) => [1, 3, 5].map((i) => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2));
  const mat = (hex, r, m, e) => ({ c: lin(hex), r, m: m || 0, e: e || 0 });
  const PAINT = { c: [-1, 1, 0], r: 0.16, m: 0, e: 0 };
  const PAINT2 = { c: [-1, 0.42, 0], r: 0.22, m: 0, e: 0 };
  const NIGHT = { c: [0.002, 0.002, 0.003], r: 1, m: 0, e: 0 };
  const ACCENT = { c: [-1, 1, 1], r: 0.3, m: 0, e: 0 };
  const BLACK = mat('#1B1D26', 0.5), RUBBER = mat('#121318', 0.92), SEAT = mat('#1D1E26', 0.78), GLOSS = mat('#0D0E14', 0.1);
  const STEEL = mat('#C9CEDA', 0.24, 1), IRON = mat('#5C6170', 0.42, 0.9), GOLD = mat('#D9A441', 0.3, 1), RIM = mat('#30333F', 0.32, 0.7);
  const LAMP = mat('#FFF6DC', 0.1, 0, 1.5), TAIL = mat('#FF2B3A', 0.2, 0, 0.8), AMBER = mat('#FF9A1F', 0.2, 0, 0.5), SPRING = mat('#E23B3B', 0.35), GROOVE = mat('#07080B', 0.95);

  // ---------- Pembangun bentuk ----------
  function catmull(rows, seg) {
    const out = [], n = rows.length;
    for (let i = 0; i < n - 1; i++) {
      const a = rows[Math.max(0, i - 1)], b = rows[i], c = rows[i + 1], d = rows[Math.min(n - 1, i + 2)];
      for (let s = 0; s < seg; s++) {
        const t = s / seg, t2 = t * t, t3 = t2 * t;
        out.push(b.map((_, k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3)));
      }
    }
    out.push(rows[n - 1].slice());
    return out;
  }
  /** Permukaan halus z(x, y) yang melewati semua titik (thin-plate spline). */
  function tps(raw) {
    const p = raw.filter((a, i) => !raw.slice(0, i).some((b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-5)), n = p.length, M = [], phi = (d) => (d < 1e-12 ? 0 : 0.5 * d * Math.log(d));
    for (let i = 0; i < n; i++) M.push(p.map((q, j) => phi((p[i][0] - q[0]) ** 2 + (p[i][1] - q[1]) ** 2) + (i === j ? 1e-6 : 0)).concat(1, p[i][0], p[i][1], p[i][2]));
    [() => 1, (q) => q[0], (q) => q[1]].forEach((f) => M.push(p.map(f).concat(0, 0, 0, 0)));
    const S = n + 3;
    for (let c = 0; c < S; c++) {
      let b = c; for (let r = c + 1; r < S; r++) if (Math.abs(M[r][c]) > Math.abs(M[b][c])) b = r;
      const t = M[c]; M[c] = M[b]; M[b] = t; const d = M[c][c] || 1e-12;
      for (let r = 0; r < S; r++) if (r !== c) { const f = M[r][c] / d; if (f) for (let k = c; k <= S; k++) M[r][k] -= f * M[c][k]; }
    }
    const w = M.map((r, i) => r[S] / (r[i] || 1e-12));
    return {
      z(x, y) { let s = w[n] + w[n + 1] * x + w[n + 2] * y; for (let i = 0; i < n; i++) s += w[i] * phi((x - p[i][0]) ** 2 + (y - p[i][1]) ** 2); return s; },
      g(x, y) { let a = w[n + 1], b = w[n + 2]; for (let i = 0; i < n; i++) { const dx = x - p[i][0], dy = y - p[i][1], d = dx * dx + dy * dy; if (d > 1e-12) { const k = w[i] * (Math.log(d) + 1); a += k * dx; b += k * dy; } } return [a, b]; }
    };
  }
  /** Bayangan di celah: seberapa banyak arah di sekitar titik yang tertutup bagian lain. */
  function shade(meshes, extra) {
    const q = 0.026, NX = 92, NY = 56, NZ = 34, X0 = -1.15, Y0 = -0.1, Z0 = -0.44, g = new Uint8Array(NX * NY * NZ);
    const cell = (x, y, z) => { const a = Math.floor((x - X0) / q), b = Math.floor((y - Y0) / q), c = Math.floor((z - Z0) / q); return a < 0 || b < 0 || c < 0 || a >= NX || b >= NY || c >= NZ ? -1 : (c * NY + b) * NX + a; };
    const put = (x, y, z) => { const i = cell(x, y, z); if (i >= 0) g[i] = 1; };
    meshes.concat((extra || []).map((e) => e.mesh)).forEach((m, mi) => {
      const e = mi < meshes.length ? null : extra[mi - meshes.length], ox = e ? e.x : 0, oy = e ? e.y : 0, v = m.v;
      for (let t = 0; t < m.i.length; t += 3) {
        const a = m.i[t] * 12, b = m.i[t + 1] * 12, c = m.i[t + 2] * 12;
        const len = Math.max(Math.hypot(v[a] - v[b], v[a + 1] - v[b + 1], v[a + 2] - v[b + 2]), Math.hypot(v[a] - v[c], v[a + 1] - v[c + 1], v[a + 2] - v[c + 2])), k = Math.min(12, Math.ceil(len / (q * 0.8)) || 1);
        for (let i = 0; i <= k; i++) for (let j = 0; j <= k - i; j++) { const f = i / k, h = j / k, l = 1 - f - h; put(v[a] * l + v[b] * f + v[c] * h + ox, v[a + 1] * l + v[b + 1] * f + v[c + 1] * h + oy, v[a + 2] * l + v[b + 2] * f + v[c + 2] * h); }
      }
    });
    const dirs = []; for (let i = 0; i < 26; i++) { const y = 1 - (i + 0.5) / 13, r = Math.sqrt(1 - y * y), a = i * 2.39996; dirs.push([Math.cos(a) * r, y, Math.sin(a) * r]); }
    meshes.forEach((m) => {
      const v = m.v, out = new Float32Array(v.length / 12);
      for (let i = 0, k = 0; i < v.length; i += 12, k++) {
        // Panel mengarah keluar dari garis tengah motor
        let nx = v[i + 3], ny = v[i + 4], nz = v[i + 5]; if (nz * v[i + 2] < 0 && Math.abs(nz) > 0.35) { nx = -nx; ny = -ny; nz = -nz; } else if (Math.abs(nz) <= 0.35 && ny < -0.2 && v[i + 1] > 0.75) { nx = -nx; ny = -ny; nz = -nz; }
        const x = v[i] + nx * q * 1.5, y = v[i + 1] + ny * q * 1.5, z = v[i + 2] + nz * q * 1.5; let sum = 0, hit = 0;
        for (let d = 0; d < 26; d++) { const D = dirs[d], c = D[0] * nx + D[1] * ny + D[2] * nz; if (c < 0.12) continue; sum += c; for (let s = 1; s <= 6; s++) { const id = cell(x + D[0] * q * s, y + D[1] * q * s, z + D[2] * q * s); if (id >= 0 && g[id]) { hit += c * (1 - (s - 1) / 7.5); break; } } }
        out[k] = 1 - Math.min(0.86, hit / (sum || 1));
      }
      // Ratakan bercak dari kisi kasar
      for (let p = 0; p < 2; p++) { const s = out.slice(), n = new Float32Array(out.length).fill(1); for (let t = 0; t < m.i.length; t += 3) { const a = m.i[t], b = m.i[t + 1], c = m.i[t + 2], A = out[a], B = out[b], C = out[c]; s[a] += B + C; s[b] += A + C; s[c] += A + B; n[a] += 2; n[b] += 2; n[c] += 2; } for (let i = 0; i < out.length; i++) out[i] = s[i] / n[i]; }
      m.ao = out;
    });
  }
  function Mesh() { this.v = []; this.i = []; }
  Mesh.prototype = {
    /** Jaring titik; baris yang diulang menghasilkan tepi tajam. */
    surf(rows, m, closed) {
      const K = rows[0].length, R = rows.length, base = this.v.length / 12;
      const N = rows.map((r) => r.map(() => [0, 0, 0]));
      const last = closed ? K : K - 1;
      for (let r = 0; r < R - 1; r++) for (let k = 0; k < last; k++) {
        const k2 = (k + 1) % K, a = rows[r][k], b = rows[r][k2], c = rows[r + 1][k], d = rows[r + 1][k2];
        const n = cross(sub(d, a), sub(c, b));
        if (Math.hypot(n[0], n[1], n[2]) < 1e-10) continue;
        [[r, k], [r, k2], [r + 1, k], [r + 1, k2]].forEach(([y, x]) => { const q = N[y][x]; q[0] += n[0]; q[1] += n[1]; q[2] += n[2]; });
        const i = base + r * K;
        this.i.push(i + k, i + k2, i + K + k, i + k2, i + K + k2, i + K + k);
      }
      rows.forEach((r, y) => r.forEach((p, x) => { const n = norm(N[y][x]); this.v.push(p[0], p[1], p[2], n[0], n[1], n[2], m.c[0], m.c[1], m.c[2], m.r, m.m, m.e); }));
    },
    /** Badan mulus: potongan superelips [x, y, setengahLebar, setengahTinggi, z, pangkat, lancip] sepanjang lintasan. */
    loft(secs, m, o) {
      o = o || {};
      const K = o.k || 32, full = secs.map((s) => [s[0], s[1], s[2], s[3], s[4] || 0, s[5] || o.n || 2.5, s[6] || o.t || 0]);
      const path = catmull(full, o.s || 7), rows = [];
      const ring = (s, tx, ty, f, along) => {
        const r = [], e = 2 / s[5];
        for (let k = 0; k < K; k++) {
          const a = k / K * Math.PI * 2, c = Math.cos(a), q = Math.sin(a);
          const sv = Math.sign(q) * Math.pow(Math.abs(q), e), u = Math.sign(c) * Math.pow(Math.abs(c), e) * Math.max(0, s[2]) * (1 + s[6] * sv) * f, v = sv * Math.max(0, s[3]) * f;
          r.push([s[0] - ty * v + tx * along, s[1] + tx * v + ty * along, s[4] + u]);
        }
        return r;
      };
      const tang = (i) => { const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
      const cap = (i, dir) => {
        const s = path[i], [tx, ty] = tang(i), rad = Math.min(s[2], s[3]) * (o.round == null ? 0.9 : o.round), list = [];
        if (o.flat) { const b = ring(s, tx, ty, 1, 0); list.push(b, ring(s, tx, ty, 0, 0)); } else for (let j = 1; j <= 5; j++) { const a = j / 5 * Math.PI / 2; list.push(ring(s, tx, ty, Math.cos(a), dir * rad * Math.sin(a))); }
        return list;
      };
      rows.push.apply(rows, cap(0, -1).reverse());
      path.forEach((s, i) => { const [tx, ty] = tang(i); rows.push(ring(s, tx, ty, 1, 0)); });
      rows.push.apply(rows, cap(path.length - 1, 1));
      this.surf(rows, m, true);
    },
    /** Pipa melengkung lewat titik-titik 3D. r bisa angka atau daftar. */
    tube(pts, r, m, o) {
      o = o || {};
      const K = o.k || 14, rad = (i) => Array.isArray(r) ? r[i] : r;
      const path = pts.length > 2 ? catmull(pts.map((p, i) => [p[0], p[1], p[2], rad(i)]), o.s || 8) : pts.map((p, i) => [p[0], p[1], p[2], rad(i)]);
      let u = null; const rows = [];
      path.forEach((p, i) => {
        const t = norm(sub(path[Math.min(path.length - 1, i + 1)], path[Math.max(0, i - 1)]));
        if (!u) u = norm(cross(t, Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
        u = norm(sub(u, t.map((x) => x * dot(u, t))));
        const w = cross(t, u), ring = (f) => { const q = []; for (let k = 0; k < K; k++) { const a = k / K * Math.PI * 2, c = Math.cos(a) * p[3] * f, s = Math.sin(a) * p[3] * f; q.push([p[0] + u[0] * c + w[0] * s, p[1] + u[1] * c + w[1] * s, p[2] + u[2] * c + w[2] * s]); } return q; };
        if (i === 0) rows.push(ring(0), ring(1));
        rows.push(ring(1));
        if (i === path.length - 1) rows.push(ring(1), ring(0));
      });
      this.surf(rows, m, true);
    },
    /** Benda putar pada sumbu z: profil [jari-jari, z]. */
    lathe(prof, c, m, K) {
      K = K || 56;
      this.surf(prof.map(([r, z]) => { const q = []; for (let k = 0; k < K; k++) { const a = k / K * Math.PI * 2; q.push([c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r, c[2] + z]); } return q; }), m, true);
    },
    disc(c, r, w, m, K) { this.lathe([[0, -w], [r * 0.94, -w], [r, -w * 0.6], [r, w * 0.6], [r * 0.94, w], [0, w]], c, m, K); },
    ell(c, r, m, tilt) {
      const rows = [], ct = Math.cos(tilt || 0), st = Math.sin(tilt || 0);
      for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI, q = []; for (let k = 0; k < 24; k++) { const b = k / 24 * Math.PI * 2, x = Math.cos(a) * r[0], y = Math.sin(a) * Math.cos(b) * r[1], z = Math.sin(a) * Math.sin(b) * r[2]; q.push([c[0] + x * ct - y * st, c[1] + x * st + y * ct, c[2] + z]); } rows.push(q); }
      this.surf(rows, m, true);
    },
    /** Panel bodi: garis luar dilihat dari samping [x, y, z], kedalaman dihaluskan lewat semua titik (juga titik dalam). Sudut tajam tetap tajam. */
    panel(outline, inner, m, o) {
      o = o || {};
      const sg = o.s || 1, w = o.w == null ? 0.004 : o.w, depth = o.t == null ? 0.02 : o.t, L = o.l || 0.028, lift = o.lift || 0;
      const zf = o.on || tps(outline.concat(inner || []));
      // Haluskan sisi yang landai, pertahankan sudut
      const n = outline.length, at = (i) => outline[(i + n) % n], sharp = outline.map((p, i) => { const a = at(i - 1), b = at(i + 1), u = Math.atan2(p[1] - a[1], p[0] - a[0]), v = Math.atan2(b[1] - p[1], b[0] - p[0]); return Math.abs(Math.atan2(Math.sin(v - u), Math.cos(v - u))) > 0.62; });
      let ring = [];
      for (let i = 0; i < n; i++) {
        const b = at(i), c = at(i + 1), a = sharp[i] ? b : at(i - 1), d = sharp[(i + 1) % n] ? c : at(i + 2), k = Math.max(1, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / L));
        for (let s = 0; s < k; s++) { const t = s / k, t2 = t * t, t3 = t2 * t; ring.push([0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3))); }
      }
      let area = 0; ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; area += p[0] * q[1] - q[0] * p[1]; });
      if (area < 0) ring.reverse();
      const N = ring.length, inset = (d) => ring.map((p, i) => {
        const a = ring[(i + N - 1) % N], b = ring[(i + 1) % N], u = norm([p[0] - a[0], p[1] - a[1], 0]), v = norm([b[0] - p[0], b[1] - p[1], 0]);
        const h = norm([-u[1] - v[1], u[0] + v[0], 0]), c = Math.max(0.45, h[0] * -u[1] + h[1] * u[0]);
        return [p[0] + h[0] * d / c, p[1] + h[1] * d / c];
      });
      const lay = (r, dz) => r.map((p) => [p[0], p[1], sg * (zf.z(p[0], p[1]) + lift - dz)]);
      const top = inset(w), rows = [lay(top, 0), lay(inset(w * 0.35), w * 0.28), lay(ring, w)];
      this.surf(rows, m, true);
      if (depth) this.surf([lay(ring, w), lay(ring, w + depth)], NIGHT, true);
      // Isi panel: potong telinga lalu bagi sisi yang panjang
      const pts = top.map((p) => p.slice()), idx = pts.map((_, i) => i); let tris = [], guard = 0;
      const ar = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
      while (idx.length > 3 && guard++ < 4000) {
        let best = -1, score = -1;
        for (let i = 0; i < idx.length; i++) {
          const ia = idx[(i + idx.length - 1) % idx.length], ib = idx[i], ic = idx[(i + 1) % idx.length], a = pts[ia], b = pts[ib], c = pts[ic], q = ar(a, b, c);
          if (q <= 1e-10) continue;
          const e = Math.hypot(a[0] - b[0], a[1] - b[1]) + Math.hypot(c[0] - b[0], c[1] - b[1]) + Math.hypot(a[0] - c[0], a[1] - c[1]), sc = q / (e * e);
          if (sc <= score) continue;
          if (idx.some((k) => k !== ia && k !== ib && k !== ic && ar(a, b, pts[k]) >= -1e-12 && ar(b, c, pts[k]) >= -1e-12 && ar(c, a, pts[k]) >= -1e-12)) continue;
          score = sc; best = i;
        }
        if (best < 0) best = 0;
        tris.push([idx[(best + idx.length - 1) % idx.length], idx[best], idx[(best + 1) % idx.length]]); idx.splice(best, 1);
      }
      tris.push(idx.slice());
      for (let pass = 0; pass < 7; pass++) {
        const mid = {}, next = []; let split = false;
        const half = (a, b) => { const k = a < b ? a + '_' + b : b + '_' + a; if (mid[k] !== undefined) return mid[k]; const p = pts[a], q = pts[b]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) <= L) return (mid[k] = -1); split = true; pts.push([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]); return (mid[k] = pts.length - 1); };
        tris.forEach(([a, b, c]) => {
          const x = half(a, b), y = half(b, c), z = half(c, a);
          if (x >= 0 && y >= 0 && z >= 0) next.push([a, x, z], [x, b, y], [z, y, c], [x, y, z]);
          else if (x >= 0 && y >= 0) next.push([x, b, y], [a, x, y], [a, y, c]); else if (y >= 0 && z >= 0) next.push([y, c, z], [b, y, z], [b, z, a]); else if (z >= 0 && x >= 0) next.push([z, a, x], [c, z, x], [c, x, b]);
          else if (x >= 0) next.push([a, x, c], [x, b, c]); else if (y >= 0) next.push([b, y, a], [y, c, a]); else if (z >= 0) next.push([c, z, b], [z, a, b]); else next.push([a, b, c]);
        });
        tris = next; if (!split) break;
      }
      const base = this.v.length / 12;
      pts.forEach((p) => { const g = zf.g(p[0], p[1]), q = norm([-g[0], -g[1], 1]); this.v.push(p[0], p[1], sg * (zf.z(p[0], p[1]) + lift), q[0], q[1], q[2] * sg, m.c[0], m.c[1], m.c[2], m.r, m.m, m.e); });
      tris.forEach((t) => this.i.push(base + t[0], base + t[1], base + t[2]));
      return zf;
    },
    /** Permukaan yang melintasi garis tengah motor: c = garis tengah [x, y], e = garis tepi [x, y, z]; p = kelengkungan. */
    bridge(c, e, m, o) {
      o = o || {};
      const p = o.p || 2.2, C = catmull(c, o.s || 5), E = catmull(e, o.s || 5), K = o.k || 11, rows = [];
      C.forEach((q, i) => { const r = []; for (let j = -K; j <= K; j++) { const t = j / K, f = Math.pow(Math.abs(t), p); r.push([q[0] + (E[i][0] - q[0]) * f, q[1] + (E[i][1] - q[1]) * f, E[i][2] * t]); } rows.push(r); });
      this.surf(rows, m, false);
    },
    shift(dy) { for (let i = 1; i < this.v.length; i += 12) this.v[i] += dy; return this; },
    /** Spatbor: lengkung tipis di atas roda dari sudut a0 ke a1 (derajat). */
    fender(c, R, w, a0, a1, m, drop) {
      const rows = [];
      for (let i = 0; i <= 26; i++) {
        const f = i / 26, a = (a0 + (a1 - a0) * f) * Math.PI / 180, taper = 0.62 + 0.38 * Math.sin(Math.PI * Math.min(1, 0.12 + f * 0.8)), q = [];
        const side = (sgn, off) => { for (let j = 0; j <= 10; j++) { const z = (j / 5 - 1) * sgn, r = R + off - (drop || 0.035) * Math.pow(Math.abs(z), 3); q.push([c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r, z * w * taper]); } };
        side(1, 0.006); side(-1, -0.002);
        rows.push(q);
      }
      this.surf(rows, m, true);
    }
  };
  const both = (fn) => { fn(1); fn(-1); };
  /** Bangun sisi kanan saja, lalu cerminkan ke kiri (separuh waktu hitung). */
  function twin(meshes, fn) {
    const mark = meshes.map((g) => [g, g.v.length, g.i.length]);
    fn(1);
    mark.forEach(([g, v0, i0]) => { const v1 = g.v.length, i1 = g.i.length, d = (v1 - v0) / 12; for (let i = v0; i < v1; i++) { const k = (i - v0) % 12; g.v.push(k === 2 || k === 5 ? -g.v[i] : g.v[i]); } for (let i = i0; i < i1; i++) g.i.push(g.i[i] + d); });
  }

  function wheel(R, tw, o) {
    const g = new Mesh(), rt = o.tr, rc = R - rt;
    const tire = [];
    for (let i = 0; i <= 18; i++) { const a = i / 18 * Math.PI * 2; tire.push([rc + Math.cos(a) * rt, Math.sin(a) * tw]); }
    g.lathe(tire, [0, 0, 0], RUBBER, 72);
    // Alur telapak ban
    for (let k = 0; k < 40; k++) { const a = k / 40 * Math.PI * 2, s = k % 2 ? 1 : -1, p = (d, z) => [Math.cos(a + d) * (rc + rt * Math.sqrt(Math.max(0, 1 - z * z)) + 0.0012), Math.sin(a + d) * (rc + rt * Math.sqrt(Math.max(0, 1 - z * z)) + 0.0012), z * tw * s]; g.tube([p(0, 0.05), p(0.05, 0.45), p(0.085, 0.72)], 0.0026, GROOVE, { k: 4, s: 2 }); }
    const ri = rc - rt * 0.72, rw = tw * 0.82;
    g.lathe([[ri - 0.018, -rw * 0.5], [ri + 0.006, -rw], [ri + 0.018, -rw], [ri + 0.018, rw], [ri + 0.006, rw], [ri - 0.018, rw * 0.5], [ri - 0.018, -rw * 0.5]], [0, 0, 0], o.rim || RIM, 72);
    g.lathe([[ri + 0.012, rw + 0.001], [ri + 0.018, rw + 0.003]], [0, 0, 0], PAINT, 72);
    g.lathe([[ri + 0.012, -rw - 0.001], [ri + 0.018, -rw - 0.003]], [0, 0, 0], PAINT, 72);
    g.disc([0, 0, 0], 0.036, tw * 1.05, IRON, 28);
    if (o.blade || o.star) {
      // Pelek palang Y: satu lengan pipih yang bercabang dua ke bibir pelek
      const arm = (pts, wd, th) => { const rows = []; pts.forEach((p, i) => { const q = pts[Math.min(pts.length - 1, i + 1)], u = pts[Math.max(0, i - 1)], l = Math.hypot(q[0] - u[0], q[1] - u[1]) || 1, nx = -(q[1] - u[1]) / l, ny = (q[0] - u[0]) / l, a = wd[i], h = th[i], c = a * 0.55; rows.push([[-a, -h * 0.35], [-c, -h], [c, -h], [a, -h * 0.35], [a, h * 0.35], [c, h], [-c, h], [-a, h * 0.35]].map(([s, z]) => [p[0] + nx * s, p[1] + ny * s, z])); }); g.surf(rows, o.rim || RIM, true); };
      for (let k = 0; k < 5; k++) {
        const a = k / 5 * Math.PI * 2 + 0.3, p = (r, d) => [Math.cos(a + d) * r, Math.sin(a + d) * r];
        if (o.star) {
          // Pelek bintang: lima lengan yang meruncing ke bibir, tepinya mengilap
          arm([p(0.03, 0), p(ri * 0.45, 0), p(ri - 0.004, 0)], [0.05, 0.034, 0.014], [tw * 0.7, tw * 0.56, tw * 0.5]);
          both((s) => both((u) => g.tube([p(0.066, 0.62 * s), p(ri * 0.45, 0.31 * s), p(ri - 0.004, 0.062 * s)].map((q, i) => [q[0], q[1], u * tw * [0.62, 0.42, 0.36][i]]), [0.0045, 0.0055, 0.004], STEEL, { k: 8, s: 5 })));
          both((u) => { g.disc([...p(0.052, 0.63), tw * 0.66 * u], 0.0115, 0.006, STEEL, 6); });
          continue;
        }
        arm([p(0.03, 0), p(ri * 0.36, 0), p(ri * 0.56, 0)], [0.021, 0.0145, 0.0155], [tw * 0.72, tw * 0.55, tw * 0.5]);
        both((s) => arm([p(ri * 0.5, 0), p(ri * 0.72, 0.1 * s), p(ri - 0.004, 0.24 * s)], [0.009, 0.0085, 0.0125], [tw * 0.5, tw * 0.46, tw * 0.55]));
      }
      g.lathe([[0.02, -tw * 0.95], [0.05, -tw * 0.8], [0.056, -tw * 0.5], [0.056, tw * 0.5], [0.05, tw * 0.8], [0.02, tw * 0.95]], [0, 0, 0], o.rim || RIM, 32);
    } else if (o.spokes) {
      for (let k = 0; k < 28; k++) { const a = k / 28 * Math.PI * 2, d = (k % 4 < 2 ? 0.55 : -0.55), z = (k % 2 ? 1 : -1) * tw * 0.8; g.tube([[Math.cos(a) * 0.034, Math.sin(a) * 0.034, z], [Math.cos(a + d * 0.42) * ri, Math.sin(a + d * 0.42) * ri, 0]], 0.0028, STEEL, { k: 6 }); }
    } else {
      const n = o.n || 5;
      for (let k = 0; k < n; k++) both((s) => {
        const a = k / n * Math.PI * 2, p = (r, d) => [Math.cos(a + d * s) * r, Math.sin(a + d * s) * r];
        const A = p(0.028, 0.1), B = p(ri * 0.55, 0.13), C = p(ri - 0.008, o.fan || 0.2);
        g.tube([[A[0], A[1], 0], [B[0], B[1], 0], [C[0], C[1], 0]], [0.015, 0.0105, 0.0125], o.rim || RIM, { k: 10, s: 4 });
      });
    }
    (o.discs || []).forEach((z) => {
      const r = o.discR || 0.115;
      if (o.blade) for (let k = 0; k < 40; k++) { const a = k / 40 * Math.PI * 2, q = r - 0.009 - (k % 4) * 0.0062; g.disc([Math.cos(a) * q, Math.sin(a) * q, z], 0.0026, 0.0026, NIGHT, 7); }
      g.lathe([[r - 0.034, z - 0.002], [r, z - 0.002], [r, z - 0.002], [r, z + 0.002], [r, z + 0.002], [r - 0.034, z + 0.002], [r - 0.034, z + 0.002], [r - 0.034, z - 0.002]], [0, 0, 0], STEEL, 56);
      for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; g.tube([[Math.cos(a) * 0.03, Math.sin(a) * 0.03, z], [Math.cos(a) * (r - 0.03), Math.sin(a) * (r - 0.03), z]], 0.006, IRON, { k: 6 }); }
    });
    return g;
  }
  function spring(g, a, b, r, turns, m) {
    const t = norm(sub(b, a)), u = norm(cross(t, [0, 0, 1])), w = cross(t, u), pts = [];
    for (let i = 0; i <= turns * 8; i++) { const f = i / (turns * 8), q = f * turns * Math.PI * 2; pts.push([0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * f + (u[k] * Math.cos(q) + w[k] * Math.sin(q)) * r)); }
    g.tube(pts, 0.0065, m, { k: 6, s: 2 });
    g.tube([a, b], r * 0.55, IRON, { k: 10 });
  }
  function mirrors(g, x, y, z) {
    both((s) => { g.tube([[x, y, z * s], [x - 0.005, y + 0.09, (z + 0.03) * s], [x - 0.03, y + 0.15, (z + 0.07) * s]], 0.0055, BLACK, { k: 8 }); g.ell([x - 0.035, y + 0.17, (z + 0.085) * s], [0.014, 0.036, 0.062], BLACK, 0.15); g.ell([x - 0.045, y + 0.17, (z + 0.085) * s], [0.006, 0.03, 0.054], STEEL, 0.15); });
  }
  function bars(g, x, y, half) {
    both((s) => {
      g.tube([[x + 0.005, y + 0.004, 0.09 * s], [x - 0.02, y, (half - 0.13) * s]], 0.0125, BLACK, { k: 12 });
      g.tube([[x - 0.02, y, (half - 0.14) * s], [x - 0.045, y - 0.002, half * s]], 0.0185, RUBBER, { k: 14 });
      g.tube([[x - 0.046, y - 0.002, half * s], [x - 0.048, y - 0.002, (half + 0.014) * s]], 0.021, STEEL, { k: 14 });
      g.tube([[x + 0.012, y - 0.004, (half - 0.16) * s], [x + 0.05, y - 0.012, (half - 0.1) * s], [x + 0.022, y - 0.014, (half - 0.005) * s]], 0.0058, STEEL, { k: 8 });
    });
  }
  function caliper(g, c, z) { g.loft([[c[0] - 0.035, c[1] - 0.03, 0.02, 0.022, z], [c[0] + 0.02, c[1] + 0.035, 0.02, 0.022, z]], GOLD, { n: 4 }); }

  // ---------- Tiga jenis motor ----------
  const MATT = mat('#17181F', 0.58), DARK = mat('#0C0D12', 0.72), TRIM = mat('#23252F', 0.36), FROST = mat('#E9EDF5', 0.18, 0.2);
  const MODELS = {
    /** Skutik sport bergaya Aerox Alpha: garis bodi diukur dari foto samping, tanpa logo merek. */
    aerox() {
      const b = new Mesh(), f = new Mesh(), DY = -0.057, F = [0.665, 0.326 + DY], B = [-0.625, 0.335 + DY], R = 0.27;
      // Rangka dalam supaya celah antarpanel tidak tembus pandang
      b.loft([[0.3, 0.36, 0.13, 0.1], [0.2, 0.41, 0.152, 0.14], [0.02, 0.43, 0.148, 0.14], [-0.12, 0.52, 0.13, 0.12], [-0.3, 0.64, 0.13, 0.085], [-0.48, 0.76, 0.125, 0.055], [-0.66, 0.85, 0.08, 0.035]], DARK, { n: 3.4 });
      b.loft([[0.27, 0.48, 0.13, 0.05], [0.33, 0.66, 0.14, 0.06], [0.36, 0.8, 0.125, 0.07], [0.4, 0.9, 0.07, 0.06]], DARK, { n: 3 });
      b.loft([[0.4, 0.8, 0.1, 0.08], [0.52, 0.8, 0.1, 0.085], [0.62, 0.77, 0.07, 0.05]], DARK, { n: 2.6 });
      const both = (fn) => twin([b, f], fn);
      const front = [[0.695, 0.735, 0.07], [0.712, 0.7, 0.052], [0.64, 0.655, 0.112], [0.56, 0.6, 0.14], [0.49, 0.545, 0.155], [0.445, 0.49, 0.162], [0.42, 0.42, 0.166], [0.412, 0.35, 0.165]];
      both((s) => {
        const p = (o, i, m, x) => b.panel(o, i, m, Object.assign({ s }, x));
        // Tameng depan
        const cowl = p([[0.338, 0.768, 0.166], [0.365, 0.787, 0.168], [0.45, 0.792, 0.166], [0.55, 0.803, 0.148], [0.628, 0.777, 0.118]].concat(front, [[0.385, 0.36, 0.176], [0.35, 0.44, 0.186], [0.318, 0.52, 0.19], [0.352, 0.6, 0.198], [0.388, 0.7, 0.194], [0.365, 0.742, 0.18]]), [[0.45, 0.7, 0.193], [0.42, 0.56, 0.196], [0.55, 0.72, 0.163], [0.53, 0.65, 0.17], [0.4, 0.46, 0.186]], PAINT);
        p([[0.35, 0.768], [0.372, 0.783], [0.45, 0.788], [0.552, 0.799], [0.632, 0.771], [0.552, 0.79], [0.45, 0.777], [0.385, 0.768], [0.362, 0.757]].map((q) => q.concat(0)), 0, ACCENT, { on: cowl, lift: 0.0022, w: 0.001, t: 0 });
        p([[0.478, 0.742], [0.5, 0.744], [0.54, 0.727], [0.557, 0.709], [0.545, 0.702], [0.502, 0.713]].map((q) => q.concat(0)), 0, STEEL, { on: cowl, lift: 0.003, w: 0.002, t: 0 });
        p([[0.488, 0.737], [0.502, 0.738], [0.536, 0.723], [0.547, 0.711], [0.505, 0.718]].map((q) => q.concat(0)), 0, GLOSS, { on: cowl, lift: 0.0052, w: 0.001, t: 0 });
        // Hidung atas dan panel hitam di bawahnya
        const nose = p([[0.285, 0.955, 0.086], [0.34, 0.977, 0.078], [0.42, 0.966, 0.084], [0.5, 0.927, 0.089], [0.545, 0.898, 0.093], [0.6, 0.838, 0.118], [0.65, 0.784, 0.112], [0.628, 0.777, 0.118], [0.55, 0.803, 0.146], [0.49, 0.803, 0.15], [0.4, 0.86, 0.137], [0.31, 0.91, 0.116]], [[0.45, 0.9, 0.117], [0.54, 0.85, 0.13]], PAINT);
        p([[0.35, 0.972], [0.42, 0.961], [0.5, 0.921], [0.55, 0.89], [0.505, 0.912], [0.42, 0.948], [0.365, 0.964]].map((q) => q.concat(0)), 0, ACCENT, { on: nose, lift: 0.0022, w: 0.001, t: 0 });
        p([[0.212, 0.91, 0.1], [0.235, 0.925, 0.098], [0.285, 0.953, 0.088], [0.31, 0.907, 0.112], [0.4, 0.857, 0.132], [0.488, 0.8, 0.148], [0.45, 0.789, 0.158], [0.365, 0.784, 0.163], [0.335, 0.764, 0.16], [0.3, 0.8, 0.148], [0.25, 0.855, 0.128]], [[0.33, 0.84, 0.143]], MATT);
        // Lampu depan
        p([[0.545, 0.896, 0.088], [0.6, 0.876, 0.084], [0.66, 0.823, 0.07], [0.7, 0.789, 0.046], [0.735, 0.764, 0.016], [0.7, 0.764, 0.062], [0.652, 0.784, 0.106], [0.602, 0.836, 0.112]], [[0.65, 0.81, 0.09]], GLOSS, { w: 0.003 });
        b.tube([[0.552, 0.895, 0.093 * s], [0.605, 0.873, 0.09 * s], [0.665, 0.819, 0.076 * s], [0.704, 0.786, 0.051 * s], [0.735, 0.766, 0.02 * s]], [0.0025, 0.005, 0.0055, 0.005, 0.003], LAMP, { k: 8 });
        b.ell([0.655, 0.806, 0.094 * s], [0.017, 0.013, 0.013], LAMP, -0.7); b.ell([0.688, 0.781, 0.07 * s], [0.016, 0.012, 0.014], LAMP, -0.6);
        b.tube([[0.61, 0.838, 0.112 * s], [0.655, 0.788, 0.108 * s]], 0.0035, AMBER, { k: 6 });
        // Paruh dan sirip di bawah lampu
        p([[0.65, 0.78, 0.106], [0.7, 0.762, 0.058], [0.738, 0.757, 0.014], [0.722, 0.73, 0.04], [0.713, 0.703, 0.05], [0.694, 0.734, 0.07]], 0, TRIM, { w: 0.003 });
        // Kisi hitam di belakang tameng dan garis segitiganya
        p([[0.336, 0.76, 0.158], [0.362, 0.738, 0.17], [0.385, 0.7, 0.183], [0.348, 0.6, 0.186], [0.314, 0.527, 0.18], [0.288, 0.532, 0.178], [0.238, 0.59, 0.172], [0.275, 0.645, 0.166], [0.31, 0.685, 0.16], [0.326, 0.725, 0.154]], 0, MATT);
        for (let k = 0; k < 4; k++) b.tube([[0.282 + k * 0.012, 0.588 + k * 0.032, 0.176 * s], [0.334 + k * 0.01, 0.603 + k * 0.032, 0.184 * s]], 0.0042, DARK, { k: 6 });
        const spine = p([[-0.25, 0.722, 0.166], [-0.15, 0.69, 0.16], [0, 0.65, 0.142], [0.06, 0.634, 0.134], [0.12, 0.647, 0.13], [0.2, 0.672, 0.134], [0.3, 0.712, 0.146], [0.325, 0.728, 0.15], [0.308, 0.688, 0.162], [0.225, 0.588, 0.178], [0.288, 0.527, 0.184], [0.21, 0.528, 0.188], [0.195, 0.547, 0.185], [0.17, 0.553, 0.184], [0.02, 0.602, 0.178], [-0.02, 0.606, 0.177], [-0.06, 0.616, 0.176], [-0.15, 0.656, 0.172]], [[0.12, 0.6, 0.166]], PAINT);
        p([[0.306, 0.68], [0.278, 0.655], [0.226, 0.588], [0.286, 0.53], [0.296, 0.53], [0.244, 0.591], [0.284, 0.645]].map((q) => q.concat(0)), 0, ACCENT, { on: spine, lift: 0.0025, w: 0.0015, t: 0.004 });
        p([[-0.185, 0.685], [-0.1, 0.65], [-0.012, 0.617], [-0.055, 0.619], [-0.13, 0.65]].map((q) => q.concat(0)), 0, ACCENT, { on: spine, lift: 0.0022, w: 0.001, t: 0 });

        // Bodi bawah: bingkai, kantong samping, dan pijakan kaki
        const rangka = p([[0.02, 0.6, 0.182], [0.17, 0.55, 0.19], [0.195, 0.544, 0.191], [0.21, 0.524, 0.193], [0.3, 0.522, 0.19], [0.3, 0.503, 0.19], [0.15, 0.505, 0.193], [0.05, 0.476, 0.194], [0.018, 0.458, 0.194], [0.002, 0.42, 0.194], [0.01, 0.36, 0.194], [-0.03, 0.37, 0.19], [-0.1, 0.47, 0.182], [-0.132, 0.51, 0.176], [-0.115, 0.543, 0.176], [-0.01, 0.598, 0.18]], [[-0.04, 0.5, 0.194], [0.05, 0.54, 0.197]], MATT);
        p([[0.034, 0.585], [0.172, 0.541], [0.156, 0.536], [0.05, 0.566]].map((q) => q.concat(0)), 0, ACCENT, { on: rangka, lift: 0.0025, w: 0.001, t: 0 });
        p([[0.022, 0.456, 0.18], [0.052, 0.473, 0.18], [0.15, 0.502, 0.18], [0.3, 0.5, 0.176], [0.322, 0.4, 0.174], [0.342, 0.342, 0.17], [0.32, 0.308, 0.172], [0.2, 0.318, 0.182], [0.06, 0.344, 0.182], [0.014, 0.362, 0.182], [0.006, 0.42, 0.181]], [[0.16, 0.42, 0.193], [0.24, 0.37, 0.184]], TRIM, { w: 0.006 });
        b.tube([[0.07, 0.462, 0.189 * s], [0.17, 0.432, 0.194 * s], [0.25, 0.385, 0.186 * s], [0.27, 0.335, 0.177 * s]], 0.003, DARK, { k: 6 });
        p([[0.302, 0.503, 0.188], [0.32, 0.512, 0.188], [0.35, 0.44, 0.183], [0.385, 0.36, 0.174], [0.41, 0.348, 0.166], [0.402, 0.24, 0.145], [0.33, 0.224, 0.14], [0.1, 0.222, 0.142], [0.05, 0.24, 0.15], [0, 0.3, 0.172], [-0.1, 0.325, 0.168], [-0.155, 0.41, 0.164], [-0.19, 0.465, 0.158], [-0.15, 0.457, 0.168], [-0.1, 0.432, 0.18], [-0.03, 0.372, 0.198], [0.01, 0.354, 0.203], [0.06, 0.338, 0.205], [0.2, 0.312, 0.203], [0.32, 0.302, 0.193], [0.348, 0.338, 0.186], [0.328, 0.4, 0.186]], [[0.15, 0.285, 0.196], [0.2, 0.25, 0.165]], MATT);
        // Penutup rangka belakang, sisipan, dan tuas pijakan
        const rear = p([[-0.69, 0.862, 0.09], [-0.6, 0.828, 0.128], [-0.5, 0.798, 0.15], [-0.385, 0.763, 0.163], [-0.32, 0.745, 0.165], [-0.25, 0.719, 0.165], [-0.15, 0.653, 0.171], [-0.06, 0.613, 0.175], [-0.012, 0.6, 0.177], [-0.118, 0.545, 0.174], [-0.134, 0.51, 0.172], [-0.165, 0.46, 0.16], [-0.22, 0.495, 0.156], [-0.3, 0.52, 0.152], [-0.34, 0.54, 0.15], [-0.4, 0.6, 0.147], [-0.47, 0.66, 0.14], [-0.53, 0.7, 0.13], [-0.6, 0.705, 0.115], [-0.7, 0.755, 0.082], [-0.76, 0.81, 0.055]], [[-0.3, 0.65, 0.172], [-0.45, 0.73, 0.155], [-0.6, 0.77, 0.128]], MATT);
        p([[-0.2, 0.682], [-0.214, 0.655], [-0.145, 0.562], [-0.12, 0.555], [-0.066, 0.582], [-0.064, 0.603], [-0.15, 0.644]].map((q) => q.concat(0)), 0, TRIM, { on: rear, lift: 0.004, w: 0.005, t: 0.01 });
        b.tube([[-0.37, 0.752, 0.17 * s], [-0.28, 0.655, 0.177 * s], [-0.17, 0.53, 0.178 * s]], 0.0045, DARK, { k: 6 });
        b.loft([[-0.265, 0.578, 0.007, 0.009, 0.183 * s], [-0.22, 0.543, 0.009, 0.014, 0.187 * s], [-0.17, 0.502, 0.009, 0.013, 0.186 * s]], STEEL, { n: 3 });
        // Buntut
        const tail = p([[-0.785, 0.937, 0.042], [-0.72, 0.94, 0.08], [-0.66, 0.935, 0.112], [-0.6, 0.914, 0.137], [-0.5, 0.884, 0.158], [-0.43, 0.845, 0.169], [-0.375, 0.8, 0.172], [-0.36, 0.767, 0.17], [-0.385, 0.766, 0.168], [-0.5, 0.802, 0.156], [-0.6, 0.832, 0.133], [-0.69, 0.866, 0.095], [-0.735, 0.895, 0.068]], [[-0.55, 0.862, 0.155]], PAINT);
        p([[-0.63, 0.912], [-0.51, 0.876], [-0.45, 0.83], [-0.52, 0.86], [-0.59, 0.893]].map((q) => q.concat(0)), 0, ACCENT, { on: tail, lift: 0.0022, w: 0.001, t: 0 });
        b.tube([[-0.787, 0.93, 0.045 * s], [-0.738, 0.893, 0.072 * s], [-0.695, 0.863, 0.096 * s]], [0.007, 0.009, 0.006], TAIL, { k: 10 });
        // Sisi jok
        p([[-0.64, 0.938, 0.103], [-0.52, 0.93, 0.137], [-0.43, 0.915, 0.152], [-0.385, 0.866, 0.157], [-0.34, 0.822, 0.157], [-0.2, 0.808, 0.147], [-0.05, 0.812, 0.127], [0.03, 0.757, 0.097], [0.073, 0.7, 0.064], [0.066, 0.668, 0.066], [0, 0.652, 0.124], [-0.1, 0.678, 0.15], [-0.25, 0.727, 0.164], [-0.36, 0.775, 0.169], [-0.43, 0.846, 0.166], [-0.5, 0.886, 0.154], [-0.6, 0.916, 0.132]], [[-0.1, 0.74, 0.153], [-0.25, 0.77, 0.166]], SEAT, { w: 0.003 });
        b.tube([[-0.64, 0.939, 0.104 * s], [-0.52, 0.932, 0.138 * s], [-0.43, 0.916, 0.153 * s], [-0.385, 0.867, 0.158 * s], [-0.34, 0.823, 0.158 * s], [-0.2, 0.809, 0.148 * s], [-0.05, 0.813, 0.128 * s], [0.03, 0.758, 0.098 * s], [0.074, 0.7, 0.065 * s]], 0.0024, ACCENT, { k: 6, s: 6 });
      });
      // Permukaan yang menyambung kiri dan kanan
      b.bridge([[0.25, 0.94], [0.3, 0.975], [0.36, 0.992], [0.43, 0.998], [0.53, 0.978], [0.6, 0.923], [0.66, 0.862], [0.705, 0.812], [0.744, 0.764]], [[0.235, 0.925, 0.098], [0.285, 0.954, 0.086], [0.34, 0.976, 0.078], [0.42, 0.966, 0.084], [0.5, 0.927, 0.089], [0.6, 0.878, 0.084], [0.66, 0.825, 0.07], [0.7, 0.791, 0.046], [0.736, 0.765, 0.014]], PAINT, { p: 1.9 });
      b.bridge([[0.262, 0.94], [0.235, 0.9], [0.262, 0.845], [0.305, 0.79], [0.335, 0.745]], [[0.235, 0.924, 0.098], [0.212, 0.909, 0.1], [0.25, 0.854, 0.128], [0.3, 0.799, 0.148], [0.336, 0.763, 0.16]], MATT, { p: 3 });
      b.bridge([[0.742, 0.758], [0.728, 0.735], [0.69, 0.7], [0.62, 0.68], [0.54, 0.62], [0.46, 0.55], [0.4, 0.47], [0.37, 0.41], [0.362, 0.34]], [[0.736, 0.757, 0.014], [0.712, 0.7, 0.052], [0.68, 0.68, 0.085], [0.64, 0.655, 0.112], [0.56, 0.6, 0.14], [0.49, 0.545, 0.154], [0.445, 0.49, 0.161], [0.42, 0.42, 0.165], [0.412, 0.35, 0.164]], MATT, { p: 4 });
      for (let k = 0; k < 6; k++) b.tube([[0.392 - k * 0.004, 0.52 - k * 0.028, -0.095], [0.392 - k * 0.004, 0.52 - k * 0.028, 0.095]], 0.004, IRON, { k: 6 });
      b.bridge([[0.03, 0.665], [0.1, 0.658], [0.18, 0.68], [0.26, 0.71], [0.345, 0.76]], [[0.05, 0.636, 0.134], [0.12, 0.648, 0.13], [0.2, 0.673, 0.134], [0.3, 0.713, 0.146], [0.332, 0.745, 0.152]], MATT, { p: 2.6 });
      b.bridge([[-0.668, 0.95], [-0.54, 0.95], [-0.43, 0.94], [-0.362, 0.89], [-0.29, 0.857], [-0.18, 0.842], [-0.04, 0.832], [0.045, 0.77], [0.09, 0.7], [0.08, 0.665]], [[-0.64, 0.938, 0.103], [-0.52, 0.93, 0.137], [-0.43, 0.915, 0.152], [-0.385, 0.866, 0.157], [-0.34, 0.822, 0.157], [-0.2, 0.808, 0.147], [-0.05, 0.812, 0.127], [0.03, 0.757, 0.097], [0.073, 0.7, 0.064], [0.066, 0.668, 0.064]], SEAT, { p: 2.4 });
      b.bridge([[-0.8, 0.94], [-0.73, 0.95], [-0.64, 0.948]], [[-0.785, 0.937, 0.042], [-0.72, 0.94, 0.08], [-0.63, 0.926, 0.124]], PAINT, { p: 2 });
      b.bridge([[-0.806, 0.937], [-0.775, 0.9], [-0.725, 0.868]], [[-0.787, 0.935, 0.042], [-0.74, 0.895, 0.068], [-0.694, 0.864, 0.095]], TAIL, { p: 2 });
      b.bridge([[-0.76, 0.86], [-0.72, 0.8], [-0.62, 0.73], [-0.5, 0.71]], [[-0.7, 0.866, 0.085], [-0.7, 0.757, 0.082], [-0.6, 0.706, 0.114], [-0.5, 0.685, 0.133]], DARK, { p: 3 });
      b.loft([[0.4, 0.25, 0.1, 0.02], [0.2, 0.24, 0.115, 0.018], [0.05, 0.255, 0.12, 0.02]], DARK, { n: 5 });
      // Dudukan pelat, lampu sein, dan spatbor belakang
      b.loft([[-0.68, 0.8, 0.07, 0.02], [-0.76, 0.79, 0.055, 0.018], [-0.81, 0.77, 0.045, 0.016]], MATT, { n: 4 });
      b.loft([[-0.72, 0.755, 0.05, 0.02], [-0.8, 0.65, 0.075, 0.011], [-0.88, 0.55, 0.085, 0.009], [-0.975, 0.43, 0.07, 0.006]], MATT, { n: 6 });
      b.ell([-0.955, 0.475, 0], [0.008, 0.016, 0.03], TAIL, 0.6);
      both((s) => { b.tube([[-0.77, 0.785, 0.03 * s], [-0.785, 0.79, 0.1 * s]], 0.006, MATT, { k: 8 }); b.loft([[-0.8, 0.786, 0.018, 0.007, 0.118 * s], [-0.77, 0.793, 0.024, 0.01, 0.116 * s]], AMBER, { n: 3 }); b.loft([[-0.768, 0.793, 0.022, 0.0095, 0.116 * s], [-0.752, 0.797, 0.014, 0.006, 0.112 * s]], MATT, { n: 3 }); });
      b.fender([B[0], 0.335, 0], 0.305, 0.08, 62, 166, MATT);
      // Sisi kiri: rumah CVT dan saringan udara
      b.loft([[-0.2, 0.34, 0.05, 0.08, -0.13], [-0.4, 0.33, 0.05, 0.08, -0.135], [-0.62, 0.335, 0.045, 0.07, -0.13]], IRON, { n: 4 });
      b.panel([[-0.57, 0.422, 0.186], [-0.5, 0.402, 0.196], [-0.36, 0.41, 0.2], [-0.3, 0.44, 0.198], [-0.24, 0.438, 0.194], [-0.203, 0.39, 0.188], [-0.196, 0.32, 0.186], [-0.225, 0.268, 0.184], [-0.29, 0.248, 0.186], [-0.5, 0.238, 0.186], [-0.57, 0.248, 0.182], [-0.64, 0.288, 0.176], [-0.657, 0.345, 0.176], [-0.625, 0.4, 0.18]], [[-0.4, 0.33, 0.212], [-0.28, 0.345, 0.212], [-0.57, 0.335, 0.198]], MATT, { s: -1, t: 0.07, w: 0.01 });
      b.disc([-0.565, 0.336, -0.204], 0.078, 0.012, TRIM, 40); b.disc([-0.565, 0.336, -0.214], 0.058, 0.006, MATT, 40);
      b.disc([-0.285, 0.345, -0.21], 0.07, 0.008, TRIM, 40); b.disc([-0.44, 0.325, -0.214], 0.011, 0.005, STEEL, 16);
      b.panel([[-0.79, 0.438, 0.17], [-0.7, 0.512, 0.182], [-0.62, 0.548, 0.188], [-0.54, 0.558, 0.19], [-0.45, 0.54, 0.186], [-0.36, 0.48, 0.18], [-0.305, 0.425, 0.176], [-0.36, 0.418, 0.184], [-0.5, 0.428, 0.192], [-0.6, 0.44, 0.188], [-0.68, 0.405, 0.178], [-0.72, 0.4, 0.174]], [[-0.55, 0.5, 0.212]], MATT, { s: -1, t: 0.09, w: 0.008 });
      b.tube([[-0.76, 0.45, -0.18], [-0.66, 0.5, -0.203], [-0.54, 0.515, -0.21], [-0.44, 0.49, -0.202], [-0.35, 0.435, -0.187]], 0.0035, TRIM, { k: 6 });
      b.tube([[-0.5, 0.235, -0.15], [-0.42, 0.205, -0.165], [-0.3, 0.215, -0.16]], 0.009, IRON, { k: 8 });
      // Sisi kanan: mesin, penutup radiator, dan knalpot
      b.loft([[0.0, 0.33, 0.1, 0.07, 0.02], [-0.16, 0.34, 0.12, 0.09, 0.03], [-0.34, 0.34, 0.1, 0.08, 0.05]], IRON, { n: 4 });
      for (let k = 0; k < 6; k++) b.loft([[-0.14 + k * 0.022, 0.37, 0.085, 0.07, 0.03], [-0.133 + k * 0.022, 0.37, 0.085, 0.07, 0.03]], STEEL, { n: 7, s: 1, round: 0.1 });
      b.panel([[-0.36, 0.45, 0.165], [-0.3, 0.468, 0.17], [-0.21, 0.452, 0.17], [-0.17, 0.39, 0.168], [-0.18, 0.31, 0.166], [-0.23, 0.265, 0.162], [-0.33, 0.27, 0.16], [-0.385, 0.33, 0.158], [-0.39, 0.4, 0.16]], [[-0.275, 0.365, 0.186]], MATT, { t: 0.07, w: 0.008 });
      b.panel([[-0.325, 0.42, 0.183], [-0.235, 0.42, 0.183], [-0.205, 0.36, 0.182], [-0.24, 0.302, 0.18], [-0.32, 0.302, 0.179], [-0.35, 0.36, 0.18]], [[-0.275, 0.362, 0.19]], DARK, { w: 0.003, t: 0.01 });
      for (let k = 0; k < 5; k++) b.tube([[-0.335 + Math.abs(k - 2) * 0.007, 0.318 + k * 0.022, 0.189], [-0.278, 0.33 + k * 0.022, 0.198], [-0.218 - Math.abs(k - 2) * 0.007, 0.318 + k * 0.022, 0.191]], 0.0055, TRIM, { k: 6 });
      b.tube([[-0.04, 0.29, 0.04], [-0.06, 0.225, 0.08], [-0.2, 0.2, 0.12], [-0.36, 0.24, 0.16]], 0.018, STEEL);
      b.loft([[-0.38, 0.235, 0.028, 0.035, 0.172], [-0.46, 0.27, 0.047, 0.062, 0.186], [-0.6, 0.345, 0.056, 0.078, 0.2], [-0.76, 0.425, 0.057, 0.08, 0.208], [-0.89, 0.49, 0.05, 0.072, 0.21]], MATT, { n: 3.6, round: 0.25 });
      b.panel([[-0.86, 0.545, 0.262], [-0.64, 0.43, 0.262], [-0.5, 0.35, 0.244], [-0.5, 0.31, 0.24], [-0.62, 0.35, 0.258], [-0.84, 0.46, 0.264]], [[-0.7, 0.42, 0.272]], TRIM, { t: 0.02, w: 0.005 });
      b.loft([[-0.885, 0.488, 0.044, 0.062, 0.21], [-0.912, 0.502, 0.042, 0.06, 0.21]], TRIM, { n: 3.6, round: 0.15 });
      b.tube([[-0.905, 0.525, 0.21], [-0.925, 0.535, 0.21]], 0.018, IRON); b.tube([[-0.9, 0.48, 0.21], [-0.922, 0.49, 0.21]], 0.016, IRON);
      // Suspensi bertabung
      both((s) => {
        spring(b, [-0.635, 0.52, 0.128 * s], [-0.578, 0.69, 0.128 * s], 0.027, 8, MATT);
        b.tube([[-0.665, 0.43, 0.128 * s], [-0.635, 0.52, 0.128 * s]], 0.014, IRON);
        b.loft([[-0.585, 0.68, 0.02, 0.022, 0.128 * s], [-0.66, 0.675, 0.02, 0.018, 0.13 * s]], STEEL, { n: 3 });
        b.tube([[-0.674, 0.58, 0.132 * s], [-0.668, 0.66, 0.132 * s]], 0.0215, GOLD, { k: 20 });
        b.tube([[-0.675, 0.57, 0.132 * s], [-0.674, 0.582, 0.132 * s]], 0.0235, MATT, { k: 20 });
        // Garpu depan, pelindung, dan spatbor
        f.tube([[0.535, 0.665, 0.082 * s], [0.6, 0.53, 0.082 * s]], 0.0155, STEEL, { k: 16 });
        f.tube([[0.592, 0.55, 0.082 * s], [0.698, 0.312, 0.082 * s]], [0.0215, 0.024], MATT, { k: 18 });
        f.disc([0.69, 0.326, 0.098 * s], 0.017, 0.008, STEEL, 20);
        f.panel([[0.602, 0.6, 0.083], [0.655, 0.59, 0.086], [0.708, 0.53, 0.092], [0.722, 0.44, 0.102], [0.705, 0.37, 0.11], [0.682, 0.38, 0.112], [0.65, 0.45, 0.108], [0.618, 0.52, 0.1]], [[0.665, 0.49, 0.106]], MATT, { s, t: 0.018 });
        f.disc([0.645, 0.51, 0.106 * s], 0.007, 0.004, STEEL, 14); f.disc([0.684, 0.43, 0.111 * s], 0.007, 0.004, STEEL, 14);
        f.panel([[0.6, 0.592, 0.086], [0.608, 0.61, 0.078], [0.66, 0.612, 0.07], [0.72, 0.606, 0.066], [0.775, 0.586, 0.06], [0.83, 0.552, 0.048], [0.886, 0.512, 0.016], [0.84, 0.518, 0.05], [0.79, 0.535, 0.069], [0.74, 0.541, 0.077], [0.71, 0.532, 0.084], [0.66, 0.56, 0.088]], 0, PAINT, { s, w: 0.003 });
        f.tube([[0.255, 1.075, 0.06 * s], [0.25, 1.07, 0.2 * s]], 0.0125, MATT, { k: 12 });
        f.loft([[0.262, 1.072, 0.02, 0.026, 0.16 * s], [0.238, 1.066, 0.02, 0.024, 0.16 * s]], MATT, { n: 3 });
        f.tube([[0.25, 1.07, 0.185 * s], [0.225, 1.066, 0.335 * s]], 0.0175, RUBBER, { k: 16 });
        f.tube([[0.224, 1.066, 0.335 * s], [0.221, 1.065, 0.352 * s]], 0.02, STEEL, { k: 16 });
        f.tube([[0.285, 1.068, 0.17 * s], [0.312, 1.058, 0.23 * s], [0.272, 1.052, 0.335 * s]], [0.0075, 0.0055, 0.0045], STEEL, { k: 8 });
        // Kaca spion bersudut
        f.tube([[0.272, 1.085, 0.165 * s], [0.28, 1.14, 0.175 * s], [0.262, 1.2, 0.225 * s], [0.255, 1.225, 0.262 * s]], 0.006, MATT, { k: 8 });
        const mirror = (x, k, m) => { const o = [[1.206, 0.222], [1.265, 0.226], [1.272, 0.29], [1.252, 0.338], [1.216, 0.33], [1.196, 0.27]], c = [1.236, 0.28]; f.surf([0, 0.72, 1, 1].map((q, i) => o.map((v) => [x + (i === 0 ? k : i === 1 ? k * 0.8 : i === 2 ? 0 : -0.012 * Math.sign(k)), c[0] + (v[0] - c[0]) * q, (c[1] + (v[1] - c[1]) * q) * s])), m, true); };
        mirror(0.262, 0.024, MATT); mirror(0.25, -0.002, FROST);
        // Batok stang
        f.panel([[0.198, 0.995, 0.088], [0.213, 0.942, 0.072], [0.29, 0.966, 0.078], [0.35, 0.987, 0.082], [0.42, 1.008, 0.074], [0.462, 1.032, 0.036], [0.41, 1.045, 0.09], [0.36, 1.075, 0.104], [0.325, 1.13, 0.084], [0.27, 1.1, 0.1], [0.235, 1.055, 0.108]], [[0.3, 1.03, 0.118]], MATT);
      });
      f.bridge([[0.615, 0.622], [0.67, 0.628], [0.725, 0.622], [0.78, 0.6], [0.837, 0.563], [0.89, 0.512]], [[0.608, 0.61, 0.078], [0.66, 0.612, 0.07], [0.72, 0.606, 0.066], [0.775, 0.586, 0.06], [0.83, 0.552, 0.048], [0.886, 0.512, 0.016]], PAINT, { p: 2 });
      f.fender([F[0], 0.326, 0], 0.29, 0.07, 100, 158, MATT, 0.05);
      f.bridge([[0.318, 1.21], [0.37, 1.165], [0.425, 1.1], [0.478, 1.03]], [[0.31, 1.178, 0.05], [0.332, 1.12, 0.09], [0.37, 1.065, 0.104], [0.45, 1.028, 0.066]], GLOSS, { p: 1.8 });
      f.bridge([[0.472, 1.026], [0.425, 1.0], [0.36, 0.98]], [[0.45, 1.026, 0.06], [0.41, 1.006, 0.076], [0.35, 0.987, 0.081]], MATT, { p: 2 });
      f.bridge([[0.314, 1.2], [0.3, 1.14], [0.25, 1.08], [0.205, 1.0], [0.225, 0.945]], [[0.306, 1.176, 0.05], [0.322, 1.13, 0.084], [0.262, 1.09, 0.1], [0.2, 0.995, 0.088], [0.213, 0.943, 0.072]], MATT, { p: 3 });
      f.loft([[0.268, 1.092, 0.062, 0.006], [0.3, 1.135, 0.06, 0.006]], GLOSS, { n: 5 }); f.loft([[0.268, 1.1, 0.03, 0.004], [0.288, 1.127, 0.03, 0.004]], mat('#5B8CFF', 0.3, 0, 0.7), { n: 5 });
      f.tube([[0.3, 0.98, 0], [0.42, 0.72, 0]], 0.03, IRON);
      caliper(f, [0.607, 0.375], 0.066);
      b.shift(DY); f.shift(DY);
      const A = (x, y, z) => [x, y + DY, z];
      const anchors = { oli_mesin: A(-0.12, 0.31, 0.17), busi: A(0.03, 0.43, 0.2), pendingin: A(-0.275, 0.365, 0.2), cvt: A(-0.36, 0.34, -0.22), oli_gardan: A(-0.565, 0.336, -0.22), filter_udara: A(-0.55, 0.5, -0.215), aki: A(0.14, 0.42, -0.19), throttle: A(-0.3, 0.62, -0.175), rem: A(0.66, 0.36, 0.1), ban: A(B[0] - 0.225, 0.36, 0.08), rantai: A(-0.42, 0.33, -0.22) };
      return { body: b, front: f, F, B, R, head: [0.4, 0.86], wf: wheel(0.267, 0.05, { tr: 0.046, discs: [0.062], blade: 1, discR: 0.115 }), wr: wheel(0.276, 0.066, { tr: 0.053, blade: 1, discs: [0.075], discR: 0.112 }), plate: [[0.75, 0.612, 0.2, 1, 1], [-0.9, 0.59 + DY, -0.65, -1, 0]], anchors };
    },
    matic() {
      const b = new Mesh(), f = new Mesh(), F = [0.655, 0.285], B = [-0.625, 0.285], R = 0.285;
      // Dek, tameng kaki, dan hidung
      b.loft([[-0.2, 0.36, 0.13, 0.05], [0, 0.335, 0.15, 0.045], [0.2, 0.34, 0.155, 0.045], [0.31, 0.39, 0.15, 0.045]], BLACK, { n: 4 });
      b.loft([[0.27, 0.36, 0.13, 0.03], [0.335, 0.46, 0.18, 0.035], [0.375, 0.6, 0.2, 0.045], [0.385, 0.74, 0.185, 0.055], [0.365, 0.87, 0.13, 0.05], [0.35, 0.93, 0.075, 0.035]], PAINT, { n: 3 });
      b.loft([[0.31, 0.5, 0.15, 0.02], [0.345, 0.66, 0.165, 0.022], [0.335, 0.8, 0.13, 0.022]], BLACK, { n: 3.5 });
      b.loft([[0.42, 0.6, 0.12, 0.03], [0.5, 0.645, 0.135, 0.045], [0.535, 0.72, 0.13, 0.055], [0.485, 0.83, 0.1, 0.05], [0.41, 0.915, 0.06, 0.035]], PAINT, { n: 2.6 });
      both((s) => {
        b.loft([[0.47, 0.6, 0.012, 0.03, 0.125 * s], [0.45, 0.72, 0.02, 0.05, 0.155 * s], [0.39, 0.86, 0.012, 0.035, 0.13 * s]], PAINT2, { n: 2.4 });
        b.ell([0.562, 0.765, 0.062 * s], [0.036, 0.03, 0.052], LAMP, -0.5);
        b.ell([0.515, 0.68, 0.125 * s], [0.034, 0.015, 0.026], AMBER, 0.2);
      });
      b.loft([[0.575, 0.725, 0.09, 0.006], [0.545, 0.8, 0.075, 0.006]], GLOSS, { n: 3 });
      // Badan belakang dan jok
      b.loft([[0.02, 0.45, 0.06, 0.06], [-0.1, 0.5, 0.125, 0.13], [-0.26, 0.555, 0.165, 0.165], [-0.45, 0.61, 0.175, 0.14], [-0.66, 0.68, 0.14, 0.105], [-0.84, 0.755, 0.075, 0.055], [-0.93, 0.79, 0.03, 0.025]], PAINT, { n: 2.7, t: -0.06 });
      b.loft([[-0.04, 0.4, 0.1, 0.05], [-0.25, 0.43, 0.14, 0.075], [-0.45, 0.5, 0.15, 0.06], [-0.62, 0.58, 0.1, 0.04]], BLACK, { n: 3 });
      both((s) => { b.loft([[-0.12, 0.5, 0.012, 0.022, 0.135 * s], [-0.35, 0.585, 0.014, 0.034, 0.172 * s], [-0.62, 0.675, 0.012, 0.024, 0.148 * s], [-0.83, 0.755, 0.006, 0.01, 0.078 * s]], PAINT2, { n: 2.4 }); b.ell([-0.83, 0.735, 0.075 * s], [0.045, 0.014, 0.014], AMBER, -0.4); });
      b.loft([[0.0, 0.665, 0.07, 0.025], [-0.1, 0.71, 0.115, 0.04], [-0.28, 0.735, 0.14, 0.045], [-0.42, 0.755, 0.145, 0.05], [-0.52, 0.795, 0.14, 0.05], [-0.7, 0.82, 0.115, 0.042], [-0.8, 0.825, 0.07, 0.03]], SEAT, { n: 3 });
      b.tube([[-0.58, 0.79, 0.13], [-0.8, 0.85, 0.12], [-0.92, 0.88, 0.05], [-0.92, 0.88, -0.05], [-0.8, 0.85, -0.12], [-0.58, 0.79, -0.13]], 0.014, IRON);
      b.ell([-0.915, 0.79, 0], [0.03, 0.028, 0.075], TAIL, -0.2);
      b.loft([[-0.82, 0.7, 0.06, 0.012], [-0.93, 0.58, 0.075, 0.01], [-0.985, 0.42, 0.075, 0.008]], BLACK, { n: 5 });
      // Mesin dan CVT di sisi kiri, knalpot di kanan
      b.loft([[0.0, 0.35, 0.04, 0.075, -0.115], [-0.2, 0.34, 0.05, 0.1, -0.135], [-0.42, 0.31, 0.048, 0.085, -0.135], [-0.64, 0.285, 0.045, 0.1, -0.13]], IRON, { n: 3 });
      b.disc([-0.1, 0.345, -0.18], 0.07, 0.014, BLACK, 36); b.disc([-0.6, 0.288, -0.172], 0.075, 0.012, BLACK, 36);
      b.loft([[-0.02, 0.36, 0.09, 0.08], [-0.24, 0.35, 0.1, 0.1], [-0.4, 0.34, 0.07, 0.07]], IRON, { n: 4 });
      for (let k = 0; k < 5; k++) b.loft([[0.0 + k * 0.022, 0.39, 0.075, 0.065], [0.008 + k * 0.022, 0.391, 0.075, 0.065]], STEEL, { n: 7, s: 1, round: 0.1 });
      b.tube([[0.03, 0.31, 0.05], [0.0, 0.215, 0.1], [-0.2, 0.2, 0.13], [-0.36, 0.25, 0.155]], 0.018, STEEL);
      b.loft([[-0.34, 0.25, 0.034, 0.036, 0.16], [-0.48, 0.3, 0.052, 0.062, 0.168], [-0.76, 0.385, 0.054, 0.062, 0.172], [-0.9, 0.43, 0.04, 0.046, 0.17]], BLACK, { n: 2.4 });
      b.loft([[-0.5, 0.325, 0.01, 0.038, 0.217], [-0.72, 0.39, 0.01, 0.038, 0.222]], STEEL, { n: 3 });
      b.tube([[-0.9, 0.43, 0.17], [-0.945, 0.443, 0.17]], 0.022, STEEL);
      spring(b, [-0.64, 0.34, -0.17], [-0.55, 0.6, -0.14], 0.028, 8, SPRING);
      b.fender([B[0], B[1], 0], R + 0.035, 0.07, 62, 168, BLACK);
      // Bagian yang ikut stang
      both((s) => f.tube([[F[0], F[1], 0.078 * s], [0.49, 0.6, 0.07 * s]], [0.022, 0.02], IRON));
      f.fender([F[0], F[1], 0], R + 0.034, 0.075, 18, 158, PAINT, 0.05);
      both((s) => f.loft([[F[0], F[1] + 0.05, 0.008, 0.03, 0.083 * s], [F[0] - 0.05, F[1] + 0.22, 0.008, 0.055, 0.079 * s]], PAINT, { n: 3 }));
      f.ell([0.375, 0.985, 0], [0.085, 0.05, 0.15], PAINT, -0.35); f.ell([0.335, 1.01, 0], [0.05, 0.03, 0.095], GLOSS, -0.6);
      bars(f, 0.355, 0.985, 0.335); mirrors(f, 0.37, 1.0, 0.17);
      caliper(f, [F[0] - 0.085, F[1] + 0.06], 0.062);
      const anchors = { oli_mesin: [-0.02, 0.4, 0.17], busi: [0.09, 0.42, 0.1], pendingin: [-0.22, 0.4, 0.16], cvt: [-0.34, 0.34, -0.2], oli_gardan: [-0.62, 0.3, -0.2], filter_udara: [-0.48, 0.44, -0.17], aki: [0.1, 0.38, -0.17], throttle: [-0.12, 0.56, -0.16], rem: [F[0], F[1] + 0.02, 0.1], ban: [B[0] - 0.24, B[1] + 0.03, 0.07], rantai: [-0.4, 0.3, -0.2] };
      return { body: b, front: f, F, B, R, head: [0.36, 0.95], wf: wheel(R, 0.045, { tr: 0.045, discs: [0.062], n: 5, discR: 0.1 }), wr: wheel(R, 0.052, { tr: 0.05, n: 5 }), plate: [[0.585, 0.655, 0.35, 1, 1], [-0.985, 0.49, -0.2, -1, 0]], anchors };
    },
    bebek() {
      const b = new Mesh(), f = new Mesh(), F = [0.635, 0.295], B = [-0.6, 0.295], R = 0.295;
      // Tulang punggung dan sayap
      b.loft([[0.4, 0.86, 0.05, 0.05], [0.28, 0.72, 0.065, 0.065], [0.1, 0.59, 0.07, 0.06], [-0.1, 0.56, 0.08, 0.07]], PAINT, { n: 2.8 });
      b.loft([[0.42, 0.87, 0.11, 0.03], [0.425, 0.76, 0.175, 0.04], [0.375, 0.62, 0.205, 0.035], [0.29, 0.48, 0.19, 0.028], [0.2, 0.37, 0.13, 0.018]], PAINT, { n: 3 });
      b.loft([[0.365, 0.76, 0.13, 0.018], [0.325, 0.62, 0.165, 0.018], [0.24, 0.49, 0.15, 0.016]], BLACK, { n: 3 });
      both((s) => { b.loft([[0.44, 0.78, 0.01, 0.03, 0.15 * s], [0.4, 0.64, 0.012, 0.045, 0.188 * s], [0.31, 0.5, 0.01, 0.03, 0.178 * s]], PAINT2, { n: 2.4 }); b.ell([0.465, 0.8, 0.105 * s], [0.02, 0.026, 0.036], AMBER, 0.1); });
      b.loft([[0.45, 0.66, 0.07, 0.025], [0.482, 0.74, 0.08, 0.03], [0.45, 0.86, 0.06, 0.028]], PAINT, { n: 2.6 });
      // Badan belakang, jok, behel
      b.loft([[0.04, 0.56, 0.05, 0.06], [-0.12, 0.61, 0.105, 0.105], [-0.32, 0.655, 0.13, 0.1], [-0.54, 0.7, 0.115, 0.08], [-0.76, 0.76, 0.075, 0.05], [-0.89, 0.8, 0.03, 0.025]], PAINT, { n: 2.6 });
      both((s) => { b.loft([[-0.14, 0.58, 0.01, 0.025, 0.107 * s], [-0.38, 0.65, 0.012, 0.036, 0.128 * s], [-0.7, 0.735, 0.01, 0.018, 0.09 * s]], PAINT2, { n: 2.4 }); b.ell([-0.8, 0.74, 0.085 * s], [0.03, 0.018, 0.024], AMBER, -0.3); });
      b.loft([[0.03, 0.7, 0.06, 0.025], [-0.08, 0.735, 0.1, 0.038], [-0.28, 0.76, 0.125, 0.042], [-0.5, 0.79, 0.12, 0.042], [-0.7, 0.82, 0.095, 0.035], [-0.77, 0.825, 0.06, 0.026]], SEAT, { n: 3 });
      b.tube([[-0.5, 0.78, 0.125], [-0.74, 0.83, 0.12], [-0.88, 0.86, 0.06], [-0.88, 0.86, -0.06], [-0.74, 0.83, -0.12], [-0.5, 0.78, -0.125]], 0.012, STEEL);
      b.ell([-0.885, 0.78, 0], [0.03, 0.03, 0.062], TAIL, -0.2);
      b.loft([[-0.86, 0.75, 0.05, 0.01], [-0.89, 0.66, 0.06, 0.009], [-0.915, 0.57, 0.06, 0.008]], BLACK, { n: 5 });
      b.fender([B[0], B[1], 0], R + 0.05, 0.06, 40, 172, BLACK, 0.045);
      // Mesin tidur, rantai kiri, knalpot kanan
      b.loft([[0.03, 0.37, 0.1, 0.095], [-0.12, 0.36, 0.115, 0.11], [-0.26, 0.37, 0.08, 0.075]], IRON, { n: 3.4 });
      for (let k = 0; k < 7; k++) b.loft([[0.055 + k * 0.022, 0.392 + k * 0.004, 0.068, 0.062], [0.063 + k * 0.022, 0.393 + k * 0.004, 0.068, 0.062]], STEEL, { n: 7, s: 1, round: 0.1 });
      b.loft([[0.21, 0.42, 0.055, 0.05], [0.25, 0.428, 0.045, 0.042]], IRON, { n: 4 });
      b.disc([-0.08, 0.36, 0.115], 0.088, 0.016, STEEL, 40); b.disc([-0.08, 0.36, 0.135], 0.045, 0.006, IRON, 32); b.disc([-0.08, 0.36, -0.11], 0.08, 0.016, IRON, 40);
      b.tube([[0.2, 0.36, 0.04], [0.2, 0.25, 0.08], [0.05, 0.2, 0.115], [-0.25, 0.215, 0.135], [-0.42, 0.27, 0.145]], 0.016, STEEL);
      b.loft([[-0.38, 0.265, 0.024, 0.026, 0.147], [-0.5, 0.3, 0.04, 0.044, 0.152], [-0.84, 0.4, 0.043, 0.047, 0.156], [-0.98, 0.44, 0.03, 0.032, 0.156]], STEEL, { n: 2.2 });
      both((s) => { b.tube([[-0.18, 0.37, 0.09 * s], [B[0], B[1], 0.092 * s]], 0.018, IRON); spring(b, [B[0] + 0.02, B[1] + 0.03, 0.115 * s], [-0.5, 0.66, 0.112 * s], 0.026, 9, STEEL); });
      b.loft([[-0.1, 0.375, 0.012, 0.045, -0.128], [-0.36, 0.35, 0.012, 0.04, -0.128], [-0.6, 0.32, 0.012, 0.05, -0.126]], BLACK, { n: 3 });
      both((s) => b.tube([[-0.02, 0.28, 0.08 * s], [0.0, 0.275, 0.2 * s]], 0.015, RUBBER));
      // Bagian yang ikut stang
      both((s) => f.tube([[F[0], F[1], 0.075 * s], [0.455, 0.72, 0.065 * s]], [0.021, 0.018], STEEL));
      f.fender([F[0], F[1], 0], R + 0.038, 0.066, 12, 168, PAINT, 0.05);
      f.ell([0.4, 0.985, 0], [0.09, 0.062, 0.115], PAINT, 0.1); f.ell([0.465, 0.985, 0], [0.036, 0.048, 0.08], LAMP, 0.1); f.ell([0.35, 1.02, 0], [0.045, 0.028, 0.08], GLOSS, -0.5);
      bars(f, 0.37, 0.985, 0.33); mirrors(f, 0.375, 1.0, 0.15);
      caliper(f, [F[0] - 0.085, F[1] + 0.06], 0.058);
      const anchors = { oli_mesin: [-0.08, 0.36, 0.17], busi: [0.27, 0.44, 0.05], pendingin: [0.2, 0.44, 0.09], rantai: [-0.36, 0.35, -0.16], oli_gardan: [-0.6, 0.3, -0.14], cvt: [-0.1, 0.36, -0.15], filter_udara: [0.16, 0.62, 0.1], aki: [-0.3, 0.64, -0.15], throttle: [0.12, 0.52, -0.09], rem: [F[0], F[1] + 0.02, 0.1], ban: [B[0] - 0.25, B[1] + 0.03, 0.06] };
      return { body: b, front: f, F, B, R, head: [0.4, 0.93], wf: wheel(R, 0.036, { tr: 0.038, spokes: 1, rim: STEEL, discs: [0.058], discR: 0.1 }), wr: wheel(R, 0.04, { tr: 0.041, spokes: 1, rim: STEEL }), plate: [[0.527, 0.7, 0.12, 1, 1], [-0.916, 0.625, -0.28, -1, 0]], anchors };
    },
    /** Superbike bergaya Ninja H2: garis bodi diukur dari foto samping, tanpa logo merek. */
    sport() {
      const b = new Mesh(), f = new Mesh(), F = [0.677, 0.279], B = [-0.677, 0.291], R = 0.285;
      const SILVER = mat('#C3C8D2', 0.34, 0.92), ENGINE = mat('#3B3E49', 0.42, 0.65), COVER = mat('#24262E', 0.4, 0.3), TITAN = mat('#C09F6C', 0.26, 1), COPPER = mat('#C8743A', 0.32, 0.9), SMOKE = mat('#33405E', 0.05, 0.35), FRAME = { c: [-1, 1, 2], r: 0.22, m: 0.25, e: 0 };
      const flat = (pts) => pts.map((q) => q.concat(0));
      // Isi gelap supaya celah antarpanel tidak tembus pandang
      b.loft([[0.4, 0.74, 0.08, 0.05], [0.2, 0.78, 0.095, 0.075], [0, 0.76, 0.09, 0.07], [-0.2, 0.7, 0.085, 0.045], [-0.4, 0.75, 0.08, 0.03]], DARK, { n: 3 });
      b.loft([[0.46, 0.76, 0.1, 0.05], [0.6, 0.79, 0.1, 0.06], [0.72, 0.78, 0.07, 0.045], [0.79, 0.76, 0.035, 0.02]], DARK, { n: 2.8 });
      b.loft([[-0.36, 0.74, 0.08, 0.035], [-0.5, 0.82, 0.075, 0.05], [-0.6, 0.89, 0.06, 0.035], [-0.68, 0.94, 0.04, 0.018]], DARK, { n: 2.8 });
      const both = (fn) => twin([b, f], fn);
      both((s) => {
        const p = (o, i, m, x) => b.panel(o, i, m, Object.assign({ s }, x));
        // Fairing samping
        const sisi = p([[0.27, 0.659, 0.15], [0.37, 0.719, 0.172], [0.446, 0.724, 0.18], [0.571, 0.767, 0.166], [0.671, 0.754, 0.138], [0.761, 0.704, 0.1], [0.746, 0.679, 0.106], [0.671, 0.619, 0.136], [0.601, 0.56, 0.158], [0.561, 0.53, 0.166], [0.501, 0.465, 0.17], [0.456, 0.41, 0.164], [0.426, 0.349, 0.15], [0.365, 0.287, 0.126], [0.35, 0.319, 0.132], [0.345, 0.409, 0.15], [0.35, 0.51, 0.162], [0.38, 0.565, 0.168], [0.405, 0.61, 0.174], [0.33, 0.64, 0.163]], [[0.5, 0.67, 0.196], [0.46, 0.56, 0.182], [0.62, 0.69, 0.16]], PAINT, { t: 0.03 });
        p(flat([[0.292, 0.662], [0.37, 0.685], [0.47, 0.69], [0.6, 0.668], [0.672, 0.63], [0.655, 0.612], [0.58, 0.635], [0.47, 0.655], [0.415, 0.625], [0.4, 0.622], [0.34, 0.644]]), 0, PAINT2, { on: sisi, lift: 0.0022, w: 0.0015, t: 0 });
        p(flat([[0.352, 0.4], [0.452, 0.418], [0.498, 0.468], [0.36, 0.43]]), 0, FRAME, { on: sisi, lift: 0.0024, w: 0.001, t: 0 });
        [[0.468, 0.7], [0.545, 0.7], [0.64, 0.675]].forEach(([x, y]) => b.disc([x, y, (sisi.z(x, y) + 0.003) * s], 0.0065, 0.003, STEEL, 14));
        // Celah gelap antara fairing dan moncong
        p([[0.44, 0.72, 0.166], [0.571, 0.764, 0.158], [0.671, 0.751, 0.13], [0.763, 0.702, 0.092], [0.772, 0.76, 0.09], [0.701, 0.785, 0.12], [0.641, 0.781, 0.138], [0.541, 0.793, 0.144], [0.482, 0.76, 0.152]], 0, MATT);
        // Moncong hitam mengilap
        const moncong = p([[0.486, 0.757, 0.16], [0.541, 0.789, 0.152], [0.591, 0.781, 0.152], [0.641, 0.777, 0.147], [0.701, 0.781, 0.128], [0.77, 0.757, 0.098], [0.844, 0.749, 0.03], [0.832, 0.774, 0.032], [0.802, 0.804, 0.045], [0.745, 0.838, 0.058], [0.681, 0.868, 0.068], [0.62, 0.885, 0.08], [0.586, 0.88, 0.09], [0.55, 0.83, 0.122], [0.51, 0.776, 0.15]], [[0.65, 0.82, 0.118], [0.75, 0.795, 0.084]], GLOSS);
        p(flat([[0.56, 0.808], [0.66, 0.8], [0.74, 0.785], [0.81, 0.768], [0.74, 0.8], [0.655, 0.822], [0.572, 0.826]]), 0, PAINT, { on: moncong, lift: 0.0022, w: 0.0015, t: 0 });
        // Lubang udara bersirip, bibir perak, dan garis lampu
        p([[0.763, 0.704, 0.09], [0.77, 0.752, 0.088], [0.843, 0.744, 0.026], [0.836, 0.716, 0.032], [0.8, 0.67, 0.064], [0.722, 0.665, 0.098], [0.748, 0.68, 0.098]], 0, DARK);
        for (let k = 0; k < 3; k++) b.tube([[0.762 - k * 0.008, 0.728 - k * 0.022, 0.1 * s], [0.8 - k * 0.006, 0.722 - k * 0.02, 0.074 * s], [0.834 - k * 0.016, 0.722 - k * 0.022, (0.042 + k * 0.012) * s]], 0.0045, COVER, { k: 6 });
        b.tube([[0.847, 0.746, 0.028 * s], [0.838, 0.715, 0.036 * s], [0.796, 0.666, 0.07 * s], [0.735, 0.655, 0.102 * s]], [0.004, 0.006, 0.006, 0.003], SILVER, { k: 8 });
        b.tube([[0.846, 0.75, 0.032 * s], [0.812, 0.754, 0.066 * s], [0.77, 0.756, 0.097 * s]], [0.0028, 0.005, 0.003], LAMP, { k: 8 });
        // Sayap dagu dan sayap samping
        b.loft([[0.655, 0.65, 0.012, 0.006, 0.13 * s], [0.71, 0.632, 0.034, 0.008, 0.142 * s], [0.775, 0.622, 0.032, 0.007, 0.124 * s], [0.812, 0.618, 0.012, 0.004, 0.1 * s]], GLOSS, { n: 3 });
        b.tube([[0.69, 0.645, 0.165 * s], [0.75, 0.635, 0.156 * s], [0.802, 0.628, 0.11 * s]], [0.003, 0.0055, 0.003], FRAME, { k: 8 });
        b.loft([[0.42, 0.503, 0.012, 0.004, 0.176 * s], [0.47, 0.497, 0.026, 0.007, 0.188 * s], [0.533, 0.496, 0.008, 0.004, 0.176 * s]], FRAME, { n: 2.6 });
        b.loft([[0.245, 0.575, 0.016, 0.005, 0.168 * s], [0.31, 0.553, 0.022, 0.006, 0.182 * s], [0.385, 0.53, 0.014, 0.004, 0.18 * s]], COVER, { n: 3 });
        b.loft([[0.255, 0.476, 0.014, 0.005, 0.158 * s], [0.32, 0.462, 0.022, 0.006, 0.172 * s], [0.38, 0.448, 0.014, 0.004, 0.168 * s]], COVER, { n: 3 });
        // Bingkai kaca depan
        p([[0.395, 0.955, 0.102], [0.426, 0.997, 0.09], [0.446, 0.997, 0.092], [0.526, 0.962, 0.103], [0.591, 0.93, 0.094], [0.622, 0.9, 0.082], [0.588, 0.872, 0.096], [0.541, 0.908, 0.11], [0.491, 0.935, 0.114], [0.4, 0.946, 0.11]], 0, GLOSS);
        [[0.449, 0.986], [0.53, 0.955]].forEach(([x, y]) => b.disc([x, y, 0.105 * s], 0.0055, 0.004, STEEL, 12));
        // Spion ramping bertangkai sayap
        b.loft([[0.665, 0.868, 0.02, 0.018, 0.075 * s], [0.662, 0.876, 0.02, 0.018, 0.075 * s]], MATT, { n: 3 });
        b.tube([[0.665, 0.87, 0.07 * s], [0.65, 0.882, 0.15 * s], [0.63, 0.905, 0.225 * s]], [0.016, 0.012, 0.011], MATT, { k: 10 });
        b.ell([0.628, 0.912, 0.272 * s], [0.045, 0.034, 0.068], MATT, -0.35);
        b.ell([0.601, 0.916, 0.272 * s], [0.024, 0.027, 0.059], FROST, -0.35);
        b.tube([[0.672, 0.884, 0.13 * s], [0.668, 0.895, 0.2 * s], [0.666, 0.903, 0.27 * s]], 0.0042, AMBER, { k: 6 });
        // Tangki, tutup depannya, dan rel hitam di bawahnya
        const tangki = p([[-0.172, 0.784, 0.072], [-0.149, 0.824, 0.09], [-0.099, 0.872, 0.1], [-0.029, 0.918, 0.1], [0.021, 0.942, 0.096], [0.111, 0.946, 0.09], [0.177, 0.93, 0.086], [0.227, 0.865, 0.126], [0.16, 0.838, 0.147], [0.091, 0.809, 0.151], [-0.029, 0.759, 0.137], [-0.129, 0.729, 0.098]], [[0.06, 0.885, 0.152], [-0.04, 0.845, 0.146], [-0.1, 0.79, 0.12]], PAINT2);
        p(flat([[-0.09, 0.868], [-0.02, 0.905], [0.06, 0.925], [0.16, 0.922], [0.1, 0.908], [0.02, 0.892], [-0.05, 0.868]]), 0, PAINT, { on: tangki, lift: 0.0022, w: 0.0015, t: 0 });
        p([[0.177, 0.93, 0.087], [0.222, 0.925, 0.09], [0.302, 0.885, 0.095], [0.338, 0.852, 0.1], [0.312, 0.79, 0.134], [0.265, 0.735, 0.152], [0.2, 0.745, 0.157], [0.15, 0.78, 0.158], [0.091, 0.809, 0.154], [0.16, 0.838, 0.149], [0.227, 0.865, 0.128]], [[0.25, 0.82, 0.142]], GLOSS);
        b.tube([[0.18, 0.932, 0.088 * s], [0.203, 0.9, 0.11 * s], [0.228, 0.866, 0.13 * s], [0.16, 0.84, 0.151 * s]], 0.0032, SILVER, { k: 6 });
        p([[-0.199, 0.694, 0.104], [-0.129, 0.726, 0.112], [-0.029, 0.757, 0.142], [0.091, 0.805, 0.157], [0.152, 0.779, 0.16], [0.111, 0.755, 0.16], [-0.029, 0.697, 0.146], [-0.149, 0.652, 0.12]], 0, MATT);
        // Rangka teralis
        const batang = (q, r) => b.tube(q.map((v) => [v[0], v[1], v[2] * s]), r, FRAME, { k: 14 });
        batang([[-0.131, 0.639, 0.132], [0.162, 0.764, 0.142]], 0.0125); batang([[-0.024, 0.68, 0.136], [0.141, 0.639, 0.148]], 0.0115);
        batang([[0.177, 0.752, 0.142], [0.141, 0.639, 0.148]], 0.0115); batang([[0.141, 0.639, 0.148], [0.29, 0.7, 0.135], [0.41, 0.775, 0.055]], 0.0125);
        batang([[0.141, 0.639, 0.148], [0.19, 0.57, 0.142], [0.225, 0.5, 0.115]], 0.011); batang([[-0.131, 0.639, 0.132], [-0.137, 0.407, 0.134], [-0.167, 0.334, 0.126]], 0.0145);
        [[-0.131, 0.639, 0.134, 0.019], [0.141, 0.639, 0.15, 0.018], [-0.137, 0.407, 0.137, 0.021], [-0.137, 0.516, 0.136, 0.013], [-0.165, 0.338, 0.128, 0.016]].forEach(([x, y, z, r]) => { b.disc([x, y, z * s], r, 0.016, FRAME, 28); b.disc([x, y, (z + 0.016) * s], r * 0.55, 0.003, IRON, 20); });
        // Jok, penutup samping, dan buntut
        p([[-0.445, 0.812, 0.094], [-0.39, 0.792, 0.118], [-0.3, 0.768, 0.136], [-0.2, 0.752, 0.126], [-0.137, 0.733, 0.09], [-0.179, 0.704, 0.116], [-0.3, 0.725, 0.13], [-0.4, 0.758, 0.112]], 0, SEAT);
        p([[-0.4, 0.757, 0.106], [-0.3, 0.724, 0.126], [-0.2, 0.696, 0.12], [-0.15, 0.654, 0.118], [-0.158, 0.6, 0.116], [-0.17, 0.55, 0.11], [-0.28, 0.63, 0.116], [-0.335, 0.68, 0.114]], [[-0.24, 0.66, 0.13]], MATT);
        const buntut = p([[-0.669, 0.947, 0.062], [-0.6, 0.94, 0.086], [-0.529, 0.925, 0.1], [-0.454, 0.839, 0.122], [-0.419, 0.784, 0.128], [-0.328, 0.674, 0.122], [-0.454, 0.677, 0.108], [-0.579, 0.794, 0.086], [-0.629, 0.854, 0.07]], [[-0.5, 0.8, 0.126]], PAINT2);
        p(flat([[-0.56, 0.93], [-0.53, 0.922], [-0.456, 0.837], [-0.421, 0.782], [-0.333, 0.677], [-0.375, 0.679], [-0.45, 0.77], [-0.5, 0.845]]), 0, PAINT, { on: buntut, lift: 0.0024, w: 0.0015, t: 0 });
        p(flat([[-0.66, 0.942], [-0.6, 0.936], [-0.565, 0.928], [-0.535, 0.89], [-0.6, 0.905]]), 0, PAINT, { on: buntut, lift: 0.0024, w: 0.0015, t: 0 });
        b.tube([[-0.6, 0.868, 0.081 * s], [-0.53, 0.838, 0.108 * s], [-0.47, 0.815, 0.123 * s]], 0.0035, DARK, { k: 6 });
        p([[-0.765, 0.964, 0.026], [-0.674, 0.943, 0.062], [-0.65, 0.885, 0.067], [-0.695, 0.905, 0.045]], 0, TAIL, { w: 0.003 });
        // Pijakan kaki dan pelatnya
        b.tube([[-0.137, 0.407, 0.142 * s], [-0.215, 0.4, 0.146 * s], [-0.285, 0.365, 0.148 * s]], 0.0095, SILVER, { k: 10 }); b.tube([[-0.165, 0.338, 0.14 * s], [-0.225, 0.352, 0.146 * s], [-0.285, 0.365, 0.148 * s]], 0.008, SILVER, { k: 10 });
        b.tube([[-0.285, 0.365, 0.145 * s], [-0.288, 0.363, 0.235 * s]], 0.0125, RUBBER, { k: 12 });
        b.panel([[-0.372, 0.505, 0.118], [-0.25, 0.485, 0.128], [-0.205, 0.45, 0.13], [-0.215, 0.415, 0.13], [-0.27, 0.41, 0.128], [-0.345, 0.45, 0.12]], 0, SILVER, { s, t: 0.02, w: 0.005 });
        // Lampu sein belakang
        b.tube([[-0.76, 0.808, 0.02 * s], [-0.765, 0.808, 0.085 * s]], 0.0055, MATT, { k: 8 }); b.loft([[-0.8, 0.805, 0.012, 0.007, 0.104 * s], [-0.745, 0.812, 0.018, 0.012, 0.1 * s]], AMBER, { n: 3 });

        // ----- Bagian yang ikut stang -----
        f.tube([[0.668, 0.298, 0.086 * s], [0.558, 0.565, 0.086 * s]], 0.0155, STEEL, { k: 18 });
        f.tube([[0.578, 0.518, 0.086 * s], [0.554, 0.575, 0.086 * s], [0.43, 0.85, 0.086 * s]], [0.0235, 0.0245, 0.022], MATT, { k: 20 });
        f.tube([[0.562, 0.556, 0.086 * s], [0.557, 0.567, 0.086 * s]], 0.0262, STEEL, { k: 20 });
        f.loft([[0.676, 0.262, 0.02, 0.03, 0.09 * s], [0.665, 0.305, 0.018, 0.027, 0.088 * s], [0.65, 0.345, 0.014, 0.02, 0.087 * s]], MATT, { n: 3 });
        f.disc([F[0], F[1], 0.108 * s], 0.019, 0.008, STEEL, 24); f.disc([F[0], F[1], 0.117 * s], 0.0095, 0.002, NIGHT, 6);
        f.panel([[0.655, 0.53, 0.082], [0.746, 0.522, 0.088], [0.712, 0.47, 0.1], [0.726, 0.41, 0.108], [0.703, 0.309, 0.112], [0.676, 0.36, 0.112], [0.653, 0.46, 0.104]], 0, MATT, { s, t: 0.014 });
        f.disc([0.7, 0.362, 0.115 * s], 0.0225, 0.004, MATT, 26); f.disc([0.7, 0.362, 0.119 * s], 0.0185, 0.003, AMBER, 26);
        f.loft([[0.533, 0.243, 0.019, 0.024, 0.074 * s], [0.541, 0.29, 0.021, 0.028, 0.076 * s], [0.557, 0.342, 0.019, 0.024, 0.074 * s]], SILVER, { n: 4 });
        [0.262, 0.322].forEach((y) => f.disc([0.539 + (y - 0.262) * 0.2, y, 0.097 * s], 0.012, 0.003, COVER, 18));
        f.tube([[0.556, 0.34, 0.08 * s], [0.51, 0.45, 0.09 * s], [0.52, 0.6, 0.075 * s]], 0.004, RUBBER, { k: 6 });
        // Stang jepit, tuas, dan tabung minyak rem
        f.disc([0.434, 0.842, 0.086 * s], 0.03, 0.016, MATT, 24);
        f.tube([[0.438, 0.846, 0.1 * s], [0.412, 0.832, 0.185 * s]], 0.0135, MATT, { k: 12 });
        f.loft([[0.425, 0.835, 0.022, 0.024, 0.168 * s], [0.395, 0.825, 0.022, 0.022, 0.172 * s]], MATT, { n: 3 });
        f.tube([[0.413, 0.832, 0.185 * s], [0.352, 0.8, 0.325 * s]], 0.0175, RUBBER, { k: 16 }); f.tube([[0.352, 0.8, 0.325 * s], [0.344, 0.796, 0.343 * s]], 0.02, STEEL, { k: 16 });
        f.tube([[0.445, 0.836, 0.165 * s], [0.452, 0.812, 0.225 * s], [0.396, 0.782, 0.325 * s]], [0.0075, 0.006, 0.0045], IRON, { k: 8 });
        f.tube([[0.462, 0.85, 0.13 * s], [0.462, 0.868, 0.13 * s]], 0.008, MATT, { k: 8 }); f.tube([[0.462, 0.866, 0.13 * s], [0.462, 0.908, 0.13 * s]], 0.0185, COVER, { k: 18 }); f.tube([[0.462, 0.907, 0.13 * s], [0.462, 0.914, 0.13 * s]], 0.0205, MATT, { k: 18 });
      });
      // Permukaan yang menyambung kiri dan kanan
      b.bridge([[0.572, 0.918], [0.62, 0.912], [0.681, 0.894], [0.745, 0.86], [0.804, 0.818], [0.85, 0.757]], [[0.586, 0.88, 0.09], [0.62, 0.885, 0.08], [0.681, 0.868, 0.068], [0.745, 0.838, 0.058], [0.802, 0.804, 0.045], [0.844, 0.749, 0.03]], GLOSS, { p: 2 });
      b.bridge([[0.63, 0.915], [0.69, 0.894], [0.752, 0.858], [0.81, 0.814]], [[0.63, 0.914, 0.022], [0.69, 0.893, 0.02], [0.752, 0.857, 0.016], [0.81, 0.8135, 0.009]].map((q) => [q[0], q[1] + 0.0025, q[2]]), PAINT, { p: 2 });
      b.bridge([[0.852, 0.753], [0.844, 0.715], [0.812, 0.672], [0.745, 0.645], [0.66, 0.622]], [[0.844, 0.747, 0.03], [0.838, 0.716, 0.036], [0.798, 0.667, 0.07], [0.735, 0.655, 0.102], [0.665, 0.617, 0.134]], DARK, { p: 3 });
      b.ell([0.828, 0.714, 0], [0.022, 0.024, 0.036], GLOSS, 0.5); b.ell([0.836, 0.715, 0], [0.017, 0.016, 0.025], LAMP, 0.5);
      b.bridge([[0.472, 1.066], [0.522, 1.034], [0.578, 0.985], [0.632, 0.924]], [[0.432, 0.997, 0.087], [0.47, 0.986, 0.097], [0.53, 0.96, 0.101], [0.592, 0.93, 0.092]], SMOKE, { p: 2 });
      b.bridge([[0.468, 1.064], [0.518, 1.031], [0.574, 0.982], [0.626, 0.922]], [[0.43, 0.993, 0.083], [0.468, 0.982, 0.093], [0.528, 0.956, 0.097], [0.588, 0.927, 0.088]], SMOKE, { p: 2 });
      b.loft([[0.57, 0.9, 0.07, 0.012], [0.53, 0.945, 0.062, 0.01]], MATT, { n: 5 }); b.loft([[0.556, 0.906, 0.045, 0.005], [0.525, 0.94, 0.045, 0.005]], mat('#7CD6FF', 0.3, 0, 0.6), { n: 6 });
      b.bridge([[-0.18, 0.79], [-0.155, 0.835], [-0.102, 0.892], [-0.03, 0.938], [0.025, 0.96], [0.113, 0.964], [0.186, 0.943]], [[-0.172, 0.784, 0.072], [-0.149, 0.824, 0.09], [-0.099, 0.872, 0.1], [-0.029, 0.918, 0.1], [0.021, 0.942, 0.096], [0.111, 0.946, 0.09], [0.177, 0.93, 0.086]], PAINT2, { p: 2.2 });
      b.ell([0.05, 0.964, 0], [0.034, 0.008, 0.034], SILVER, 0.05); b.ell([0.05, 0.969, 0], [0.022, 0.006, 0.022], COVER, 0.05);
      b.bridge([[0.184, 0.944], [0.232, 0.938], [0.312, 0.9], [0.352, 0.862]], [[0.177, 0.93, 0.087], [0.222, 0.925, 0.09], [0.302, 0.885, 0.095], [0.338, 0.852, 0.1]], GLOSS, { p: 2.4 });
      b.bridge([[-0.46, 0.846], [-0.39, 0.82], [-0.3, 0.802], [-0.2, 0.796], [-0.15, 0.782]], [[-0.445, 0.812, 0.094], [-0.39, 0.792, 0.118], [-0.3, 0.768, 0.136], [-0.2, 0.752, 0.126], [-0.137, 0.733, 0.09]], SEAT, { p: 2.6 });
      b.loft([[-0.41, 0.812, 0.07, 0.022], [-0.44, 0.852, 0.085, 0.03], [-0.49, 0.905, 0.082, 0.028], [-0.54, 0.944, 0.066, 0.016]], SEAT, { n: 3 });
      b.bridge([[-0.782, 0.978], [-0.71, 0.985], [-0.6, 0.98], [-0.522, 0.962]], [[-0.779, 0.974, 0.01], [-0.715, 0.957, 0.046], [-0.6, 0.94, 0.086], [-0.529, 0.925, 0.1]], PAINT, { p: 2.2 });
      b.bridge([[-0.776, 0.968], [-0.71, 0.925], [-0.62, 0.858], [-0.5, 0.75], [-0.42, 0.69]], [[-0.777, 0.971, 0.01], [-0.672, 0.945, 0.061], [-0.629, 0.854, 0.069], [-0.576, 0.792, 0.085], [-0.454, 0.677, 0.106]], DARK, { p: 3 });
      b.bridge([[-0.774, 0.966], [-0.725, 0.925], [-0.7, 0.895]], [[-0.768, 0.964, 0.022], [-0.71, 0.922, 0.04], [-0.69, 0.9, 0.046]], TAIL, { p: 2 });
      // Dudukan pelat dan spatbor belakang
      b.loft([[-0.57, 0.8, 0.045, 0.018], [-0.72, 0.822, 0.035, 0.012], [-0.86, 0.81, 0.032, 0.011], [-0.935, 0.8, 0.045, 0.009]], MATT, { n: 4 });
      b.loft([[-0.925, 0.795, 0.03, 0.007], [-0.945, 0.74, 0.05, 0.006], [-0.978, 0.652, 0.07, 0.005]], MATT, { n: 6 });
      b.fender([B[0], B[1], 0], 0.312, 0.078, 14, 92, MATT, 0.05);
      // Radiator
      b.loft([[0.372, 0.35, 0.115, 0.016], [0.412, 0.61, 0.13, 0.016]], DARK, { n: 9, round: 0.2 });
      for (let k = 0; k < 12; k++) { const q = k / 11; b.tube([[0.391 + q * 0.036, 0.37 + q * 0.22, -0.112], [0.391 + q * 0.036, 0.37 + q * 0.22, 0.112]], 0.003, IRON, { k: 5 }); }
      // Mesin: bak engkol, silinder miring, dan supercharger
      b.loft([[0.235, 0.4, 0.09, 0.07], [0.12, 0.4, 0.125, 0.115], [-0.02, 0.42, 0.132, 0.135], [-0.13, 0.41, 0.095, 0.1]], ENGINE, { n: 3.6 });
      b.loft([[0.08, 0.5, 0.118, 0.075], [0.145, 0.6, 0.122, 0.07], [0.18, 0.67, 0.112, 0.055]], ENGINE, { n: 5 });
      for (let k = 0; k < 4; k++) b.loft([[0.1 + k * 0.014, 0.548 + k * 0.022, 0.126, 0.068], [0.103 + k * 0.014, 0.553 + k * 0.022, 0.126, 0.068]], IRON, { n: 7, s: 1, round: 0.1 });
      b.loft([[-0.09, 0.56, 0.1, 0.05], [-0.04, 0.605, 0.108, 0.055], [0.02, 0.62, 0.1, 0.045]], IRON, { n: 3 });
      both((s) => {
        b.lathe([[0.056, 0.104 * s], [0.056, 0.124 * s], [0.05, 0.131 * s], [0.041, 0.131 * s], [0.037, 0.124 * s], [0, 0.124 * s]], [-0.046, 0.602, 0], SILVER, 40);
        b.lathe([[0.036, 0.127 * s], [0.031, 0.1275 * s]], [-0.046, 0.602, 0], mat('#E5202B', 0.3), 40);
        for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2, q = (r, d) => [-0.046 + Math.cos(a + d) * r, 0.602 + Math.sin(a + d) * r, 0.1275 * s]; b.tube([q(0.008, 0), q(0.018, 0.25), q(0.03, 0.7)], 0.0028, SILVER, { k: 6 }); }
        b.disc([-0.046, 0.602, 0.128 * s], 0.008, 0.003, SILVER, 16);
        b.disc([0.001, 0.465, 0.137 * s], 0.107, 0.014, ENGINE, 52); b.disc([0.001, 0.465, 0.152 * s], 0.086, 0.007, COVER, 52); b.disc([0.001, 0.465, 0.16 * s], 0.052, 0.003, ENGINE, 44);
        for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2 + 0.2; b.disc([0.001 + Math.cos(a) * 0.097, 0.465 + Math.sin(a) * 0.097, 0.152 * s], 0.006, 0.004, STEEL, 10); }
        b.disc([0.113, 0.4, 0.133 * s], 0.045, 0.014, ENGINE, 36); b.disc([0.113, 0.4, 0.148 * s], 0.032, 0.004, COVER, 36); b.disc([0.113, 0.4, 0.152 * s], 0.006, 0.003, STEEL, 12);
        b.panel([[0.006, 0.324, 0.138], [0.172, 0.378, 0.15], [0.205, 0.33, 0.145], [0.242, 0.244, 0.125], [0.121, 0.244, 0.13], [0.09, 0.3, 0.136]], 0, MATT, { s, t: 0.05, w: 0.006 });
        b.panel([[0.091, 0.545, 0.156], [0.17, 0.568, 0.162], [0.282, 0.565, 0.17], [0.27, 0.51, 0.166], [0.242, 0.48, 0.162], [0.19, 0.44, 0.156], [0.165, 0.51, 0.16]], 0, SILVER, { s, t: 0.016, w: 0.005 });
        b.disc([0.236, 0.516, 0.169 * s], 0.0085, 0.004, COVER, 16);
        b.tube([[0.04, 0.575, 0.142 * s], [0.13, 0.584, 0.168 * s], [0.25, 0.6, 0.172 * s], [0.36, 0.615, 0.16 * s]], 0.0115, BLACK, { k: 12 });
      });
      // Pipa titanium empat jalur
      [-0.078, -0.027, 0.027, 0.078].forEach((z) => b.tube([[0.2, 0.62, z], [0.285, 0.59, z], [0.325, 0.46, z], [0.318, 0.31, z * 0.95], [0.25, 0.212, z * 0.75], [0.14, 0.19, z * 0.5]], 0.0185, TITAN, { k: 14 }));
      b.loft([[0.19, 0.192, 0.058, 0.03], [0.08, 0.188, 0.055, 0.042], [-0.08, 0.188, 0.052, 0.042, 0.02], [-0.13, 0.19, 0.036, 0.032, 0.045]], TITAN, { n: 2.6 });
      b.tube([[-0.11, 0.19, 0.035], [-0.2, 0.2, 0.085], [-0.29, 0.235, 0.145], [-0.36, 0.285, 0.175]], 0.027, TITAN, { k: 18 });
      // Knalpot besar di kanan
      b.loft([[-0.335, 0.262, 0.028, 0.03, 0.17], [-0.41, 0.325, 0.038, 0.05, 0.182], [-0.52, 0.41, 0.047, 0.07, 0.196], [-0.625, 0.488, 0.052, 0.08, 0.206]], SILVER, { n: 3, round: 0.3 });
      b.loft([[-0.6, 0.47, 0.055, 0.083, 0.205], [-0.72, 0.555, 0.06, 0.089, 0.213], [-0.84, 0.637, 0.058, 0.084, 0.218]], COVER, { n: 3.6, round: 0.12 });
      b.loft([[-0.8, 0.61, 0.063, 0.09, 0.217], [-0.86, 0.651, 0.06, 0.083, 0.219], [-0.9, 0.679, 0.05, 0.066, 0.219]], MATT, { n: 3.6, round: 0.2 });
      b.disc([-0.505, 0.4, 0.244], 0.009, 0.003, COVER, 16);
      [[0.02, 0.0], [-0.022, 0.012]].forEach(([d, e]) => { b.tube([[-0.9 + e, 0.679 + d, 0.219], [-0.922 + e, 0.694 + d, 0.219]], 0.0175, IRON, { k: 18 }); b.tube([[-0.9195 + e, 0.6925 + d, 0.219], [-0.923 + e, 0.695 + d, 0.219]], 0.0135, NIGHT, { k: 16 }); });
      b.panel([[-0.412, 0.29, 0.21], [-0.34, 0.285, 0.208], [-0.262, 0.24, 0.196], [-0.232, 0.2, 0.182], [-0.3, 0.198, 0.184], [-0.375, 0.24, 0.2]], [[-0.32, 0.245, 0.212]], SILVER, { t: 0.02, w: 0.005 });
      b.disc([-0.378, 0.267, 0.214], 0.009, 0.004, COVER, 14);
      // Lengan ayun satu sisi (kiri), rantai, dan peredam
      b.loft([[-0.11, 0.41, 0.1, 0.045], [-0.24, 0.42, 0.105, 0.055], [-0.345, 0.405, 0.095, 0.045]], MATT, { n: 3.4 });
      b.loft([[-0.26, 0.42, 0.04, 0.055, -0.085], [-0.42, 0.425, 0.032, 0.066, -0.118], [-0.56, 0.37, 0.028, 0.062, -0.125], [-0.68, 0.293, 0.028, 0.06, -0.122]], MATT, { n: 3.2 });
      b.disc([B[0], B[1], -0.128], 0.078, 0.026, MATT, 48); b.disc([B[0], B[1], -0.156], 0.056, 0.004, SILVER, 40); b.disc([B[0], B[1], -0.161], 0.024, 0.006, COVER, 8);
      for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; b.disc([B[0] + Math.cos(a) * 0.042, B[1] + Math.sin(a) * 0.042, -0.16], 0.005, 0.003, COVER, 10); }
      [-1, 1].forEach((s) => b.tube([[-0.09, 0.415 + 0.03 * s, -0.09], [B[0], B[1] + 0.066 * s, -0.09]], 0.006, GOLD, { k: 6 }));
      b.lathe([[0.07, -0.087], [0.07, -0.093], [0.05, -0.093], [0.05, -0.087]], [B[0], B[1], 0], IRON, 40);
      spring(b, [-0.225, 0.335, 0.03], [-0.265, 0.6, 0.02], 0.034, 7, COPPER);
      b.tube([[-0.43, 0.622, 0.112], [-0.37, 0.634, 0.114]], 0.019, BLACK, { k: 18 }); b.tube([[-0.37, 0.634, 0.114], [-0.33, 0.642, 0.114]], 0.0165, GOLD, { k: 18 });
      b.tube([[-0.335, 0.52, 0.11], [-0.25, 0.545, 0.115], [-0.16, 0.62, 0.115]], 0.0085, MATT, { k: 8 });
      // Segitiga garpu dan spatbor depan
      f.loft([[0.475, 0.795, 0.105, 0.014], [0.405, 0.826, 0.1, 0.014]], MATT, { n: 4 }); f.loft([[0.56, 0.6, 0.105, 0.016], [0.5, 0.625, 0.095, 0.016]], MATT, { n: 4 }); f.tube([[0.5, 0.64, 0], [0.43, 0.815, 0]], 0.024, IRON);
      f.disc([0.42, 0.834, 0], 0.001, 0.001, STEEL, 8); f.ell([0.434, 0.848, 0], [0.02, 0.012, 0.02], SILVER, -0.42);
      f.fender([F[0], F[1], 0], 0.303, 0.072, 46, 128, GLOSS, 0.05);
      b.shift(0);
      const anchors = { oli_mesin: [0.001, 0.465, 0.17], busi: [0.16, 0.66, 0.15], pendingin: [0.41, 0.55, 0.17], rantai: [-0.36, 0.38, -0.12], oli_gardan: [B[0], B[1], -0.165], cvt: [0.001, 0.465, -0.17], filter_udara: [0.25, 0.83, -0.145], aki: [-0.26, 0.7, -0.13], throttle: [0.03, 0.72, 0.155], rem: [0.55, 0.3, 0.105], ban: [B[0] - 0.26, B[1] + 0.03, 0.09] };
      return { body: b, front: f, F, B, R, head: [0.43, 0.83], wf: wheel(0.279, 0.053, { tr: 0.048, discs: [0.066, -0.066], discR: 0.152, blade: 1 }), wr: wheel(0.291, 0.086, { tr: 0.06, discs: [0], discR: 0.112, star: 1 }), plate: [[0.826, 0.6, 0.36, 1, 1], [-0.975, 0.695, -0.36, -1, 0]], anchors };
    }
  };

  // ---------- Shader ----------
  const VS = '#version 300 es\nlayout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec3 aC;layout(location=3) in vec3 aM;' +
    'layout(location=4) in float aO;uniform mat4 uP,uV,uM;uniform vec3 uPaint,uAcc,uFrame;out vec3 vN,vE,vC,vM;out float vY,vO;' +
    'void main(){vec4 w=uM*vec4(aP,1.);vec4 e=uV*w;vY=w.y;vE=e.xyz;vN=mat3(uV)*(mat3(uM)*aN);vC=aC.x<0.?(aC.z>1.5?uFrame:aC.z>.5?uAcc:uPaint*aC.y):aC;vM=aM;vO=aO;gl_Position=uP*e;}';
  // Cahaya dihitung relatif terhadap kamera: kotak cahaya di atas, matahari hangat dari belakang.
  const ENV = 'vec3 env(vec3 d,float r){float b=mix(.05,.55,r);vec3 c=mix(vec3(.035,.04,.09),vec3(.17,.21,.40),smoothstep(-.7,.7,d.y));' +
    'c+=vec3(2.3,2.2,2.05)*smoothstep(.52-b,.52+b,d.y)*smoothstep(.72+b,.5-b*.6,abs(d.x))*mix(1.,.42,r);' +
    'c+=vec3(1.1,1.15,1.35)*smoothstep(.55-b,.7+b*.5,-d.x)*smoothstep(.75+b,.3,abs(d.y-.15))*mix(1.,.35,r);' +
    'c+=vec3(1.7,.78,.42)*smoothstep(-.1+b,-.75-b*.3,d.z)*smoothstep(.62+b,.0,abs(d.y-.1))*mix(1.,.45,r);return c;}';
  const FS = '#version 300 es\nprecision highp float;in vec3 vN,vE,vC,vM;in float vY,vO;uniform float uA,uLamp;out vec4 o;' + ENV +
    'void main(){vec3 n=normalize(vN),v=normalize(-vE);if(dot(n,v)<0.)n=-n;float nv=max(dot(n,v),0.);float r=vM.x,m=vM.y;' +
    'vec3 l=normalize(vec3(-.45,.8,.55));float kd=max(dot(n,l),0.);' +
    'vec3 dif=vC*(1.-m)*(kd*vec3(1.2,1.16,1.08)+mix(vec3(.10,.11,.2),vec3(.42,.46,.62),n.y*.5+.5)+max(dot(n,normalize(vec3(.8,.1,.3))),0.)*vec3(.28,.2,.24));' +
    'vec3 f0=mix(vec3(.045),vC,m);vec3 F=f0+(max(vec3(1.-r),f0)-f0)*pow(1.-nv,5.);' +
    'vec3 h=normalize(l+v);float sp=pow(max(dot(n,h),0.),mix(420.,8.,sqrt(r)))*mix(2.6,.12,sqrt(r));' +
    'float ao=clamp(vO,0.,1.);vec3 c=dif*.8*mix(ao,1.,.12)+(env(reflect(-v,n),r)*F*mix(1.,.75,r)+sp*F*vec3(6.,5.8,5.4)*(1.-m*.4))*smoothstep(.05,.8,ao);' +
    'c+=vec3(1.,.5,.3)*pow(1.-nv,3.)*max(dot(n,normalize(vec3(.35,.35,-.9)))+.35,0.)*mix(.42,.16,r)*ao;' +
    'c+=vC*vM.z*uLamp;c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./2.2));' +
    'float a=uA<1.?uA*smoothstep(-.95,-.02,vY):1.;o=vec4(c*a,a);}';
  const VF = '#version 300 es\nlayout(location=0) in vec3 aP;uniform mat4 uP,uV;out vec2 q;void main(){q=aP.xz;gl_Position=uP*uV*vec4(aP,1.);}';
  // Lantai: cakram putar dengan cincin status jadwal, seperti skala speedometer.
  const FF = '#version 300 es\nprecision highp float;in vec2 q;uniform float uX,uN,uT,uL;uniform vec4 uS[16];uniform vec2 uAx;out vec4 o;' +
    'float band(float x,float a,float b){float w=fwidth(x);return smoothstep(a-w,a+w,x)*(1.-smoothstep(b-w,b+w,x));}' +
    'void main(){float r=length(q),a=atan(q.y,q.x);float t=fract(a/6.2831853+.75);' +
    'vec3 jalur=mix(vec3(.24,.29,.55),vec3(.94,.82,.68),uL);' +
    'vec4 c=vec4(mix(vec3(.055,.075,.21),vec3(1.,.968,.91),uL),mix(.62,.74,uL))*(1.-smoothstep(1.19,1.2,r));c.rgb*=c.a;c.rgb+=vec3(.12,.15,.34)*(1.-smoothstep(0.,1.1,r))*.5*c.a*(1.-uL);' +
    'float px=clamp(q.x-uX,uAx.y,uAx.x);float d=length(vec2(q.x-uX-px,q.y*1.35));float sh=exp(-d*d*26.)*.8*step(r,1.2);c=mix(c,vec4(mix(vec3(0.,0.,.02),vec3(.24,.13,.17),uL),1.)*max(c.a,.75),sh*mix(1.,.9,uL));' +
    'float ring=band(r,1.105,1.15);' +
    'if(uN>.5){float s=t*uN;int i=int(floor(s));float f=fract(s),g=.05*uN/6.;vec4 k=uS[i];float on=step(g*.5,f)*step(f,1.-g*.5);float fill=step((f-g*.5)/(1.-g),k.a*uT);c=mix(c,vec4(mix(jalur,mix(k.rgb,k.rgb*k.rgb,uL),fill),1.),ring*on);}' +
    'else c=mix(c,vec4(jalur,1.),ring);' +
    'float tk=abs(fract(t*60.)-.5);float big=step(abs(fract(t*12.)-.5),.4999);float tick=band(r,1.21,mod(floor(t*60.),5.)<.5?1.3:1.255)*(1.-smoothstep(.05,.09+fwidth(t*60.),.5-tk));c=mix(c,vec4(mix(vec3(1.,.886,.66),vec3(.71,.42,.36),uL),1.)*.85,tick*.8);o=c;}';
  const VT = '#version 300 es\nlayout(location=0) in vec3 aP;layout(location=1) in vec2 aU;uniform mat4 uP,uV,uM;out vec2 u;out float y;void main(){u=aU;vec4 w=uM*vec4(aP,1.);y=w.y;gl_Position=uP*uV*w;}';
  const FT = '#version 300 es\nprecision highp float;in vec2 u;in float y;uniform sampler2D uTx;uniform float uA;out vec4 o;void main(){if(!gl_FrontFacing&&uA>=1.)discard;float a=uA<1.?uA*smoothstep(-.95,-.02,y):1.;o=vec4(texture(uTx,u).rgb*.95*a,a);}';

  // Tepi kiri kanvas memudar di balik tulisan. Dikerjakan di sini, bukan dengan mask CSS, supaya halaman tetap ringan digulir.
  const VP = '#version 300 es\nuniform highp float uB;out highp float x;void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1);x=p.x*uB;gl_Position=vec4(x*2.-1.,p.y*2.-1.,0.,1.);}';
  const FP = '#version 300 es\nprecision highp float;in highp float x;uniform highp float uB,uA0;out vec4 o;void main(){o=vec4(0.,0.,0.,clamp((x-uA0)/(uB-uA0),0.,1.));}';

  /** Rangka teralis motor sport: hijau khasnya, kecuali pada cat hangat (merah, oranye, kuning) yang memakai warna catnya sendiri. */
  const HIJAU = lin('#59D020');
  const rangka = ([r, g, b]) => { const w = Math.min(1, Math.max(0, (r - Math.max(g * 0.6, b) - 0.08) * 6)); return [r, g, b].map((v, i) => HIJAU[i] + (Math.min(1, v * 1.25 + 0.02) - HIJAU[i]) * w); };

  /** Aksen jaket dan helm mengikuti cat; pada cat netral dipakai hijau rangka (sport) atau merah MotoPit. */
  const MERAH = lin('#C81E45');
  const easeOut = (t) => 1 - Math.pow(1 - t, 4);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

  /**
   * Panggung 3D. host: elemen yang menampung kanvas; fokus: elemen tempat motor harus berada.
   * opsi: { gerak() -> bool }. Mengembalikan null bila WebGL2 tidak tersedia.
   */
  function create(opsi) {
    const canvas = document.createElement('canvas');
    canvas.className = 'motor3d';
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power' });
    if (!gl) return null;
    let prog, floor, tex, plateTex, floorVao, cache = {}, model = null, dead = false;
    let mutu = 1, lambat = 0, digulir = -1e9, halus = 1, fade = null;   // hemat kerja GPU, lihat tick()
    let polos = false, terang = 0, host = null, focus = null, spots = [], io = null, ro = null, visible = true, W = 0, H = 0, fr = null;
    const cur = { jenis: '', warna: '', plat: '', seg: [], laju: null }, tg = { k: 0, g: 1, jeda: 0 };
    const s = { yaw: 0.62, pitch: 0.2, vy: 0, base: 0.62, basePitch: 0.2, drag: null, idle: 0, x: 0, dist: 0, dive: 0, steer: 0, ring: 0, paint: [0.5, 0.02, 0.08], goal: [0.5, 0.02, 0.08], anim: null, lamp: 1, dirty: true, kec: 0, tarik: false, angkat: 0, getar: 0, z: 0, sorot: null, fp: [0, 0.5, 0], orang: 0, miring: 0, kx: 0, vx: 0 };
    let org = null, orangSiap = '';   // pengendara, lihat pengendara.js
    const aksen = (p) => { const w = Math.min(1, Math.max(0, ((Math.max(...p) - Math.min(...p)) / (Math.max(...p) + 0.001) - 0.35) * 6)), n = cur.jenis === 'sport' ? HIJAU : MERAH; return p.map((v, i) => n[i] + (v - n[i]) * w); };

    function link(vs, fs, names) {
      const p = gl.createProgram();
      [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([t, src]) => { const h = gl.createShader(t); gl.shaderSource(h, src); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); });
      gl.linkProgram(p);
      const u = {}; names.forEach((n) => { u[n] = gl.getUniformLocation(p, n); });
      return { p, u };
    }
    function init() {
      prog = link(VS, FS, ['uP', 'uV', 'uM', 'uPaint', 'uAcc', 'uFrame', 'uA', 'uLamp']);
      floor = link(VF, FF, ['uP', 'uV', 'uX', 'uN', 'uT', 'uL', 'uS', 'uAx']);
      tex = link(VT, FT, ['uP', 'uV', 'uM', 'uTx', 'uA']);
      fade = link(VP, FP, ['uB', 'uA0']);
      floorVao = gl.createVertexArray(); gl.bindVertexArray(floorVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1.4, 0, -1.4, 1.4, 0, -1.4, -1.4, 0, 1.4, 1.4, 0, 1.4]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
      plateTex = gl.createTexture(); cache = {}; model = null;
      org = window.MCPengendara ? window.MCPengendara.create(gl, link, ENV, (j) => { if (j === cur.jenis) wake(); }) : null; orangSiap = '';
    }
    function upload(mesh) {
      const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(mesh.v), gl.STATIC_DRAW);
      for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 48, i * 12); }
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, mesh.ao || new Float32Array(mesh.v.length / 12).fill(1), gl.STATIC_DRAW); gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 1, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(mesh.i), gl.STATIC_DRAW);
      gl.bindVertexArray(null);
      return { vao, n: mesh.i.length };
    }
    function load(jenis) {
      if (cache[jenis]) return cache[jenis];
      const d = (MODELS[jenis] || MODELS.matic)(), hw = 0.105, hh = 0.05, pv = [];
      shade([d.body, d.front], [{ mesh: d.wf, x: d.F[0], y: d.F[1] }, { mesh: d.wr, x: d.B[0], y: d.B[1] }]);
      d.plate.forEach(([x, y, tilt, dir]) => {
        // Pelat depan dan belakang; tilt = kemiringan, dir = arah hadap.
        const p = (a, b) => [x - Math.sin(tilt) * b * hh * 1.0, y + Math.cos(tilt) * b * hh, -a * hw * dir];
        const q = [[-1, -1, 0, 1], [1, -1, 1, 1], [-1, 1, 0, 0], [1, 1, 1, 0]].map(([a, b, u, v]) => p(a, b).concat(u, v));
        [q[0], q[1], q[2], q[1], q[3], q[2]].forEach((r) => pv.push.apply(pv, r));
      });
      const pvao = gl.createVertexArray(); gl.bindVertexArray(pvao);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pv), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12);
      gl.bindVertexArray(null);
      return (cache[jenis] = { F: d.F, B: d.B, R: d.R, head: d.head, anchors: d.anchors, body: upload(d.body), front: upload(d.front), wf: upload(d.wf), wr: upload(d.wr), pvao, tri: (d.body.i.length + d.front.i.length + d.wf.i.length + d.wr.i.length) / 3 });
    }
    function drawPlate(text) {
      const c = document.createElement('canvas'); c.width = 512; c.height = 244;
      const g = c.getContext('2d');
      g.fillStyle = '#F4F5F8'; g.fillRect(0, 0, 512, 244); g.strokeStyle = '#1B1D26'; g.lineWidth = 10; g.strokeRect(13, 13, 486, 218);
      g.fillStyle = '#14161F'; g.textAlign = 'center'; g.textBaseline = 'middle';
      let px = 128; const font = () => { g.font = '700 ' + px + 'px Bahnschrift, "DIN Alternate", "Roboto Condensed", "Arial Narrow", sans-serif'; };
      font(); while (g.measureText(text).width > 440 && px > 30) { px -= 4; font(); }
      g.fillText(text, 256, 130);
      gl.bindTexture(gl.TEXTURE_2D, plateTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
      gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    }

    // ---------- Gambar ----------
    const PUSAT = [0, 0.5, 0], DIST = 5.2, ppmDasar = () => Math.min(fr.w / 2.56, fr.h / 1.3), ppmNow = () => (ppmDasar() + (fr.ppmO - ppmDasar()) * s.orang) * (1 + s.z * 0.62);
    /** Pengendara tampil bila diminta halaman ini, dan turun saat kamera mendekati satu bagian motor. */
    const adaOrang = () => !!(org && !polos && !s.sorot && host && org.punya(cur.jenis) && opsi.orang && opsi.orang(host));
    function camera() {
      const TARGET = PUSAT.map((v, i) => v + (s.fp[i] - v) * s.z * 0.72);
      const cp = Math.cos(s.pitch), eye = [TARGET[0] + DIST * cp * Math.sin(s.yaw), TARGET[1] + DIST * Math.sin(s.pitch), TARGET[2] + DIST * cp * Math.cos(s.yaw)];
      const ppm = ppmNow(), t = H / (2 * DIST * ppm), n = 1, f = 14, cy = fr.y + 0.5 * (ppmDasar() - ppmDasar() * (1 - s.orang) - fr.ppmO * s.orang);
      const P = new Float32Array([H / W / t, 0, 0, 0, 0, 1 / t, 0, 0, -(fr.x / W * 2 - 1), -(1 - cy / H * 2), (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]);
      return { P, V: look(eye, TARGET), eye };
    }
    function draw() {
      const asli = Math.min(window.devicePixelRatio || 1, 2), dpr = polos ? asli : Math.min(asli, Math.sqrt(2.6e6 / (W * H))) * mutu, w = Math.round(W * dpr), h = Math.round(H * dpr);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      if (!model) return;
      const poros = (a) => mul(move(model.B[0], model.B[1], 0), mul(rotZ(a), move(-model.B[0], -model.B[1], 0)));
      const cam = camera(), at = mul(move(s.x, 0, 0), rotAxis([1, 0, 0], s.miring)), lean = mul(move(0, s.getar, 0), poros(s.dive + s.angkat)), naik = poros(s.angkat);
      const roll = rotZ(-s.dist / model.R), ax = norm([model.head[0] - model.F[0], model.head[1] - model.F[1], 0]);
      const st = mul(move(model.head[0], model.head[1], 0), mul(rotAxis(ax, s.steer), move(-model.head[0], -model.head[1], 0)));
      const parts = [[model.body, mul(at, lean)], [model.front, mul(at, mul(lean, st))], [model.wf, mul(at, mul(mul(naik, st), mul(move(model.F[0], model.F[1], 0), roll)))], [model.wr, mul(at, mul(move(model.B[0], model.B[1], 0), roll))]];
      const naikMotor = !polos && s.orang > 0.004 && orangSiap === cur.jenis;
      if (naikMotor) {
        const bx = model.B[0], by = model.B[1], q = -(s.dive + s.angkat), c = Math.cos(q), n = Math.sin(q), titik = (p) => { const r = [0, 1, 2].map((i) => st[i] * p[0] + st[4 + i] * p[1] + st[8 + i] * p[2] + st[12 + i]); return r; };
        org.pose({ steer: s.steer, ayun: -s.miring, pegang: titik, tanah: (p) => [bx + (p[0] - bx) * c - (p[1] - by) * n, by + (p[0] - bx) * n + (p[1] - by) * c, p[2]] });
      }
      const bike = (pre, alpha) => {
        const pass = () => parts.forEach(([g, m]) => { gl.uniformMatrix4fv(prog.u.uM, false, pre ? mul(pre, m) : m); gl.bindVertexArray(g.vao); gl.drawElements(gl.TRIANGLES, g.n, gl.UNSIGNED_INT, 0); });
        gl.useProgram(prog.p); gl.uniformMatrix4fv(prog.u.uP, false, cam.P); gl.uniformMatrix4fv(prog.u.uV, false, cam.V); gl.uniform3fv(prog.u.uPaint, s.paint); gl.uniform3fv(prog.u.uAcc, Math.max(...s.paint) - Math.min(...s.paint) < 0.12 ? [0.78, 0.02, 0.03] : [0.72, 0.74, 0.8]); gl.uniform3fv(prog.u.uFrame, rangka(s.paint)); gl.uniform1f(prog.u.uA, alpha); gl.uniform1f(prog.u.uLamp, s.lamp);
        if (alpha < 1) { gl.colorMask(false, false, false, false); pass(); gl.colorMask(true, true, true, true); gl.depthFunc(gl.LEQUAL); }
        pass(); gl.depthFunc(gl.LEQUAL);
        gl.useProgram(tex.p); gl.uniformMatrix4fv(tex.u.uP, false, cam.P); gl.uniformMatrix4fv(tex.u.uV, false, cam.V); gl.uniformMatrix4fv(tex.u.uM, false, pre ? mul(pre, parts[0][1]) : parts[0][1]); gl.uniform1f(tex.u.uA, alpha);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, plateTex); gl.uniform1i(tex.u.uTx, 0); gl.bindVertexArray(model.pvao); gl.drawArrays(gl.TRIANGLES, 0, 12);
        if (naikMotor) { const mm = mul(at, lean); org.gambar(cam.P, cam.V, pre ? mul(pre, mm) : mm, aksen(s.paint), Math.min(1, s.orang * 1.15) * alpha); }
      };
      gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      if (polos) { bike(null, 1); return; }
      bike(scaleY(-1), terang ? 0.3 : 0.5);
      gl.disable(gl.DEPTH_TEST); gl.useProgram(floor.p); gl.uniformMatrix4fv(floor.u.uP, false, cam.P); gl.uniformMatrix4fv(floor.u.uV, false, cam.V);
      gl.uniform1f(floor.u.uX, s.x); gl.uniform2f(floor.u.uAx, model.F[0], model.B[0]); gl.uniform1f(floor.u.uN, cur.seg.length); gl.uniform1f(floor.u.uT, s.ring); gl.uniform1f(floor.u.uL, terang);
      const seg = new Float32Array(64); cur.seg.slice(0, 16).forEach((q, i) => seg.set([q.c[0], q.c[1], q.c[2], q.p], i * 4)); gl.uniform4fv(floor.u.uS, seg);
      gl.bindVertexArray(floorVao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT);
      bike(null, 1);
      if (fr.pudar) {
        const k = fr.sorot || fr.pudar, m = (i) => (fr.pudar[i] + (k[i] - fr.pudar[i]) * s.z) / 100;
        gl.disable(gl.DEPTH_TEST); gl.blendFunc(gl.ZERO, gl.SRC_ALPHA); gl.useProgram(fade.p); gl.uniform1f(fade.u.uA0, m(0)); gl.uniform1f(fade.u.uB, m(1));
        gl.bindVertexArray(null); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      placeSpots(cam);
    }
    /** Penanda servis menempel pada bagian motornya; label yang bertabrakan disembunyikan menurut urutan kepentingan. */
    function placeSpots(cam) {
      const used = [], show = Math.abs(s.x) < 0.25 && !s.pergi && (s.kec < 2 || opsi.labelTetap && opsi.labelTetap());
      let badan = null;
      if (org && org.badan && s.orang > 0.5 && orangSiap === cur.jenis) {
        const k = ppmNow(), t = org.badan.map((p) => { const m = cam.V, e = [0, 1, 2].map((r) => m[r] * (p[0] + s.x) + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r]); return [((cam.P[0] * e[0] + cam.P[8] * e[2]) / -e[2] * 0.5 + 0.5) * W, (0.5 - (cam.P[5] * e[1] + cam.P[9] * e[2]) / -e[2] * 0.5) * H]; }), x = t.map((q) => q[0]);
        badan = [Math.min(...x) - k * 0.13, t[0][1] - k * 0.17, Math.max(...x) + k * 0.13, t[2][1] - k * 0.04];
      }
      const cl = Math.cos(s.angkat), sl = Math.sin(s.angkat), bx = model.B[0], by = model.B[1];
      spots.forEach((o) => {
        const p0 = model.anchors[o.part];
        o.px = null;
        if (!p0) { o.el.hidden = true; return; }
        const p = s.angkat ? [bx + (p0[0] - bx) * cl - (p0[1] - by) * sl, by + (p0[0] - bx) * sl + (p0[1] - by) * cl, p0[2]] : p0;
        o.utama = s.sorot ? o.part === s.sorot : o.big;
        const v = [p[0] + s.x, p[1], p[2]], m = cam.V, e = [0, 1, 2].map((r) => m[r] * v[0] + m[4 + r] * v[1] + m[8 + r] * v[2] + m[12 + r]);
        const x = (cam.P[0] * e[0] + cam.P[8] * e[2]) / -e[2], y = (cam.P[5] * e[1] + cam.P[9] * e[2]) / -e[2];
        const px = (x * 0.5 + 0.5) * W, py = (0.5 - y * 0.5) * H;
        o.px = px; o.py = py; o.far = (cam.eye[2] > 0 ? 1 : -1) * p[2] < -0.02 && Math.abs(cam.eye[2]) > 0.7;
      });
      spots.forEach((o) => {
        if (o.px == null) return;
        const px = o.px, py = o.py, far = o.far;
        // Label mengarah keluar dari motor; bila tidak muat di sisi itu, pindah ke sisi lain.
        const bw = o.w || (o.w = o.el.querySelector('span').offsetWidth), L0 = fr.x - fr.w / 2 - 6, R0 = Math.min(W - 4, fr.x + fr.w / 2 + 40);
        const at = (l, d) => l ? [px - bw + 16, py - 21 + d, px + 16, py + 21 + d] : [px - 16, py - 21 + d, px - 16 + bw, py + 21 + d];
        const fits = (b) => b[0] > L0 && b[2] < R0 && b[1] > Math.max(4, fr.y - fr.h / 2 + 2) && b[3] < Math.min(H - 4, fr.y + fr.h / 2 + 10), kena = (b, c) => b[0] < c[2] && b[2] > c[0] && b[1] < c[3] && b[3] > c[1];
        const bebas = (b) => !(gas && !s.sorot && kena(b, gas)) && !(badan && kena(b, badan)) && !used.some((c) => kena(b, c)) && !spots.some((q) => q !== o && q.utama && q.px != null && !q.far && kena(b, [q.px - 11, q.py - 11, q.px + 11, q.py + 11]));
        let left = px < fr.x, label = false;
        if (o.utama && !far && show) {
          // Tempat terakhir dicoba lebih dulu supaya label tidak melompat-lompat saat motor berayun.
          const coba = o.at ? [o.at] : [];
          [0, -52, 52, -104, 104].forEach((d) => coba.push([left, d], [!left, d]));
          const ok = coba.find(([l, d]) => { const b = at(l, d); return fits(b) && bebas(b); });
          o.at = ok || null;
          if (ok) { left = ok[0]; label = true; used.push(at(ok[0], ok[1])); if (o.dy !== ok[1]) { o.dy = ok[1]; o.el.style.setProperty('--dy', ok[1] + 'px'); o.el.style.setProperty('--tg', Math.abs(ok[1]) + 'px'); o.el.style.setProperty('--ty', Math.min(0, ok[1]) + 'px'); } }
        }
        if (!label && o.dy) { o.dy = 0; ['--dy', '--tg', '--ty'].forEach((k) => o.el.style.removeProperty(k)); }

        const tempat = 'translate(' + px.toFixed(1) + 'px,' + py.toFixed(1) + 'px)';
        if (o.tempat !== tempat) o.el.style.transform = o.tempat = tempat;
        o.el.classList.toggle('kiri', left); o.el.classList.toggle('label', label); o.el.classList.toggle('jauh', far); o.el.classList.toggle('siap', show && (!s.sorot || o.utama));
      });
    }

    // ---------- Gerak ----------
    let raf = 0, prev = 0;
    function wake() { s.dirty = true; if (!raf && !dead && host) { prev = 0; raf = requestAnimationFrame(tick); } }
    function tick(now) {
      raf = 0;
      if (dead || !host || !visible || document.hidden || !W) return;
      // Layar 120/144 Hz: motor cukup digambar tiap dua bingkai, sisanya untuk halaman.
      if (prev && now - prev < 10) { raf = requestAnimationFrame(tick); return; }
      const lama = prev ? (now - prev) / 1000 : 0.016, dt = Math.min(0.05, lama); prev = now;
      // Perangkat yang terus tertinggal mendapat gambar sedikit lebih kasar, bukan gerak yang patah-patah.
      lambat = lama > 0.027 ? lambat + 1 : Math.max(0, lambat - 0.5);
      if (lambat > 12 && mutu > 0.6) { mutu -= 0.14; lambat = 0; }
      const ok = opsi.gerak();
      let busy = false;
      if (s.anim) { busy = true; if (s.anim(Math.min(0.4, lama))) s.anim = null; }   // selesai tepat waktu juga di perangkat lambat
      for (let i = 0; i < 3; i++) { const d = s.goal[i] - s.paint[i]; if (Math.abs(d) > 0.002) { s.paint[i] += d * Math.min(1, dt * 7); busy = true; } else s.paint[i] = s.goal[i]; }
      if (s.ring < 1 && Math.abs(s.x) < 0.3) { s.ring = ok ? Math.min(1, s.ring + dt * 1.1) : 1; busy = true; }
      if ((s.tarik || s.kec > 0) && !s.anim && !s.x) {
        // Gas ditahan: motor melaju di tempat, jalan dan pemandangan yang bergerak.
        busy = true; s.idle = 0;
        // Kecepatan mengikuti data motornya (laju.js); gerak jalan di layar dimampatkan supaya motor kencang tetap enak dilihat.
        const pl = cur.laju || (cur.laju = window.MCLaju.profil({ jenis: cur.jenis === 'aerox' ? 'matic' : cur.jenis, bentuk: cur.jenis }));
        // Waktu sebenarnya dipakai (dalam langkah kecil), jadi kecepatan naik sama cepatnya di perangkat lambat.
        let rpm = 0; for (let sisa = Math.min(0.4, lama); sisa > 0; sisa -= 0.02) rpm = window.MCLaju.langkah(tg, pl, Math.min(0.02, sisa), s.tarik);
        s.kec = tg.k ? 14 * Math.pow(tg.k / 118, 0.75) : 0;
        const v = tg.k / pl.puncak, sorong = s.tarik ? clamp(0.05 + pl.A * 0.0045, 0.08, 0.25) * Math.pow(1 - v, 2.6) * Math.min(1, s.kec / 1.4) * (tg.jeda > 0 ? 0.3 : 1) : -0.025 * Math.min(1, s.kec / 5);
        s.angkat += (sorong - s.angkat) * Math.min(1, dt * 5);
        s.getar = s.kec ? Math.sin(now * 0.055) * 0.0022 * (0.4 + v) : 0;
        if (!s.kec) s.angkat = 0;
        // Putaran roda per gambar dibatasi agar tidak tampak berputar mundur.
        s.dist += Math.min(s.kec * dt, 0.14);
        if (s.tarik && !s.drag && !s.sorot) {
          const sisi = Math.cos(s.base) >= 0 ? 0.4 : Math.PI - 0.4, dekat = s.base + Math.atan2(Math.sin(sisi - s.base), Math.cos(sisi - s.base));
          s.vy = 0; s.base += (dekat - s.base) * Math.min(1, dt * 1.6);
        }
        if (opsi.jalan) opsi.jalan(v, s.kec * dt * Math.cos(s.yaw) * ppmNow(), dt, { km: tg.k, rpm, kec: s.kec, puncak: pl.puncak, jeda: tg.jeda > 0 });
      }
      if (org) {
        const og = adaOrang() ? 1 : 0;
        if (og && orangSiap !== cur.jenis) { if (org.muat(cur.jenis)) { const jalan = !!s.anim && Math.abs(s.x) > 1; orangSiap = cur.jenis; org.mulai(jalan); if (!jalan && ok && Math.abs(s.x) < 1) s.orang = 0; } }
        if (s.orang !== og) { s.orang = !ok || Math.abs(og - s.orang) < 0.004 ? og : s.orang + (og - s.orang) * Math.min(1, dt * 4.2); busy = true; }
        s.vx += ((s.x - s.kx) / Math.max(dt, 0.004) - s.vx) * Math.min(1, dt * 14); s.kx = s.x; if (Math.abs(s.vx) < 0.01) s.vx = 0;
        if (og || s.orang > 0) { org.sisi(Math.cos(s.yaw) >= 0 ? 1 : -1); if (org.langkah(dt, Math.max(s.kec, Math.abs(s.vx) * 2.2), ok)) busy = true; }
        // Melaju: motor meliuk ringan ke kiri dan kanan, badan mengimbangi
        const mg = ok && og && s.kec > 1 ? Math.sin(s.dist * 0.085) * 0.055 * Math.min(1, s.kec / 9) : 0;
        if (s.miring !== mg) { s.miring = Math.abs(mg - s.miring) < 0.0004 ? mg : s.miring + (mg - s.miring) * Math.min(1, dt * 3); busy = true; }
      }
      const zg = s.sorot ? 1 : 0;
      if (s.z !== zg) { s.z = !ok || Math.abs(zg - s.z) < 0.003 ? zg : s.z + (zg - s.z) * Math.min(1, dt * 3.4); busy = true; }
      if (s.sorot && model.anchors[s.sorot]) for (let i = 0; i < 3; i++) { const d = model.anchors[s.sorot][i] - s.fp[i]; if (Math.abs(d) > 0.002) { s.fp[i] += ok ? d * Math.min(1, dt * 3.8) : d; busy = true; } }
      if (!s.drag) {
        if (Math.abs(s.vy) > 0.02) { s.yaw += s.vy * dt; s.vy *= Math.exp(-dt * 3.2); busy = true; s.idle = 0; s.base = s.yaw; }
        else if (ok) {
          // Diam: kamera berayun pelan di sekitar posisi terakhir.
          // Selama halaman digulir, motor yang sedang diam tidak digambar ulang.
          if (!busy && !s.dirty && now - digulir < 160) { halus = 0; raf = requestAnimationFrame(tick); return; }
          halus = Math.min(1, halus + dt / 0.8);
          s.vy = 0; s.idle += dt * halus; busy = s.idle < 60 || busy;   // berhenti setelah semenit agar hemat baterai
          const want = s.base + Math.sin(s.idle * 0.42) * 0.17 * Math.min(1, s.idle / 2);
          s.yaw += (want - s.yaw) * Math.min(1, dt * 2.5); if (Math.abs(want - s.yaw) > 0.01) busy = true;
          s.pitch += (s.basePitch + Math.sin(s.idle * 0.31) * 0.025 - s.pitch) * Math.min(1, dt * 2);
        }
      } else busy = true;
      const wantSteer = s.kec && ok && !s.anim ? s.miring * 0.9 : s.anim || !ok ? 0 : s.orang > 0.5 ? clamp(s.vy * 0.05 + Math.sin(s.idle * 0.4) * 0.035, -0.12, 0.12) : clamp(s.vy * 0.12 + Math.sin(s.idle * 0.55) * 0.09, -0.4, 0.4);
      s.steer += (wantSteer - s.steer) * Math.min(1, dt * 4);
      if (busy || s.dirty) { s.dirty = false; draw(); }
      if (busy) raf = requestAnimationFrame(tick);
    }
    function ride(from, to, dur, ease, done) {
      let t = 0; const d0 = s.dist;
      s.anim = (dt) => {
        t = Math.min(1, t + dt / dur);
        const e = ease(t), v = (ease(Math.min(1, t + 0.01)) - e) * 100 * (to - from) / dur;
        s.x = from + (to - from) * e; s.dist = d0 + (s.x - from);
        s.dive = to === 0 ? -0.05 * Math.sin(Math.PI * clamp((t - 0.35) / 0.65, 0, 1)) * Math.min(1, Math.abs(v)) : 0.05 * Math.min(1, t * 3);
        if (t < 1) return false;
        s.x = to; s.dive = 0; spots.forEach((o) => { o.at = null; }); if (done) return done() !== true; return true;
      };
      wake();
    }
    /** Motor menunggu di luar panggung sampai pengendaranya siap (paling lama 2,5 detik), lalu masuk bersama. */
    function enter() {
      // Di halaman depan ketiga jenis motor bisa dipilih, jadi disiapkan lebih dulu.
      if (org && adaOrang() && opsi.labelTetap && opsi.labelTetap()) setTimeout(() => ['bebek', 'sport'].forEach((j) => org.siapkan(j)), 2500);
      if (org && opsi.gerak() && adaOrang() && !org.siap(cur.jenis)) {
        const batas = performance.now() + 2500; s.ring = 0; s.x = s.kx = -4.4;
        s.anim = () => { if (org.siap(cur.jenis) || performance.now() > batas) masukPanggung(); return false; };
        wake(); return;
      }
      masukPanggung();
    }
    function masukPanggung() { s.ring = 0; if (!opsi.gerak()) { s.x = 0; s.ring = 1; s.anim = null; wake(); return; } s.x = s.kx = -4.4; s.vx = 6; if (org && orangSiap === cur.jenis) org.mulai(true); ride(-4.4, 0, 1.9, easeOut, () => { if (org && s.orang > 0.5) setTimeout(() => { if (!s.kec && !s.anim && s.orang > 0.5) { org.sapa(); wake(); } }, 650); }); }

    canvas.addEventListener('pointerdown', (e) => { if (e.button) return; s.drag = { x: e.clientX, y: e.clientY, t: performance.now() }; s.vy = 0; try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* penunjuk sudah lepas */ } canvas.classList.add('pegang'); wake(); });
    canvas.addEventListener('pointermove', (e) => {
      if (!s.drag) return;
      const n = performance.now(), dx = e.clientX - s.drag.x, dy = e.clientY - s.drag.y, dt = Math.max(8, n - s.drag.t) / 1000;
      s.yaw -= dx * 0.0085; s.vy = s.vy * 0.6 - dx * 0.0085 / dt * 0.4;
      if (e.pointerType === 'mouse') { s.pitch = clamp(s.pitch + dy * 0.004, 0.02, 0.75); s.basePitch = s.pitch; }
      s.drag = { x: e.clientX, y: e.clientY, t: n }; s.base = s.yaw; if (Math.abs(dx) > 1 && opsi.diputar) opsi.diputar(); wake();
    });
    const berhenti = () => { if (!s.kec && !s.tarik) return; s.tarik = false; s.kec = 0; tg.k = 0; tg.g = 1; tg.jeda = 0; s.angkat = 0; s.getar = 0; s.miring = 0; if (opsi.jalan) opsi.jalan(0, 0, 0); };
    /** Kamera menghadap bagian yang disorot. */
    const hadap = () => {
      const a = s.sorot && model && model.anchors[s.sorot]; if (!a) return;
      const y = a[2] < 0 ? Math.PI - 0.42 : 0.42 + clamp(a[0], -0.4, 0.5) * 0.5;
      s.vy = 0; s.idle = 0; s.base += Math.atan2(Math.sin(y - s.base), Math.cos(y - s.base)); s.basePitch = 0.13;
      if (!opsi.gerak()) { s.yaw = s.base; s.fp = a.slice(); }
    };
    const lepas = () => { if (!s.drag) return; if (performance.now() - s.drag.t > 90 || !opsi.gerak()) s.vy = 0; s.vy = clamp(s.vy, -7, 7); s.drag = null; s.base = s.yaw; s.idle = 0; canvas.classList.remove('pegang'); wake(); };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((n) => canvas.addEventListener(n, lepas));
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); model = null; });
    canvas.addEventListener('webglcontextrestored', () => { init(); const c = Object.assign({}, cur); cur.jenis = ''; api.set(c); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });

    let gas = null;
    function measure() {
      if (!host) return;
      const a = host.getBoundingClientRect(), b = focus.getBoundingClientRect();
      const gaya = getComputedStyle(host), dua = (n) => { const q = gaya.getPropertyValue(n).trim().split(/\s+/).map(Number); return q.length === 2 && q[1] > q[0] ? q : null; };
      W = a.width; H = a.height; fr = { x: b.left - a.left + b.width / 2, y: b.top - a.top + b.height / 2, w: b.width, h: b.height, pudar: dua('--pudar'), sorot: dua('--pudar-sorot') };
      // Garis cakrawala pemandangan sedikit di atas lantai motor; tombol gas di tepi bawah motor.
      const dasar = ppmDasar(), lebih = parseFloat(gaya.getPropertyValue('--ruang-atas')) || 0, lantai = fr.y + 0.5 * dasar;
      fr.ppmO = Math.min(dasar, (lantai - Math.max(6, fr.y - fr.h / 2 - lebih)) / 1.8);
      host.style.setProperty('--ufuk', (fr.y + dasar * 0.2).toFixed(1) + 'px'); host.style.setProperty('--fx', fr.x.toFixed(1) + 'px'); host.style.setProperty('--fy', (fr.y + fr.h / 2).toFixed(1) + 'px');
      if (opsi.tata) opsi.tata(host);
      // Tombol gas adalah daerah terlarang untuk label.
      const g = host.querySelector('.gas-baris'), gr = g && g.getBoundingClientRect();
      gas = gr && gr.width ? [gr.left - a.left - 4, gr.top - a.top - 4, gr.right - a.left + 4, gr.bottom - a.top + 4] : null;
      spots.forEach((o) => { o.w = 0; o.at = null; });
      wake();
    }
    const api = {
      canvas,
      /** Memasang kanvas (yang sama) ke halaman yang baru digambar. */
      attach(el, fokus, tanda) {
        if (host !== el) { berhenti(); s.sorot = null; s.z = 0; }
        host = el; focus = fokus; el.prepend(canvas);
        spots = tanda || [];
        if (ro) ro.disconnect(); if (io) io.disconnect();
        ro = new ResizeObserver(measure); ro.observe(el); ro.observe(fokus);
        io = new IntersectionObserver((en) => { visible = en[en.length - 1].isIntersecting; if (visible) wake(); else berhenti(); }); io.observe(el);
        visible = true; measure();
      },
      detach() { berhenti(); if (ro) ro.disconnect(); if (io) io.disconnect(); host = null; spots = []; if (raf) cancelAnimationFrame(raf); raf = 0; },
      /** data: { jenis, warna '#rrggbb', plat, seg: [{c:'#rrggbb', p:0..1}], sisi: 1|-1 } ; masuk: motor melaju masuk panggung. */
      set(d, masuk) {
        const swap = d.jenis !== cur.jenis || masuk;
        const apply = () => {
          if (d.jenis !== cur.jenis || !model) model = load(d.jenis);
          if (org && host && opsi.orang && opsi.orang(host) && !s.sorot && orangSiap !== d.jenis) { orangSiap = org.muat(d.jenis) ? d.jenis : ''; s.orang = 1; }
          if (d.plat !== cur.plat || swap) drawPlate(d.plat || 'MOTOPIT');
          s.goal = lin(d.warna); if (swap) s.paint = s.goal.slice();
          cur.jenis = d.jenis; cur.warna = d.warna; cur.plat = d.plat; cur.laju = d.laju || null; if (opsi.mesinBaru && host) opsi.mesinBaru((cur.laju || window.MCLaju.profil({ jenis: cur.jenis === 'aerox' ? 'matic' : cur.jenis, bentuk: cur.jenis })).mesin);
          cur.seg = d.seg.map((q) => ({ c: typeof q.c === 'string' ? [1, 3, 5].map((i) => parseInt(q.c.slice(i, i + 2), 16) / 255) : q.c, p: q.p }));
        };
        if (!swap) { apply(); wake(); return; }
        const datang = () => { s.pergi = false; apply(); const y = d.sisi < 0 ? Math.PI - 0.6 : 0.6; s.base = y; s.yaw = opsi.gerak() ? y - 0.5 * (d.sisi < 0 ? -1 : 1) : y; s.basePitch = s.pitch = 0.17; s.vy = 0; s.idle = 0; hadap(); enter(); };
        if (model && host && opsi.gerak() && masuk === 'ganti') s.pergi = true, ride(s.x, 4.6, 0.62, (t) => t * t * t, () => { s.anim = null; datang(); return true; });
        else datang();
      },
      /** Roda berputar sebentar, misalnya setelah odometer diperbarui atau digeser. */
      gas(m) { if (!opsi.gerak() || s.kec) return; let left = clamp(m, -6, 6); if (s.x) return; s.anim = (dt) => { const d = left * Math.min(1, dt * 5); s.dist += d; left -= d; return Math.abs(left) < 0.01; }; wake(); },
      /** Memotret motor (tanpa lantai) ke kanvas 2D, lalu mengembalikan panggung seperti semula. */
      potret(kanvas, d, yaw) {
        if (dead || gl.isContextLost()) return false;
        const simpan = [W, H, fr, model, Object.assign({}, s)], dpr = Math.min(window.devicePixelRatio || 1, 2);
        W = kanvas.width / dpr; H = kanvas.height / dpr; fr = { x: W / 2, y: H / 2, w: W * 0.98, h: H * 0.98, ppmO: 1 };
        model = load(d.jenis); drawPlate(d.plat || 'MOTOPIT');
        Object.assign(s, { x: 0, dive: 0, angkat: 0, getar: 0, miring: 0, orang: 0, z: 0, steer: 0.12, dist: 0, yaw, pitch: 0.12, paint: lin(d.warna), lamp: 1 });
        polos = true;
        try { draw(); const g = kanvas.getContext('2d'); g.clearRect(0, 0, kanvas.width, kanvas.height); g.drawImage(canvas, 0, 0, kanvas.width, kanvas.height); } finally {
          polos = false; [W, H, fr, model] = simpan; Object.assign(s, simpan[4]);
          if (cur.jenis) drawPlate(cur.plat || 'MOTOPIT');
          if (host && model && W) draw();
        }
        return true;
      },
      /** Gas ditahan (true) atau dilepas (false). */
      laju(ya) { if (ya && !opsi.gerak()) return; s.tarik = !!ya; wake(); },
      /** Kamera mendekat ke satu bagian motor; null = kembali melihat seluruh motor. */
      sorot(part) {
        if (part === s.sorot) return;
        const dulu = s.sorot; s.sorot = part || null;
        spots.forEach((o) => { o.at = null; });
        if (s.sorot) { if (!dulu && s.z < 0.05 && model && model.anchors[part]) s.fp = model.anchors[part].slice(); hadap(); }
        else { s.idle = 0; s.basePitch = 0.17; s.base += Math.atan2(Math.sin(0.6 - s.base), Math.cos(0.6 - s.base)); }
        wake();
      },
      /** Dipanggil setiap halaman digulir. */
      gulir() { digulir = performance.now(); },
      /** Warna lantai mengikuti tema halaman. */
      tema(t) { terang = t ? 1 : 0; wake(); },
      putar(d) { s.base += d; s.idle = 0; if (!opsi.gerak()) s.yaw = s.base; wake(); },
      wake, get info() { return { tri: model && model.tri, W, H, yaw: s.yaw, x: s.x }; }, _s: s
    };
    try { init(); } catch (e) { console.error(e); return null; }
    return api;
  }

  window.MC3D = { create };
})();
