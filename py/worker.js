// Runs real Python (CPython compiled to WebAssembly, by the Pyodide project) away from the page.
const crcT = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc = b => { let c = ~0; for (let i = 0; i < b.length; i++) c = crcT[(c ^ b[i]) & 255] ^ (c >>> 8); return ~c >>> 0; };
// Python imports its standard library from one bundle in memory: assemble it from the readable sources in stdlib.json.
function bundle(rows) {
  const enc = new TextEncoder(), parts = [], dir = []; let off = 0;
  const head = (sig, extra, crcv, size, nlen) => { const v = new DataView(new ArrayBuffer(sig === 0x04034b50 ? 30 : 46)); v.setUint32(0, sig, true); let p = 4; if (extra) { v.setUint16(p, 20, true); p += 2; } v.setUint16(p, 20, true); v.setUint16(p + 8, 0x5a21, true); v.setUint32(p + 10, crcv, true); v.setUint32(p + 14, size, true); v.setUint32(p + 18, size, true); v.setUint16(p + 22, nlen, true); return v; };
  for (const [name, text] of rows) {
    const n = enc.encode(name), d = enc.encode(text), c = crc(d);
    parts.push(head(0x04034b50, false, c, d.length, n.length), n, d);
    const h = head(0x02014b50, true, c, d.length, n.length); h.setUint32(42, off, true); dir.push(h, n);
    off += 30 + n.length + d.length;
  }
  const size = dir.reduce((s, x) => s + x.byteLength, 0), e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, rows.length, true); e.setUint16(10, rows.length, true); e.setUint32(12, size, true); e.setUint32(16, off, true);
  return new Blob([...parts, ...dir, e]);
}
// Compile from bytes, so it works whatever content type the .wasm file is served with.
WebAssembly.compileStreaming = async r => WebAssembly.compile(await (await r).arrayBuffer());
// Big libraries are loaded only when a program imports them.
let run, py; const have = {};
async function need(code) {
  const plot = /^\s*(import|from)\s+(matplotlib|pylab)\b/m.test(code), num = plot || /^\s*(import|from)\s+numpy\b/m.test(code);
  for (const [name, on] of [['numpy', num], ['plot', plot]]) {
    if (!on || have[name]) continue;
    const rows = await fetch(name + '.json').then(r => { if (!r.ok) throw Error(name + ' ' + r.status); return r.json(); }), root = '/lib/python3.13/site-packages/';
    for (const [path, body, bin] of rows) { const f = root + path; py.FS.mkdirTree(f.slice(0, f.lastIndexOf('/'))); py.FS.writeFile(f, bin ? Uint8Array.from(atob(body), c => c.charCodeAt(0)) : body); }
    py.runPython('import importlib; importlib.invalidate_caches()' + (name === 'plot' ? '\nimport os; os.environ["MPLBACKEND"]="agg"; os.environ["MPLCONFIGDIR"]="/tmp/mpl"\nimport matplotlib.pyplot, logging; logging.getLogger("matplotlib.font_manager").setLevel(logging.ERROR)\nimport warnings; warnings.filterwarnings("ignore", message="FigureCanvasAgg")' : '\nimport numpy'));
    have[name] = true;
  }
}
const ready = (async () => {
  importScripts('pyodide.js', 'kernel.js');
  const base = new URL('./', self.location.href).href;
  postMessage({ progress: 15 });
  const std = await fetch(base + 'stdlib.json').then(r => { if (!r.ok) throw Error('stdlib ' + r.status); return r.json(); });
  postMessage({ progress: 45 });
  py = await loadPyodide({ indexURL: base, stdLibURL: URL.createObjectURL(bundle(std)) });
  postMessage({ progress: 90 });
  py.runPython(self.KERNEL);
  run = py.globals.get('_run');
  postMessage({ progress: 100, ready: true });
})().catch(e => postMessage({ fatal: String(e && e.message || e) }));
onmessage = async ({ data }) => {
  await ready;
  if (!run) return;
  try { await need(data.code); } catch (e) { return postMessage({ id: data.id, result: { out: '', err: { type: 'ModuleNotFoundError', msg: String(e.message || e).split('\n').filter(Boolean).pop(), line: null }, turtle: [] } }); }
  postMessage({ id: data.id, started: true });
  let r;
  try { r = JSON.parse(run(data.code, data.stdin || '', !!data.trace, data.check || '')); }
  catch (e) { r = { out: '', err: { type: 'Error', msg: String(e.message || e).split('\n').slice(-2)[0], line: null }, turtle: [] }; }
  postMessage({ id: data.id, result: r });
};
