import fs from 'node:fs';

const INPUT_DIR = '/input';
const OUTPUT_DIR = '/output';

function resolveId(): string {
  const argv = process.argv;
  for (let a = 2; a < argv.length; a++) {
    const arg = argv[a];
    if (arg && arg.charCodeAt(0) !== 45) return arg;
  }
  const envNames = ['MAKEFUN_ID', 'INPUT_ID', 'TEST_ID', 'PROBLEM_ID', 'ID'];
  for (const name of envNames) {
    const value = process.env[name];
    if (value) return value;
  }
  try {
    const list = fs.readdirSync(INPUT_DIR);
    const names: string[] = [];
    for (const name of list) if (name.endsWith('.in')) names.push(name);
    if (names.length === 1) return names[0].slice(0, -3);
    if (names.length > 1) {
      names.sort();
      return names[0].slice(0, -3);
    }
  } catch {}
  return '';
}

const PRIME = 16777619;
const BASIS = 0x811c9dc5;
const CMP_NATIVE_MIN = 64;

function solve(data: Buffer): string {
  const n = data.length;
  const ws = new Uint8Array(256);
  ws[32] = 1;
  ws[9] = 1;
  ws[10] = 1;
  ws[13] = 1;

  const INIT_CAP = 1 << 17;
  let cap = INIT_CAP;
  let capMask = cap - 1;
  let slots = new Int32Array(cap);

  let entCap = 4096;
  let eOff = new Int32Array(entCap);
  let eLen = new Uint16Array(entCap);
  let eHash = new Int32Array(entCap);
  let eCnt = new Int32Array(entCap);
  let used = 0;

  let i = 0;
  while (i < n) {
    let b = data[i];
    if (ws[b] !== 0) {
      i++;
      continue;
    }
    const start = i;
    let h = BASIS;
    for (;;) {
      h = Math.imul(h ^ b, PRIME);
      i++;
      if (i >= n) break;
      b = data[i];
      if (ws[b] !== 0) break;
    }
    const len = i - start;

    let idx = h & capMask;
    for (;;) {
      const s = slots[idx];
      if (s === 0) {
        if (used === entCap) {
          const nc = entCap << 1;
          const no = new Int32Array(nc);
          no.set(eOff);
          eOff = no;
          const nl = new Uint16Array(nc);
          nl.set(eLen);
          eLen = nl;
          const nh = new Int32Array(nc);
          nh.set(eHash);
          eHash = nh;
          const nq = new Int32Array(nc);
          nq.set(eCnt);
          eCnt = nq;
          entCap = nc;
        }
        const e = used++;
        eOff[e] = start;
        eLen[e] = len;
        eHash[e] = h;
        eCnt[e] = 1;
        slots[idx] = e + 1;
        if (used * 8 > cap * 7) {
          const nc = cap << 1;
          const nm = nc - 1;
          const ns = new Int32Array(nc);
          for (let q = 0; q < used; q++) {
            const hq = eHash[q];
            let j = hq & nm;
            while (ns[j] !== 0) j = (j + 1) & nm;
            ns[j] = q + 1;
          }
          slots = ns;
          cap = nc;
          capMask = nm;
        }
        break;
      }
      const e = s - 1;
      if (eHash[e] === h && eLen[e] === len) {
        const off = eOff[e];
        let same: boolean;
        if (len >= CMP_NATIVE_MIN) {
          same = data.compare(data, off, off + len, start, start + len) === 0;
        } else {
          let k = 0;
          while (k < len && data[off + k] === data[start + k]) k++;
          same = k === len;
        }
        if (same) {
          eCnt[e]++;
          break;
        }
      }
      idx = (idx + 1) & capMask;
    }
  }

  function lexGreater(a: number, b: number): boolean {
    const la = eLen[a];
    const lb = eLen[b];
    const oa = eOff[a];
    const ob = eOff[b];
    const m = la < lb ? la : lb;
    for (let k = 0; k < m; k++) {
      const da = data[oa + k];
      const db = data[ob + k];
      if (da !== db) return da > db;
    }
    return la > lb;
  }

  function isWorse(a: number, b: number): boolean {
    const ca = eCnt[a];
    const cb = eCnt[b];
    if (ca !== cb) return ca < cb;
    return lexGreater(a, b);
  }

  const heap: number[] = [];
  function siftUp(j: number): void {
    while (j > 0) {
      const p = (j - 1) >> 1;
      if (isWorse(heap[j], heap[p])) {
        const t = heap[p];
        heap[p] = heap[j];
        heap[j] = t;
        j = p;
      } else break;
    }
  }
  function siftDown(j: number): void {
    const size = heap.length;
    for (;;) {
      const l = (j << 1) + 1;
      if (l >= size) break;
      const r = l + 1;
      let w = l;
      if (r < size && isWorse(heap[r], heap[l])) w = r;
      if (isWorse(heap[w], heap[j])) {
        const t = heap[j];
        heap[j] = heap[w];
        heap[w] = t;
        j = w;
      } else break;
    }
  }

  for (let e = 0; e < used; e++) {
    if (heap.length < 10) {
      heap.push(e);
      siftUp(heap.length - 1);
    } else if (isWorse(heap[0], e)) {
      heap[0] = e;
      siftDown(0);
    }
  }

  const top = heap.slice();
  top.sort((a, b) => (isWorse(b, a) ? -1 : isWorse(a, b) ? 1 : 0));

  const lines: string[] = [];
  for (let t = 0; t < top.length; t++) {
    const e = top[t];
    const off = eOff[e];
    lines.push(data.toString('latin1', off, off + eLen[e]) + ' ' + eCnt[e]);
  }
  return lines.length === 0 ? '' : lines.join('\n') + '\n';
}

const id = resolveId();
const data = fs.readFileSync(INPUT_DIR + '/' + id + '.in');
const text = solve(data);
fs.writeFileSync(OUTPUT_DIR + '/' + id + '.out', text, 'latin1');
