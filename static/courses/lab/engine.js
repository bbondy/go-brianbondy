// Inference for exported Python weights. All matrix rows are output-major.
const F = Float32Array,
  dot = (a, b) => {
    let s = 0;
    for (let i = 0; i < a.length; i++) s += a[i] * b[i];
    return s;
  };
function probs(values, t = 1) {
  let m = Math.max(...values),
    e = Array.from(values, (v) => Math.exp((v - m) / t)),
    z = e.reduce((s, v) => s + v, 0);
  return e.map((x) => x / z);
}
class Decoder {
  constructor(buffer) {
    const n = new DataView(buffer).getUint32(0, true),
      head = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, n)));
    this.cfg = head.cfg;
    this.history = head.history;
    this.params = {};
    this.rules = head.merges;
    this.table = Array.from({ length: 256 }, (_, i) => [i]);
    this.rules.forEach(([a, b], i) => (this.table[261 + i] = [...this.table[a], ...this.table[b]]));
    for (let [k, [off, shape]] of Object.entries(head.tensors))
      this.params[k] = new F(
        buffer,
        4 + n + off * 4,
        shape.reduce((a, b) => a * b, 1),
      );
  }
  encode(s) {
    let all = [];
    for (const part of s.match(/\s+|[\p{L}\p{N}_]+|[^\s\p{L}\p{N}_]/gu) || []) {
      let ids = Array.from(new TextEncoder().encode(part));
      this.rules.forEach(([a, b], j) => {
        let row = [];
        for (let i = 0; i < ids.length; i++) {
          if (ids[i] === a && ids[i + 1] === b) {
            row.push(261 + j);
            i++;
          } else row.push(ids[i]);
        }
        ids = row;
      });
      all.push(...ids);
    }
    return all;
  }
  decode(ids) {
    return new TextDecoder().decode(Uint8Array.from(ids.flatMap((i) => this.table[i] || [])));
  }
  label(i) {
    return (
      { 256: 'PAD', 257: 'BOS', 258: 'EOS', 259: 'USER', 260: 'ASSIST', 32: 'space', 10: 'newline' }[
        i
      ] || this.decode([i])
    );
  }
  reset() {
    this.t = 0;
    this.cache = Array.from({ length: this.cfg.layers }, () => []);
  }
  step(id) {
    let { width: w, layers: L, heads: H, hidden: M } = this.cfg,
      D = w / H,
      W = this.params,
      pos = this.t++;
    if (pos >= this.cfg.context) throw Error('Context is full.');
    function norm(x, key) {
      let s = 1 / Math.sqrt(dot(x, x) / w + 1e-5),
        gain = W[key];
      return x.map((v, j) => v * s * gain[j]);
    }
    function lin(x, name) {
      let A = W[name],
        n = x.length,
        y = new F(A.length / n);
      for (let k = 0, i = 0; i < y.length; i++) {
        let v = 0;
        for (let j = 0; j < n; j++) v += x[j] * A[k++];
        y[i] = v;
      }
      return y;
    }
    const add = (a, b) => a.map((v, i) => v + b[i]);
    let x = W['embedding.weight'].slice(id * w, (id + 1) * w);
    for (let l = 0; l < L; l++) {
      let p = 'blocks.' + l + '.',
        qkv = lin(norm(x, p + 'n1.gain'), p + 'attn.qkv.weight'),
        z = new F(w);
      for (let i = 0; i < 2 * w; i += 2) {
        const angle = pos * 10000 ** (-(i % D) / D),
          c = Math.cos(angle),
          s = Math.sin(angle),
          a = qkv[i],
          b = qkv[i + 1];
        qkv[i] = a * c - b * s;
        qkv[i + 1] = a * s + b * c;
      }
      let history = this.cache[l];
      history.push(qkv);
      for (let j = 0; j < w; j += D) {
        const q = qkv.subarray(j, j + D),
          a = probs(history.map((row) => dot(q, row.subarray(w + j, w + j + D)) / Math.sqrt(D)));
        history.forEach((row, r) => {
          for (let i = j; i < j + D; i++) z[i] += a[r] * row[2 * w + i];
        });
      }
      x = add(x, lin(z, p + 'attn.out.weight'));
      let up = lin(norm(x, p + 'n2.gain'), p + 'ff.up.weight');
      for (let i = 0; i < M; i++) up[i] = (up[i] * up[M + i]) / (1 + Math.exp(-up[i]));
      x = add(x, lin(up.subarray(0, M), p + 'ff.down.weight'));
    }
    return lin(norm(x, 'norm.gain'), 'embedding.weight');
  }
  start(text, chat) {
    const ids = chat ? [257, 259, ...this.encode(text), 260] : [257, ...this.encode(text)];
    if (ids.length >= this.cfg.context)
      throw Error('Shorten the prompt to leave room in the 48-token window.');
    this.reset();
    let scores;
    for (const i of ids) scores = this.step(i);
    return scores;
  }
  candidates(scores, t) {
    let ids = Array.from(scores, (_, i) => i)
      .filter((i) => ![256, 257, 259, 260].includes(i))
      .sort((a, b) => scores[b] - scores[a])
      .slice(0, 10);
    let weights = probs(
      ids.map((i) => scores[i]),
      t || 1,
    );
    return ids.map((id, i) => ({ id, p: t === 0 ? Number(i === 0) : weights[i] }));
  }
}
if (typeof module !== 'undefined') module.exports = { Decoder, probs };
