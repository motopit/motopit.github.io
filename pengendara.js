/* MotoPit — pengendara 3D (WebGL2, tanpa pustaka).
   Tubuhnya satu permukaan utuh dari rumus jarak (bukan tabung yang disambung), lalu dibengkokkan oleh 15 tulang.
   Tangan dan kaki mengikuti stang, pijakan, dan tanah lewat hitungan sendi. Tokohnya rekaan, bukan tiruan orang sungguhan.
   Satuan meter: x ke depan, y ke atas, z ke sisi kanan motor. */
(function () {
  'use strict';

  /** Seluruh hitungan bentuk tubuh. Berdiri sendiri supaya bisa dijalankan di proses latar (Worker) tanpa menahan halaman. */
  function geometri() {
  const add = (a, b, k) => { k = k == null ? 1 : k; return [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]; };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = (a) => Math.hypot(a[0], a[1], a[2]);
  const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const halus = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const lin = (h) => [1, 3, 5].map((i) => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2));

  /** Kerangka tulang: X searah tulang, Y mendekati petunjuk. */
  function rangka(o, x, y) { const X = norm(x), Z = norm(cross(X, y)), Y = cross(Z, X); return [X[0], X[1], X[2], 0, Y[0], Y[1], Y[2], 0, Z[0], Z[1], Z[2], 0, o[0], o[1], o[2], 1]; }
  const ke = (F, p) => { const d = [p[0] - F[12], p[1] - F[13], p[2] - F[14]]; return [d[0] * F[0] + d[1] * F[1] + d[2] * F[2], d[0] * F[4] + d[1] * F[5] + d[2] * F[6], d[0] * F[8] + d[1] * F[9] + d[2] * F[10]]; };
  const dari = (F, l) => [0, 1, 2].map((i) => F[i] * l[0] + F[4 + i] * l[1] + F[8 + i] * l[2] + F[12 + i]);
  /** out = A * kebalikan(B), keduanya kaku. */
  function alih(A, B, out, at) {
    for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) out[at + c * 4 + r] = A[r] * B[c] + A[4 + r] * B[4 + c] + A[8 + r] * B[8 + c];
    for (let r = 0; r < 3; r++) out[at + 12 + r] = A[12 + r] - (out[at + r] * B[12] + out[at + 4 + r] * B[13] + out[at + 8 + r] * B[14]);
    out[at + 3] = out[at + 7] = out[at + 11] = 0; out[at + 15] = 1;
  }

  // ---------- Ukuran tubuh (tinggi sekitar 170 cm) ----------
  const U = { pinggul: 0.088, paha: 0.405, betis: 0.395, lengan: 0.275, hasta: 0.25, telapak: 0.074, panggul: 0.15, dada: 0.33, bahu: 0.17, sendiBahu: 0.262 };
  const T = { PANGGUL: 0, DADA: 1, KEPALA: 2, LKA: 3, HKA: 4, TKA: 5, LKI: 6, HKI: 7, TKI: 8, PKA: 9, BKA: 10, KKA: 11, PKI: 12, BKI: 13, KKI: 14 };

  /** Tempat duduk, pegangan, dan pijakan tiap motor. miring: [diam, melaju] dalam radian. */
  const DUDUK = {
    aerox: { pinggul: [-0.262, 0.868], pegang: [[0.25, 1.013, 0.185], [0.225, 1.009, 0.335]], kaki: [0.12, 0.378, 0.226], tapak: 0.04, turun: [-0.12, -0.36], miring: [0.1, 0.3], siku: [-0.35, -1, 0.5], lutut: 0.32 },
    matic: { pinggul: [-0.31, 0.868], pegang: [[0.335, 0.985, 0.195], [0.31, 0.983, 0.335]], kaki: [0.12, 0.474, 0.115], tapak: 0.05, turun: [-0.14, -0.34], miring: [0.1, 0.28], siku: [-0.35, -1, 0.45], lutut: 0.2 },
    bebek: { pinggul: [-0.29, 0.888], pegang: [[0.35, 0.985, 0.19], [0.325, 0.983, 0.33]], kaki: [-0.075, 0.386, 0.185], tapak: -0.04, turun: [-0.14, -0.35], miring: [0.12, 0.34], siku: [-0.3, -1, 0.55], lutut: 0.3 },
    sport: { pinggul: [-0.3, 0.888], pegang: [[0.413, 0.832, 0.185], [0.352, 0.8, 0.325]], kaki: [-0.385, 0.47, 0.196], tapak: -0.36, turun: [-0.12, -0.36], miring: [0.66, 0.98], siku: [-0.1, -0.7, 0.85], lutut: 0.34 }
  };

  /** Sendi tengah dari dua tulang; kutub = arah sendi menekuk. */
  function sendi(a, c, l1, l2, kutub) {
    const d = sub(c, a), L0 = len(d) || 1e-6, h = [d[0] / L0, d[1] / L0, d[2] / L0], L = clamp(L0, Math.abs(l1 - l2) + 0.01, l1 + l2 - 0.0015);
    const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), t = Math.sqrt(Math.max(0, l1 * l1 - x * x)), n = norm(sub(kutub, h.map((v) => v * dot(kutub, h))));
    return { m: add(add(a, h, x), n, t), c: add(a, h, L), n };
  }

  /** Sikap -> 15 kerangka tulang. */
  function tulang(q) {
    const F = [], cr = Math.cos(q.guling), sr = Math.sin(q.guling);
    const arah = (a) => { const y = Math.cos(a); return [Math.sin(a), y * cr, y * sr]; };
    const H = q.pinggul, u1 = arah(q.a1), depan = norm([Math.cos(q.a1), -Math.sin(q.a1) * cr, 0]);
    F[T.PANGGUL] = rangka(H, u1, depan);
    const W = add(H, u1, U.panggul), u2 = arah(q.a2), dp = norm([Math.cos(q.a2) * Math.cos(q.puntir), -Math.sin(q.a2) * cr, Math.sin(q.puntir)]);
    const C = F[T.DADA] = rangka(W, u2, dp), N = dari(C, [U.dada, 0.005, 0]);
    // Kepala menjaga pandangan ke depan
    const cy = Math.cos(q.toleh), sy = Math.sin(q.toleh), cp = Math.cos(q.angguk), sp = Math.sin(q.angguk);
    const muka = [cy * cp, sp, sy * cp], atas = norm([-cy * sp, cp, -sy * sp + Math.sin(q.guling * 0.4)]), leher = norm(add(u2.map((v) => v * 0.75), atas));
    F[T.KEPALA] = rangka(add(add(N, leher, 0.07), atas, 0.078), muka, atas);
    [1, -1].forEach((s) => {
      const ka = s > 0, S = dari(C, [U.sendiBahu + q.angkatBahu, 0.012 + q.maju, -U.bahu * s]), g = ka ? q.gKa : q.gKi, sumbu = ka ? q.sKa : q.sKi;
      let off = sub(S, g); off = norm(sub(off, sumbu.map((v) => v * dot(off, sumbu)))); off = norm(mix(off, [-1, 0.12, 0], 0.5));
      if (!ka && q.arahKi) off = q.arahKi;
      const R = sendi(S, add(g, off, U.telapak), U.lengan, U.hasta, [q.siku[0], q.siku[1], q.siku[2] * s]), i = ka ? T.LKA : T.LKI;
      F[i] = rangka(S, sub(R.m, S), R.n); F[i + 1] = rangka(R.m, sub(R.c, R.m), R.n);
      const X = [-off[0], -off[1], -off[2]]; F[i + 2] = rangka(add(R.c, X, U.telapak), X, cross(sumbu, X));
      const P = dari(F[T.PANGGUL], [0, 0, -U.pinggul * s]), A = ka ? q.aKa : q.aKi, K = sendi(P, A, U.paha, U.betis, [1, 0.25, (ka ? q.lutut : q.lututKi) * s]), j = ka ? T.PKA : T.PKI, tp = ka ? q.tKa : q.tKi;
      F[j] = rangka(P, sub(K.m, P), K.n); F[j + 1] = rangka(K.m, sub(K.c, K.m), K.n);
      F[j + 2] = rangka(K.c, [Math.cos(tp), Math.sin(tp), 0.16 * s], [0, 1, 0]);
    });
    return F;
  }

  // ---------- Rumus jarak ----------
  function kerucut(a, b, r1, r2) {
    const x0 = b[0] - a[0], y0 = b[1] - a[1], z0 = b[2] - a[2], l2 = x0 * x0 + y0 * y0 + z0 * z0, rr = r1 - r2, a2 = l2 - rr * rr, il = 1 / l2, sg = Math.sign(rr) * rr * rr;
    return (x, y, z) => {
      const px = x - a[0], py = y - a[1], pz = z - a[2], Y = px * x0 + py * y0 + pz * z0, Z = Y - l2, qx = px * l2 - x0 * Y, qy = py * l2 - y0 * Y, qz = pz * l2 - z0 * Y;
      const x2 = qx * qx + qy * qy + qz * qz, y2 = Y * Y * l2, z2 = Z * Z * l2, k = sg * x2;
      if (Math.sign(Z) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il - r2;
      if (Math.sign(Y) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il - r1;
      return (Math.sqrt(x2 * a2 * il) + Y * rr) * il - r1;
    };
  }
  function elips(F, c, r) {
    const o = dari(F, c), i0 = 1 / r[0], i1 = 1 / r[1], i2 = 1 / r[2];
    return (x, y, z) => {
      const dx = x - o[0], dy = y - o[1], dz = z - o[2], a = (dx * F[0] + dy * F[1] + dz * F[2]) * i0, b = (dx * F[4] + dy * F[5] + dz * F[6]) * i1, c1 = (dx * F[8] + dy * F[9] + dz * F[10]) * i2;
      const k0 = Math.sqrt(a * a + b * b + c1 * c1), k1 = Math.sqrt(a * a * i0 * i0 + b * b * i1 * i1 + c1 * c1 * i2 * i2);
      return k1 < 1e-9 ? -Math.min(r[0], r[1], r[2]) : k0 * (k0 - 1) / k1;
    };
  }
  const lebur = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
  /** Gabungan mulus dari daftar [tulang, rumus, kelenturan]. */
  const satukan = (L) => (x, y, z) => { let d = L[0][1](x, y, z); for (let i = 1; i < L.length; i++) d = lebur(d, L[i][1](x, y, z), L[i][2]); return d; };

  // Derau halus tiga dimensi untuk lipatan kain
  const acak = (i, j, k) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 2147483647 ^ 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
  function derau(x, y, z) {
    const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = x - i, g = y - j, h = z - k, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), w = h * h * (3 - 2 * h);
    const l = (a, b, t) => a + (b - a) * t;
    return l(l(l(acak(i, j, k), acak(i + 1, j, k), u), l(acak(i, j + 1, k), acak(i + 1, j + 1, k), u), v), l(l(acak(i, j, k + 1), acak(i + 1, j, k + 1), u), l(acak(i, j + 1, k + 1), acak(i + 1, j + 1, k + 1), u), v), w);
  }

  /** Rumus jarak -> jaring segitiga yang rata (surface nets), hanya di dekat permukaan supaya cepat. */
  function kulit(f, lo, hi, h) {
    const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / h / 4) * 4 + 1), nx = n[0], nxy = n[0] * n[1], val = new Float32Array(nxy * n[2]).fill(NaN), cell = new Int32Array(nxy * n[2]).fill(-1);
    const blok = [], X = (i) => lo[0] + i * h, Y = (j) => lo[1] + j * h, Z = (k) => lo[2] + k * h, dekat = h * 5.2;
    for (let k = 0; k < n[2] - 1; k += 4) for (let j = 0; j < n[1] - 1; j += 4) for (let i = 0; i < n[0] - 1; i += 4) {
      if (Math.abs(f(X(i + 2), Y(j + 2), Z(k + 2))) > dekat) continue;
      blok.push([i, j, k]);
      for (let c = 0; c <= 4; c++) for (let b = 0; b <= 4; b++) for (let a = 0; a <= 4; a++) { const id = (k + c) * nxy + (j + b) * nx + i + a; if (val[id] !== val[id]) val[id] = f(X(i + a), Y(j + b), Z(k + c)); }
    }
    const P = [], I = [], S = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]], O = S.map((s) => s[2] * nxy + s[1] * nx + s[0]);
    blok.forEach(([i0, j0, k0]) => {
      for (let c = 0; c < 4; c++) for (let b = 0; b < 4; b++) for (let a = 0; a < 4; a++) {
        const i = i0 + a, j = j0 + b, k = k0 + c, id = k * nxy + j * nx + i; let m = 0;
        for (let q = 0; q < 8; q++) if (val[id + O[q]] < 0) m |= 1 << q;
        if (!m || m === 255) continue;
        let x = 0, y = 0, z = 0, t = 0;
        for (let e = 0; e < 12; e++) { const p = E[e][0], q = E[e][1]; if (((m >> p) & 1) === ((m >> q) & 1)) continue; const u = val[id + O[p]], w = u / (u - val[id + O[q]]); x += S[p][0] + (S[q][0] - S[p][0]) * w; y += S[p][1] + (S[q][1] - S[p][1]) * w; z += S[p][2] + (S[q][2] - S[p][2]) * w; t++; }
        cell[id] = P.length / 3; P.push(X(i + x / t), Y(j + y / t), Z(k + z / t));
      }
    });
    const segi = (a, b, c, d, balik) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (balik) I.push(a, c, b, a, d, c); else I.push(a, b, c, a, c, d); };
    blok.forEach(([i0, j0, k0]) => {
      for (let c = 0; c < 4; c++) for (let b = 0; b < 4; b++) for (let a = 0; a < 4; a++) {
        const id = (k0 + c) * nxy + (j0 + b) * nx + i0 + a, d = val[id] < 0;
        if (cell[id] < 0) continue;
        if (d !== val[id + 1] < 0) segi(cell[id], cell[id - nx], cell[id - nx - nxy], cell[id - nxy], !d);
        if (d !== val[id + nx] < 0) segi(cell[id], cell[id - nxy], cell[id - nxy - 1], cell[id - 1], !d);
        if (d !== val[id + nxy] < 0) segi(cell[id], cell[id - 1], cell[id - 1 - nx], cell[id - nx], !d);
      }
    });
    return { P, I };
  }
  function lereng(f, x, y, z) { const e = 0.0025; return norm([f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)]); }

  // ---------- Bahan. jenis: 1 jaket, 2 jin, 3 helm, 4 kulit (sepatu, sarung tangan), 5 kain leher ----------
  const B = { jaket: [lin('#262B3A'), 0.7, 1], jin: [lin('#28304A'), 0.86, 2], helm: [lin('#E6E1D8'), 0.13, 3], sepatu: [lin('#2B211F'), 0.5, 4], sarung: [lin('#17181F'), 0.55, 4.4], leher: [lin('#14151C'), 0.9, 5] };
  const LANGKAH = 23;   // letak 3, arah 3, warna 3, kasar, jenis, teduh, tiga garis pola, tulang 4, bobot 4

  /**
   * Bangun satu pakaian. L: daftar [tulang, rumus, kelenturan]; f: bentuk akhirnya; semua: bentuk seluruh tubuh (untuk teduh di celah).
   * pola(p, bobot) -> tiga jarak garis pola; lipat(p, bobot) -> tinggi lipatan kain.
   */
  function jahit(out, L, f, semua, kotak, h, bahan, pola, lipat) {
    const { P, I } = kulit(f, kotak[0], kotak[1], h), n = P.length / 3, N = [], W = [];
    for (let i = 0; i < n; i++) {
      let p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], g = lereng(f, p[0], p[1], p[2]);
      p = add(p, g, -clamp(f(p[0], p[1], p[2]), -h, h)); g = lereng(f, p[0], p[1], p[2]);
      const w = {}; let m = 1e9; const d = L.map((q) => { const v = q[1](p[0], p[1], p[2]); if (v < m) m = v; return v; });
      L.forEach((q, k) => { const v = Math.exp((m - d[k]) / 0.021); if (v > 0.004) w[q[0]] = Math.max(w[q[0]] || 0, v); });
      const t = Object.keys(w).map((k) => [+k, w[k]]).sort((a, b) => b[1] - a[1]).slice(0, 4), s = t.reduce((a, b) => a + b[1], 0); t.forEach((q) => { q[1] /= s; }); while (t.length < 4) t.push([0, 0]);
      let ao = 0, bagi = 0; [0.012, 0.03, 0.06, 0.1].forEach((r, k) => { const q = 1 / (1 + k * 0.6); ao += q * clamp(semua(p[0] + g[0] * r, p[1] + g[1] * r, p[2] + g[2] * r) / r, 0, 1); bagi += q; });
      N.push([g, ao / bagi, p]); W.push(t);
      const q = lipat ? add(p, g, lipat(p, t)) : p; P[i * 3] = q[0]; P[i * 3 + 1] = q[1]; P[i * 3 + 2] = q[2];
    }
    // Arah permukaan dihitung ulang supaya lipatan ikut menangkap cahaya
    let G = null;
    if (lipat) {
      G = new Float32Array(n * 3);
      for (let t = 0; t < I.length; t += 3) {
        const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, u = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], v = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]], r = cross(u, v);
        [a, b, c].forEach((q) => { G[q] += r[0]; G[q + 1] += r[1]; G[q + 2] += r[2]; });
      }
    }
    const base = out.v.length / LANGKAH;
    for (let i = 0; i < n; i++) {
      const [g, ao, p] = N[i], t = W[i]; let r = g;
      if (G) { r = norm([G[i * 3], G[i * 3 + 1], G[i * 3 + 2]]); if (dot(r, g) < 0) r = r.map((v) => -v); }
      const q = pola ? pola(p, t, g) : [1, 1, 1];
      out.v.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2], r[0], r[1], r[2], bahan[0][0], bahan[0][1], bahan[0][2], bahan[1], bahan[2], ao, q[0], q[1], q[2], t[0][0], t[1][0], t[2][0], t[3][0], t[0][1], t[1][1], t[2][1], t[3][1]);
    }
    I.forEach((i) => out.i.push(base + i));
  }

  const kotakDari = (titik, r) => [[0, 1, 2].map((i) => Math.min(...titik.map((p) => p[i])) - r), [0, 1, 2].map((i) => Math.max(...titik.map((p) => p[i])) + r)];
  const pusat = (F) => [F[12], F[13], F[14]];

  /** Seluruh tubuh dalam sikap berkendara di motor itu. */
  function bangun(q) {
    const F = tulang(q), P = F[T.PANGGUL], C = F[T.DADA], K = F[T.KEPALA], tubuh = { v: [], i: [] }, tangan = [{ v: [], i: [] }, { v: [], i: [] }];
    const ujung = (F1, l) => dari(F1, [l, 0, 0]);
    // --- Jaket ---
    const J = [[T.DADA, elips(C, [0.14, 0.01, 0], [0.19, 0.13, 0.172]), 0], [T.PANGGUL, elips(P, [0.09, 0.006, 0], [0.16, 0.132, 0.17]), 0.05], [T.DADA, elips(C, [0.2, -0.034, 0], [0.125, 0.104, 0.158]), 0.05]];
    const bahu = [1, -1].map((s) => dari(C, [U.sendiBahu - 0.004, 0.008, -(U.bahu - 0.012) * s]));
    J.push([T.DADA, kerucut(bahu[0], bahu[1], 0.07, 0.07), 0.05], [T.DADA, kerucut(dari(C, [0.27, 0, 0]), dari(C, [0.345, 0.012, 0]), 0.078, 0.066), 0.03]);
    bahu.forEach((b) => J.push([T.DADA, kerucut(dari(C, [0.315, 0, 0]), b, 0.056, 0.056), 0.05]));
    [T.LKA, T.LKI].forEach((i) => {
      const S = pusat(F[i]), E = pusat(F[i + 1]);
      J.push([i, kerucut(S, E, 0.0715, 0.0585), 0.045], [i, elips(F[i], [0.03, 0.012, 0], [0.075, 0.07, 0.068]), 0.03], [i + 1, kerucut(E, dari(F[i + 1], [0.1, 0, 0]), 0.0595, 0.0575), 0.02], [i + 1, kerucut(dari(F[i + 1], [0.1, 0, 0]), dari(F[i + 1], [U.hasta - 0.012, 0, 0]), 0.0575, 0.045), 0.02]);
    });
    const j0 = satukan(J);
    const jaket = (x, y, z) => { const a = j0(x, y, z), b = -((x - P[12]) * P[0] + (y - P[13]) * P[1] + (z - P[14]) * P[2]) - 0.03, c = (x - C[12]) * C[0] + (y - C[13]) * C[1] + (z - C[14]) * C[2] - 0.352; return Math.max(a, b, c); };
    // --- Celana ---
    const D = [[T.PANGGUL, elips(P, [0.02, 0, 0], [0.12, 0.112, 0.15]), 0]];
    [[T.PKA, 1], [T.PKI, -1]].forEach(([i, s]) => {
      const A = pusat(F[i]), Lt = pusat(F[i + 1]), G = F[i + 1];
      D.push([T.PANGGUL, elips(P, [-0.03, -0.034, -0.074 * s], [0.092, 0.092, 0.088]), 0.04], [i, kerucut(A, Lt, 0.09, 0.064), 0.05], [i, elips(F[i], [0.17, 0.012, 0], [0.16, 0.078, 0.074]), 0.04],
        [i + 1, kerucut(Lt, dari(G, [0.14, -0.006, 0]), 0.0635, 0.0635), 0.025], [i + 1, kerucut(dari(G, [0.14, -0.006, 0]), dari(G, [U.betis + 0.03, 0, 0]), 0.0635, 0.058), 0.025]);
    });
    const d0 = satukan(D), potong = [T.BKA, T.BKI].map((i) => F[i]);
    // Ujung celana hanya dipotong di dekat kakinya sendiri
    const celana = (x, y, z) => { let a = d0(x, y, z); potong.forEach((G) => { const l = ke(G, [x, y, z]); if (Math.abs(l[1]) < 0.12 && Math.abs(l[2]) < 0.12) a = Math.max(a, l[0] - U.betis - 0.004); }); return a; };
    const semua = (x, y, z) => Math.min(jaket(x, y, z), celana(x, y, z));

    /** Lipatan kain: melingkari lengan dan kaki, paling dalam di sisi tekukan sendi. */
    const lipatan = (daftar) => (p, w) => {
      let s = 0;
      w.forEach(([i, b]) => {
        const c = daftar[i]; if (!b || !c) return;
        const l = ke(F[i], p), geser = l[1] * 0.55 + l[2] * 0.25, n = derau(l[0] / c.jarak + geser / c.jarak + i * 7.3, l[1] / 0.075 + 3.1, l[2] / 0.075 + i), r = 1 - Math.abs(2 * n - 1);
        let k = c.dasar; (c.sendi || []).forEach(([a, dalam, lebar, sisi]) => { k += dalam * Math.exp(-(((l[0] - a) / lebar) ** 2)) * clamp(0.55 - sisi * l[1] / 0.06 * 0.6, 0.12, 1.15); });
        s += b * k * (r * r * r * 1.15 - 0.42);
      });
      return s;
    };
    const lj = { [T.PANGGUL]: { jarak: 0.055, dasar: 0.007, sendi: [[0.06, 0.012, 0.07, -0.6]] }, [T.DADA]: { jarak: 0.08, dasar: 0.0065, sendi: [[0.02, 0.009, 0.07, -0.6]] } };
    [T.LKA, T.LKI].forEach((i) => { lj[i] = { jarak: 0.05, dasar: 0.0065, sendi: [[U.lengan, 0.017, 0.08, 1], [0.03, 0.006, 0.06, 0.2]] }; lj[i + 1] = { jarak: 0.046, dasar: 0.006, sendi: [[0, 0.017, 0.08, 1], [U.hasta - 0.04, 0.009, 0.045, 0]] }; });
    const lc = { [T.PANGGUL]: { jarak: 0.055, dasar: 0.005 } };
    [T.PKA, T.PKI].forEach((i) => { lc[i] = { jarak: 0.058, dasar: 0.005, sendi: [[0.03, 0.012, 0.09, -0.7], [U.paha, 0.016, 0.09, 1]] }; lc[i + 1] = { jarak: 0.052, dasar: 0.005, sendi: [[0, 0.016, 0.09, 1], [U.betis - 0.03, 0.012, 0.065, 0]] }; });

    // Garis pola jaket: 1 = batas bidang pundak, 2 = ritsleting depan, 3 = manset dan kelim
    const polaJaket = (p, w) => {
      let a = 0; const c = ke(C, p), t = ke(P, p); let tepi = t[0] + 0.012;
      w.forEach(([i, b]) => { if (!b) return; if (i === T.LKA || i === T.LKI) a += b * (ke(F[i], p)[0] - 0.04); else if (i > 2) { const l = ke(F[i], p)[0]; a += b * (l + 0.16); tepi = Math.min(tepi, U.hasta - 0.012 - l + (1 - b) * 0.4); } else a += b * ((i === T.DADA ? 0.165 + Math.abs(c[2]) * 0.42 - c[0] : 0.36) + (c[1] < 0 ? 0.02 : 0)); });
      return [a, c[1] > 0.02 ? c[2] : 0.1, tepi];
    };
    jahit(tubuh, J, jaket, semua, kotakDari([pusat(P), pusat(C), dari(C, [0.36, 0, 0]), pusat(F[T.LKA]), pusat(F[T.LKI]), pusat(F[T.HKA]), pusat(F[T.HKI]), ujung(F[T.HKA], U.hasta), ujung(F[T.HKI], U.hasta)], 0.15), 0.0125, B.jaket, polaJaket, lipatan(lj));
    // Garis pola jin: 1 = jahitan samping, 2 = lutut yang memudar, 3 = kelim bawah
    const polaJin = (p, w) => {
      let a = 0, b = 0, c = 0.2;
      w.forEach(([i, k]) => { if (!k) return; const l = ke(F[i], p), s = i >= T.PKI ? -1 : 1; if (i === T.PANGGUL) { a += k * 0.05; b += k * 0.3; return; } const luar = l[2] * (F[i][10] > 0 ? 1 : -1) * s; a += k * (l[1] + Math.max(0, 0.03 - luar) * 4); const m = i === T.PKA || i === T.PKI; b += k * Math.hypot(m ? l[0] - U.paha : l[0], Math.max(0, 0.05 - l[1]) * 1.5); if (!m) c = Math.min(c, U.betis + 0.004 - l[0] + (1 - k) * 0.4); });
      return [a, b, c];
    };
    jahit(tubuh, D, celana, semua, kotakDari([pusat(P), pusat(F[T.PKA]), pusat(F[T.PKI]), pusat(F[T.BKA]), pusat(F[T.BKI]), ujung(F[T.BKA], U.betis), ujung(F[T.BKI], U.betis)], 0.15), 0.0135, B.jin, polaJin, lipatan(lc));

    // --- Kepala: helm full-face, kaca, dan kain leher ---
    const Id = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
    const tempurung = elips(Id, [-0.008, 0.024, 0], [0.146, 0.133, 0.123]), rahang = kerucut([0.03, -0.045, 0], [0.093, -0.066, 0], 0.103, 0.062), belakang = elips(Id, [-0.045, -0.03, 0], [0.098, 0.085, 0.108]), sirip = elips(Id, [-0.115, 0.082, 0], [0.05, 0.012, 0.055]);
    const lubang = (x, y, z) => { const t = Math.atan2(Math.abs(z), x + 0.03), tengah = 0.018 - 0.012 * t, tinggi = 0.046 - 0.012 * halus(0.5, 1.35, t); return Math.max(Math.abs(y - tengah) - tinggi, (t - 1.36) * 0.12); };
    const ventilasi = (x, y, z) => Math.min(Math.max(Math.abs(y + 0.078) - 0.011, Math.abs(z) - 0.034, 0.08 - x), Math.max(Math.abs(Math.abs(z) - 0.034) - 0.01, Math.abs(x - 0.045) - 0.03, 0.1 - y));
    const helm0 = (x, y, z) => { let d = lebur(lebur(tempurung(x, y, z), rahang(x, y, z), 0.05), belakang(x, y, z), 0.05); d = lebur(d, sirip(x, y, z), 0.022); d += 0.0045 * halus(0.009, -0.007, lubang(x, y, z)) + 0.007 * halus(0.003, -0.005, ventilasi(x, y, z)); return Math.max(d, -(y + 0.118 + x * 0.12)); };
    const helm = (x, y, z) => { const l = ke(K, [x, y, z]); return helm0(l[0], l[1], l[2]); };
    const garis = (p) => { const l = ke(K, p), g = Math.abs(Math.abs(l[2]) - 0.05 - 0.02 * halus(-0.1, 0.1, l[0])) - 0.014, s = Math.max(Math.abs(l[1] + 0.052 + l[0] * 0.35) - 0.017, 0.012 - Math.abs(l[2]) + 0.03); return [lubang(l[0], l[1], l[2]), Math.min(Math.max(g, 0.055 - l[1]), Math.max(s, l[0] - 0.075)), ventilasi(l[0], l[1], l[2])]; };
    jahit(tubuh, [[T.KEPALA, () => 0, 0]], helm, helm, kotakDari([pusat(K)], 0.18), 0.0064, B.helm, garis);
    const Lh = [[T.DADA, kerucut(dari(C, [0.31, 0.004, 0]), dari(C, [0.36, 0.01, 0]), 0.056, 0.054), 0], [T.KEPALA, kerucut(dari(C, [0.36, 0.01, 0]), dari(K, [-0.005, -0.06, 0]), 0.054, 0.062), 0.02]], leher = satukan(Lh);
    jahit(tubuh, Lh, leher, semua, kotakDari([dari(C, [0.31, 0, 0]), dari(K, [0, -0.06, 0])], 0.08), 0.013, B.leher);

    // --- Sepatu bot ---
    const cap2 = (x, z) => { const t = clamp((x + 0.016) / 0.132, 0, 1), r = 0.0385 + 0.0095 * t; return Math.hypot(x + 0.016 - 0.132 * t, z - 0.006 * Math.sin(t * 3.1)) - r - 0.012 * halus(0.116, 0.17, x); };
    const bot0 = (() => { const a = elips(Id, [0.097, -0.045, 0], [0.098, 0.041, 0.0465]), b = elips(Id, [-0.014, -0.044, 0], [0.047, 0.05, 0.039]), c = kerucut([0.004, 0.0, 0], [0.11, -0.05, 0], 0.044, 0.034), d = kerucut([-0.002, 0.075, 0], [0.0, -0.02, 0], 0.05, 0.043); return (x, y, z) => { let u = lebur(lebur(lebur(a(x, y, z), b(x, y, z), 0.03), c(x, y, z), 0.03), d(x, y, z), 0.03); u += 0.0022 * halus(0.004, -0.001, Math.abs(((x * 0.75 + y * -0.6 - 0.03) / 0.017) % 1 - 0.5) - 0.3) * halus(0.028, 0.018, Math.abs(z)) * halus(-0.03, -0.015, y) * halus(0.09, 0.07, x); u = Math.max(u, -y - 0.072); const s = Math.max(cap2(x, z) - 0.0045, Math.abs(y + 0.077) - 0.0115 + (x > 0.02 && x < 0.05 ? 0.003 : 0)); return lebur(u, s, 0.012); }; })();
    [[T.KKA, 1], [T.KKI, -1]].forEach(([i, s]) => {
      const G = F[i], f = (x, y, z) => { const l = ke(G, [x, y, z]); return bot0(l[0], l[1], l[2] * s); };
      jahit(tubuh, [[i, () => 0, 0]], f, f, kotakDari([pusat(G), dari(G, [0.14, -0.05, 0])], 0.13), 0.0068, B.sepatu, (p) => { const l = ke(G, p); return [l[1] + 0.0655, Math.max(Math.abs(l[2]) - 0.02, l[0] - 0.09, -l[1] - 0.03, 0.02 - l[0]), l[1] - 0.045]; });
    });

    // --- Sarung tangan: menggenggam, dan tangan kiri terbuka untuk menyapa ---
    const jari = [[-0.03, 0], [-0.0105, 0.002], [0.0095, 0.001], [0.0285, -0.003]];
    const genggam = (() => {
      const L = [[0, elips(Id, [-0.034, 0.02, 0], [0.046, 0.0165, 0.041]), 0], [0, kerucut([-0.062, 0.006, 0], [-0.118, 0, 0], 0.03, 0.036), 0.025]];
      jari.forEach(([z, m]) => { const k = [0.014, 0.0345 + m, z], a = [0.0375, 0.012 + m, z], b = [0.029, -0.0165, z * 0.97], c = [0.004, -0.0285, z * 0.94]; L.push([0, kerucut([-0.05, 0.016, z * 0.7], k, 0.0145, 0.0125), 0.012], [0, kerucut(k, a, 0.0122, 0.0112), 0.004], [0, kerucut(a, b, 0.0112, 0.0104), 0.004], [0, kerucut(b, c, 0.0104, 0.0094), 0.004]); });
      L.push([0, kerucut([-0.05, 0.006, -0.026], [-0.022, -0.012, -0.043], 0.017, 0.0132), 0.012], [0, kerucut([-0.022, -0.012, -0.043], [0.008, -0.0255, -0.039], 0.0132, 0.0108), 0.005]);
      return satukan(L);
    })();
    const buka = (() => {
      const L = [[0, elips(Id, [-0.03, 0.002, 0], [0.05, 0.0165, 0.042]), 0], [0, kerucut([-0.062, 0.0, 0], [-0.118, 0, 0], 0.03, 0.036), 0.025]];
      jari.forEach(([z, m], i) => { const k = [0.012, 0.004, z], y = 0.05 - Math.abs(i - 1.4) * 0.006, a = [0.012 + y * 0.6, 0.002, z * 1.18], b = [0.012 + y * 1.45, -0.005 + m, z * 1.36]; L.push([0, kerucut(k, a, 0.0122, 0.0108), 0.008], [0, kerucut(a, b, 0.0108, 0.0092), 0.004]); });
      L.push([0, kerucut([-0.048, -0.002, -0.026], [-0.016, -0.007, -0.058], 0.0165, 0.0128), 0.012], [0, kerucut([-0.016, -0.007, -0.058], [0.012, -0.01, -0.07], 0.0128, 0.0102), 0.005]);
      return satukan(L);
    })();
    const pasangTangan = (out, i, s, g) => { const G = F[i], f = (x, y, z) => { const l = ke(G, [x, y, z]); return g(l[0], l[1], l[2] * s); }; jahit(out, [[i, () => 0, 0]], f, f, kotakDari([pusat(G), dari(G, [-0.09, 0, 0]), dari(G, [0.04, 0, 0])], 0.082), 0.0068, B.sarung, (p) => { const l = ke(G, p); return [Math.max(Math.hypot(l[0] - 0.004, (l[1] - 0.045) * 1.2) - 0.019, 0.026 - l[1]), Math.abs(l[0] + 0.082) - 0.009, 1]; }); };
    pasangTangan(tubuh, T.TKA, 1, genggam); pasangTangan(tangan[0], T.TKI, -1, genggam); pasangTangan(tangan[1], T.TKI, -1, buka);
    return { F, tubuh, tangan };
  }

  /** Bentuk siap kirim: larik angka saja, supaya pindah antarproses tanpa disalin. */
  const kemas = (q) => { const b = bangun(q), m = (o) => ({ v: new Float32Array(o.v), i: new Uint32Array(o.i) }); return { F: b.F, tubuh: m(b.tubuh), tangan: b.tangan.map(m) }; };
  return { sub, norm, mix, clamp, halus, T, DUDUK, LANGKAH, tulang, alih, kemas };
  }
  const { sub, norm, mix, clamp, halus, T, DUDUK, LANGKAH, tulang, alih, kemas } = geometri();

  /** Pekerja latar; bila peramban menolaknya, dihitung di halaman seperti biasa. */
  let pekerja, antre = {};
  function hitung(jenis, q, selesai) {
    if (pekerja === undefined) {
      try {
        const url = URL.createObjectURL(new Blob(['const G=(' + geometri.toString() + ')();onmessage=(e)=>{const h=G.kemas(e.data.q),b=[h.tubuh].concat(h.tangan);postMessage({jenis:e.data.jenis,h},[].concat(...b.map((m)=>[m.v.buffer,m.i.buffer])));};'], { type: 'text/javascript' }));
        pekerja = new Worker(url);
        pekerja.onmessage = (e) => { const a = antre[e.data.jenis]; delete antre[e.data.jenis]; if (a) a.s.forEach((s) => s(e.data.h)); };
        pekerja.onerror = () => { pekerja = null; const a = antre; antre = {}; Object.keys(a).forEach((j) => { const h = kemas(a[j].q); a[j].s.forEach((s) => s(h)); }); };
      } catch (_) { pekerja = null; }
    }
    if (!pekerja) { setTimeout(() => selesai(kemas(q)), 0); return; }
    if (antre[jenis]) { antre[jenis].s.push(selesai); return; }
    antre[jenis] = { q, s: [selesai] }; pekerja.postMessage({ jenis, q });
  }

  // ---------- Shader ----------
  const VS = '#version 300 es\nlayout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec3 aC;layout(location=3) in vec3 aM;layout(location=4) in vec3 aF;layout(location=5) in vec4 aJ;layout(location=6) in vec4 aW;' +
    'uniform mat4 uP,uV,uM,uB[15];uniform vec2 uG;out vec3 vN,vE,vC,vF,vR;out vec3 vM;out float vY;' +
    'void main(){mat4 b=uB[int(aJ.x)]*aW.x+uB[int(aJ.y)]*aW.y+uB[int(aJ.z)]*aW.z+uB[int(aJ.w)]*aW.w;vec3 p=aP;' +
    // Kain jaket bergetar tertiup angin saat melaju
    'if(aM.y<2.5)p+=aN*sin(p.x*34.+uG.x*31.+p.y*21.)*sin(p.z*27.+uG.x*23.)*uG.y*(aM.y<1.5?.0034:.0016);' +
    'vec4 w=uM*(b*vec4(p,1.)),e=uV*w;vY=w.y;vE=e.xyz;vN=mat3(uV)*(mat3(uM)*(mat3(b)*aN));vC=aC;vM=aM;vF=aF;vR=aP;gl_Position=uP*e;}';
  const FS = (ENV) => '#version 300 es\nprecision highp float;in vec3 vN,vE,vC,vF,vR,vM;in float vY;uniform float uA;uniform vec2 uG;uniform vec3 uPaint;out vec4 o;' + ENV +
    'float hs(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}' +
    'float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}' +
    'float isi(float d){return clamp(.5-d/max(fwidth(d),1e-5),0.,1.);}' +
    'vec3 timbul(vec3 n,float h){vec3 x=dFdx(vE),y=dFdy(vE),a=cross(y,n),b=cross(n,x);float d=dot(x,a);return normalize(abs(d)*n-sign(d)*(dFdx(h)*a+dFdy(h)*b));}' +
    'void main(){vec3 n=normalize(vN),v=normalize(-vE),C=vC;float r=vM.x,k=vM.y,m=0.,ao=vM.z,kain=0.,kilap=0.;if(dot(n,v)<0.)n=-n;' +
    'if(k<1.5){kain=1.;float f=ns(vR*vec3(30.,24.,30.)+vec3(uG.x*uG.y*3.,0.,0.));n=timbul(n,(f*.8+ns(vR*70.)*.2)*.0044);' +
      'C=mix(C,vec3(.36,.35,.335),isi(vF.x));float s=isi(max(-vF.x,vF.x-.021));C=mix(C,mix(uPaint,vec3(dot(uPaint,vec3(.33))),.05)+.012,s);' +
      'float p=isi(abs(vF.x-.034)-.0042);C=mix(C,vec3(.78,.8,.84),p);r=mix(r,.3,p);' +
      'float z=isi(abs(vF.y)-.0042);C=mix(C,vec3(.02,.022,.03),z);float g=isi(vF.z-.026);C=mix(C,vec3(.012,.013,.02),g);C*=1.-.6*isi(abs(vF.z-.027)-.0016);C*=.93+.14*ns(vR*160.);}' +
    'else if(k<2.5){kain=.7;n=timbul(n,(ns(vR*36.)*.8+ns(vR*85.)*.2)*.0042);float p=smoothstep(.13,.02,vF.y);C=mix(C,vec3(.10,.135,.235),p*.55);C*=.9+.2*ns(vR*vec3(190.,80.,190.));C=mix(C,vec3(.30,.19,.09),isi(abs(vF.x-.0035)-.0011)*.6);C*=1.-.3*isi(abs(vF.x)-.0014);C=mix(C,C*1.5,isi(abs(vF.z-.016)-.0016));}' +
    'else if(k<3.5){C=mix(C,uPaint*.95+.008,isi(vF.y));C=mix(C,vec3(.02,.025,.05),isi(abs(vF.y-.0035)-.0018));float w=isi(vF.z);C=mix(C,vec3(.008),w);r=mix(r,.7,w);' +
      'float t=isi(vF.x-.0045);C=mix(C,vec3(.012,.013,.018),t);r=mix(r,.55,t);float q=isi(vF.x);C=mix(C,vec3(.012,.016,.03),q);r=mix(r,.035,q);kilap=q;}' +
    'else if(k<4.2){n=timbul(n,ns(vR*70.)*.0016);float s=isi(vF.x);C=mix(C,vec3(.62,.57,.49),s);r=mix(r,.8,s);C=mix(C,C*.55,isi(abs(vF.x-.004)-.0015));C=mix(C,vec3(.05,.04,.04),isi(vF.y)*.6);C*=.85+.3*ns(vR*50.);}' +
    'else if(k<4.8){n=timbul(n,ns(vR*120.)*.0012);float s=isi(vF.x);C=mix(C,uPaint*.9+.01,s);r=mix(r,.3,s);C=mix(C,vec3(.07,.075,.09),isi(vF.y));}else kain=.6;' +
    'float nv=max(dot(n,v),0.);vec3 l=normalize(vec3(-.45,.8,.55));float kd=dot(n,l);kd=mix(max(kd,0.),max((kd+.25)/1.25,0.)*.92,kain);' +
    'vec3 dif=C*(kd*vec3(1.2,1.16,1.08)+mix(vec3(.10,.11,.2),vec3(.42,.46,.62),n.y*.5+.5)+max(dot(n,normalize(vec3(.8,.1,.3))),0.)*vec3(.28,.2,.24));' +
    'vec3 f0=mix(vec3(.04),vec3(.16,.17,.24),kilap),F=f0+(max(vec3(1.-r),f0)-f0)*pow(1.-nv,5.)*(1.-kain*.7);vec3 h=normalize(l+v);float sp=pow(max(dot(n,h),0.),mix(420.,8.,sqrt(r)))*mix(2.6,.12,sqrt(r))*(1.-kain*.6);' +
    'vec3 c=dif*.8*mix(ao,1.,.15)+(env(reflect(-v,n),r)*F*mix(1.,.75,r)+sp*F*vec3(6.,5.8,5.4))*smoothstep(.05,.8,ao);' +
    // Serat kain menangkap cahaya di tepi siluet
    'c+=C*kain*pow(1.-nv,2.5)*vec3(.5,.52,.62)*ao;c+=vec3(1.,.5,.3)*pow(1.-nv,3.)*max(dot(n,normalize(vec3(.35,.35,-.9)))+.35,0.)*mix(.42,.14,r)*ao;' +
    'c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./2.2));float a=uA<1.?uA*(vY<.0?smoothstep(-.95,-.02,vY):1.):1.;o=vec4(c*a,a);}';

  /** gl: konteks milik motor3d; link: penyusun shader-nya; ENV: rumus pantulan yang sama dengan motornya. */
  function create(gl, link, ENV, kabari) {
    const prog = link(VS, FS(ENV), ['uP', 'uV', 'uM', 'uB', 'uG', 'uPaint', 'uA']), simpan = {}, mat = new Float32Array(15 * 16);
    const unggah = (m) => {
      const vao = gl.createVertexArray(), S = LANGKAH * 4; gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, m.v, gl.STATIC_DRAW);
      [[0, 3, 0], [1, 3, 3], [2, 3, 6], [3, 3, 9], [4, 3, 12], [5, 4, 15], [6, 4, 19]].forEach(([i, n, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, S, o * 4); });
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.i, gl.STATIC_DRAW); gl.bindVertexArray(null);
      return { vao, n: m.i.length };
    };
    let d = DUDUK.aerox, m = null;
    // Keadaan gerak: kaki 0 = menapak tanah, 1 = di pijakan
    const g = { kaki: 0, a: 0.1, av: 0, v: 0, acc: 0, t: 0, toleh: 0, tolehKe: 0, ganti: 2, sapa: -1, angguk: 0, tekuk: 0 };

    /** Sikap dari keadaan gerak. pegang(p) memutar titik pegangan mengikuti stang; tanah(p) membalik gerak rangka supaya kaki tetap menapak. */
    function sikap(st) {
      const L = g.a, spt = d === DUDUK.sport, k = halus(0, 1, g.kaki), nafas = Math.sin(g.t * 1.7) * 0.0035 * (1 - g.v * 0.7), turun = 1 - k;
      const q = {
        pinggul: [d.pinggul[0] - 0.012 * g.v + 0.02 * turun, d.pinggul[1] - 0.006 * turun, -0.03 * turun + st.ayun * 0.35], guling: -0.05 * turun + st.ayun * 0.9, a1: L * 0.62 - (spt ? 0 : 0.04), a2: L * 1.16, puntir: st.steer * 0.35 + g.toleh * 0.08,
        angkatBahu: nafas, maju: 0.012 + 0.02 * g.v, toleh: g.toleh + st.steer * 0.7, angguk: g.angguk, siku: d.siku, lutut: d.lutut, lututKi: d.lutut + 0.25 * turun
      };
      const A = d.pegang[0], Z = d.pegang[1], tengah = mix(A, Z, 0.5), arah = sub(Z, A), pasang = (s) => { const p = st.pegang([tengah[0], tengah[1], tengah[2] * s]), u = st.pegang([tengah[0] + arah[0], tengah[1] + arah[1], (tengah[2] + arah[2]) * s]); return [p, norm(sub(u, p).map((v) => v * s))]; };
      [q.gKa, q.sKa] = pasang(1); [q.gKi, q.sKi] = pasang(-1);
      const mk = d.kaki; q.aKa = [mk[0], mk[1], mk[2]]; q.tKa = d.tapak - 0.12 * g.rem;
      const atas = [mk[0], mk[1], -mk[2]], bawah = st.tanah([d.turun[0], 0.098, d.turun[1]]), len2 = Math.sin(Math.PI * k);
      q.aKi = mix(bawah, atas, k); q.aKi[2] -= 0.075 * len2; q.aKi[1] += 0.05 * len2; q.tKi = -0.06 * turun + d.tapak * k - 0.35 * len2 * (1 - k);
      if (g.sapa >= 0) {
        // Tangan kiri terangkat, melambai, lalu kembali ke stang
        const s = g.sapa, naik = halus(0, 0.22, s) * (1 - halus(0.78, 1, s)), l = Math.sin((s - 0.22) * 34) * halus(0.2, 0.3, s) * (1 - halus(0.72, 0.8, s));
        const p = [d.pinggul[0] + (spt ? 0.5 : 0.3), d.pinggul[1] + (spt ? 0.5 : 0.62), -0.43 - 0.05 * l];
        q.gKi = mix(q.gKi, p, naik); q.sKi = norm(mix(q.sKi, [-0.35, 0.1, 0.94], naik));
        const o = norm([-0.12, -1, 0.1 + 0.34 * l]); if (naik > 0) { const S0 = norm([-1, 0.35, 0]); q.arahKi = norm(mix(S0, o, naik)); } q.siku = mix(d.siku, [-0.2, -1, 0.75], naik); q.buka = naik > 0.12;
      }
      return q;
    }
    const diamSikap = () => ({ steer: 0, ayun: 0, pegang: (p) => p, tanah: (p) => p });

    return {
      punya: (jenis) => !!DUDUK[jenis],
      siap: (jenis) => !!simpan[jenis] && simpan[jenis] !== 1,
      /** Meminta bentuk tubuh untuk satu jenis motor; kabari() dipanggil saat selesai. */
      siapkan(jenis) {
        if (simpan[jenis]) return;
        simpan[jenis] = 1;
        const lama = Object.assign({}, g), d0 = d; d = DUDUK[jenis] || DUDUK.matic;
        Object.assign(g, { kaki: 1, a: (d.miring[0] + d.miring[1]) / 2, v: 0.4, t: 0, toleh: 0, sapa: -1, angguk: 0, rem: 0 });
        const q = sikap(diamSikap()); Object.assign(g, lama); d = d0;
        hitung(jenis, q, (b) => { if (gl.isContextLost()) return; simpan[jenis] = { F: b.F, tubuh: unggah(b.tubuh), tangan: b.tangan.map(unggah), tri: (b.tubuh.i.length + b.tangan[0].i.length) / 3 }; if (kabari) kabari(jenis); });
      },
      /** Memakai bentuk itu bila sudah ada; bila belum, memintanya dan mengembalikan false. */
      muat(jenis) {
        if (!simpan[jenis] || simpan[jenis] === 1) { this.siapkan(jenis); return false; }
        d = DUDUK[jenis] || DUDUK.matic; m = simpan[jenis]; return true;
      },
      /** Mulai adegan: datang = sudah melaju; selain itu langsung duduk menapak. */
      mulai(datang) { g.kaki = datang ? 1 : 0; g.v = datang ? 0.35 : 0; g.a = d.miring[0] + (d.miring[1] - d.miring[0]) * g.v; g.av = 0; g.acc = 0; g.sapa = -1; g.toleh = g.tolehKe = 0; g.angguk = 0; g.rem = 0; g.kc = datang ? 4 : 0; },
      sapa() { if (g.sapa < 0) g.sapa = 0; },
      /** kec: m/s. Mengembalikan true selama masih ada gerak yang perlu digambar. */
      langkah(dt, kec, gerak) {
        g.t += dt; const v = clamp(kec / 14, 0, 1);
        if (!gerak) { g.v = v; g.kaki = kec > 0.9 ? 1 : 0; g.a = d.miring[0]; g.toleh = 0; g.angguk = 0; g.rem = 0; g.sapa = -1; return false; }
        const acc = clamp((kec - (g.kc || 0)) / Math.max(dt, 0.004), -9, 9); g.kc = kec; g.acc += (acc - g.acc) * Math.min(1, dt * 7); g.v += (v - g.v) * Math.min(1, dt * 5);
        g.rem = clamp(-g.acc / 5, 0, 1);
        const jalan = kec > 0.9, langkah = dt / (jalan ? 0.5 : 0.42); g.kaki = clamp(g.kaki + (jalan ? langkah : -langkah), 0, 1);
        // Badan seperti pegas: terdorong ke belakang saat gas ditarik, ke depan saat mengerem
        const tuju = d.miring[0] + (d.miring[1] - d.miring[0]) * halus(0, 0.85, g.v) - clamp(g.acc, -8, 8) * 0.014 + (jalan ? Math.sin(g.t * 7.3) * 0.004 * g.v : Math.sin(g.t * 0.5) * 0.012);
        g.av += ((tuju - g.a) * 70 - g.av * 11) * dt; g.a += g.av * dt;
        // Menoleh pelan saat menunggu, lurus ke depan saat melaju
        g.ganti -= dt; if (g.ganti < 0) { g.ganti = 2.4 + Math.random() * 3.6; g.tolehKe = jalan ? (Math.random() - 0.5) * 0.12 : (Math.random() < 0.35 ? 0 : (Math.random() - 0.4) * 1.1); }
        if (jalan) g.tolehKe = clamp(g.tolehKe, -0.08, 0.08); if (g.sapa >= 0) g.tolehKe = 0.55 * (st0.sisi || 1);
        g.toleh += (g.tolehKe - g.toleh) * Math.min(1, dt * 3.2); g.angguk += ((d === DUDUK.sport ? -0.02 - 0.03 * g.v : -0.05) - g.rem * 0.08 + (jalan ? 0 : Math.sin(g.t * 0.9) * 0.02) - g.angguk) * Math.min(1, dt * 5);
        if (g.sapa >= 0) { g.sapa += dt / 2.3; if (g.sapa >= 1 || jalan) g.sapa = -1; }
        return g.sapa >= 0 || jalan || g.kaki > 0 || Math.abs(g.av) > 0.02;
      },
      sisi(s) { st0.sisi = s; },
      /** Titik kepala, dada, dan pinggul terakhir, supaya label tidak menutupi pengendara. */
      get badan() { return g.badan; },
      /** Sikap untuk bingkai ini; dipanggil sekali sebelum gambar. */
      pose(st) { if (!m) return; const q = sikap(st), F = tulang(q); g.badan = [T.KEPALA, T.DADA, T.PANGGUL].map((i) => [F[i][12], F[i][13], F[i][14]]); for (let i = 0; i < 15; i++) alih(F[i], m.F[i], mat, i * 16); g.buka = !!q.buka; },
      gambar(P, V, M, paint, alpha) {
        if (!m || alpha <= 0.004) return;
        gl.useProgram(prog.p); gl.uniformMatrix4fv(prog.u.uP, false, P); gl.uniformMatrix4fv(prog.u.uV, false, V); gl.uniformMatrix4fv(prog.u.uM, false, M); gl.uniformMatrix4fv(prog.u.uB, false, mat);
        gl.uniform2f(prog.u.uG, g.t % 60, g.v); gl.uniform3fv(prog.u.uPaint, paint); gl.uniform1f(prog.u.uA, alpha);
        const lukis = () => [m.tubuh, m.tangan[g.buka ? 1 : 0]].forEach((q) => { gl.bindVertexArray(q.vao); gl.drawElements(gl.TRIANGLES, q.n, gl.UNSIGNED_INT, 0); });
        if (alpha < 1) { gl.colorMask(false, false, false, false); lukis(); gl.colorMask(true, true, true, true); }
        gl.depthFunc(gl.LEQUAL); lukis();
      },
      get tri() { return m && m.tri; }
    };
  }
  const st0 = { sisi: 1 };
  window.MCPengendara = { create };
})();
