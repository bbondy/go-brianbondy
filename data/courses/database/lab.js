// Seed Shelf lab. A page image and a journal string stand in for files.
// This module has no storage or network access. Every state belongs to one lab.
const quantity = (n, label, plural = label + 's') => n + ' ' + (n === 1 ? label : plural);
const hex = n => n.toString(16).padStart(2, '0');
const word = n => [n & 255, n >> 8];
const encode = ([key, stock, label]) =>
  [...word(key), ...word(stock), label.length, ...Array.from(label, c => c.charCodeAt(0))];

function pack(slots) {
  const bytes = Array(64).fill(0);
  let edge = 64, live = 0;
  slots.forEach((row, slot) => {
    if (!row) return;
    const record = encode(row);
    edge -= record.length;
    bytes[4 + 2 * slot] = edge;
    bytes[5 + 2 * slot] = record.length;
    record.forEach((n, i) => { bytes[edge + i] = n; });
    live++;
  });
  bytes.splice(0, 4, 1, slots.length, edge, live);
  return bytes;
}

function unpack(bytes) {
  return Array.from({ length: bytes[1] }, (_, i) => {
    const offset = bytes[4 + 2 * i];
    if (!offset) return null;
    const key = bytes[offset] + 256 * bytes[offset + 1];
    const stock = bytes[offset + 2] + 256 * bytes[offset + 3];
    const label = bytes.slice(offset + 5, offset + 5 + bytes[offset + 4]);
    return [key, stock, String.fromCharCode(...label)];
  });
}

function capacity(page) {
  const used = page.reduce((size, row) => size + 2 + (row ? encode(row).length : 0), 4);
  return Math.max(0, 64 - used - (page.includes(null) ? 0 : 2));
}

function place(pages, row) {
  const length = encode(row).length;
  let best = pages.length, bestSpace = Infinity;
  pages.forEach((page, i) => {
    const space = capacity(page);
    if (space >= length && space < bestSpace) {
      bestSpace = space;
      best = i;
    }
  });
  if (!pages[best]) pages.push([]);
  const slots = pages[best], empty = slots.indexOf(null);
  slots[empty === -1 ? slots.length : empty] = row;
}

function apply(pages, changes) {
  const touched = new Set(changes.map(op => op[1]));
  const next = pages.map(slots => slots.map(row => row && touched.has(row[0]) ? null : row));
  for (const [op, ...row] of changes) if (op === 'P') place(next, row);
  for (const slots of next) while (slots.at(-1) === null) slots.pop();
  while (next.length && !next.at(-1).length) next.pop();
  return next;
}

function indexOfPages(pages) {
  const entries = [], labels = new Map(), rows = new Map();
  pages.forEach((page, p) => page.forEach((row, s) => {
    if (row) entries.push([row[0], p, s]);
  }));
  entries.sort((a, b) => a[0] - b[0]);
  const leaves = [];
  for (let i = 0; i < entries.length; i += 4) leaves.push(entries.slice(i, i + 4));
  for (const [key, p, s] of entries) {
    const row = pages[p][s];
    const name = row[2];
    rows.set(key, row);
    if (!labels.has(name)) labels.set(name, []);
    labels.get(name).push(key);
  }
  return { entries, rows, labels, leaves, bounds: leaves.map(leaf => leaf.at(-1)[0]) };
}

function diff(rows, draft) {
  const keys = new Set([...rows.keys(), ...draft.keys()]);
  const ops = [];
  for (const key of [...keys].sort((a, b) => a - b)) {
    const old = rows.get(key), next = draft.get(key);
    if (!next) ops.push(['D', key]);
    else if (!old || next[1] !== old[1] || next[2] !== old[2]) ops.push(['P', ...next]);
  }
  return ops;
}

function frame(sequence, changes) {
  if (!changes.length) return '';
  const lines = ['B ' + sequence, ...changes.map(op => op.join(' ')),
    'C ' + sequence + ' ' + changes.length];
  return lines.join('\n') + '\n';
}

export class Catalogue {
  constructor() {
    const first = [
      ['P', 4, 12, 'rye'], ['P', 9, 2, 'rye'], ['P', 12, 8, 'mint'],
      ['P', 13, 5, 'bean'], ['P', 15, 0, 'oat'], ['P', 26, 5, 'basil'], ['P', 42, 16, 'mint'],
    ];
    this.image = { sequence: 1, pages: apply([], first).map(pack) };
    this.journal = frame(2, [['D', 13]]);
    this.reopen();
  }

  checkpoint(keepJournal) {
    this.image = { sequence: this.sequence, pages: this.pages.map(pack) };
    if (!keepJournal) this.journal = '';
  }

  begin() {
    this.draft = new Map(this.index.rows);
  }

  preview() {
    return this.draft ? frame(this.sequence + 1, diff(this.index.rows, this.draft)) : '';
  }

  commit() {
    const changes = diff(this.index.rows, this.draft);
    if (changes.length) {
      this.journal += frame(++this.sequence, changes);
      this.pages = apply(this.pages, changes);
      this.index = indexOfPages(this.pages);
    }
    this.draft = null;
  }

  // Only writer-generated frames enter the browser experiment. See the kit
  // for separate record, page, batch, sequence and recovery checks.
  reopen() {
    this.draft = null;
    this.sequence = this.image.sequence;
    this.pages = this.image.pages.map(unpack);
    let cursor = 0, boundary = 0, skipped = 0, replayed = 0, pending = [];
    for (const line of this.journal.split('\n').slice(0, -1)) {
      cursor += line.length + 1;
      const [tag, key, stock, label] = line.split(' ');
      if (tag === 'B') pending = [];
      if (tag === 'P') pending.push(['P', Number(key), Number(stock), label]);
      if (tag === 'D') pending.push(['D', Number(key)]);
      if (tag === 'C') {
        if (Number(key) > this.sequence) {
          this.pages = apply(this.pages, pending);
          this.sequence = Number(key);
          replayed++;
        } else skipped++;
        boundary = cursor;
      }
    }
    this.index = indexOfPages(this.pages);
    const dropped = this.journal.length - boundary;
    this.journal = this.journal.slice(0, boundary);
    return { dropped, replayed, skipped };
  }
}

// Decode a single highlighted byte for a learner inspecting the page.
function byteInfo(bytes, offset) {
  const text = ['Format version', 'Slot count including holes', 'Payload edge', 'Live count'];
  if (offset < 4) return ['head', text[offset]];
  if (offset < 4 + 2 * bytes[1]) {
    const slot = Math.floor((offset - 4) / 2);
    return ['dir', 'Slot ' + slot + (offset % 2 ? ' · size' : ' · offset')];
  }
  if (offset < bytes[2]) return ['free', 'Free space'];
  for (let i = 0; i < bytes[1]; i++) {
    const at = bytes[4 + i * 2];
    const index = offset - at;
    if (index >= 0 && index < bytes[5 + i * 2]) {
      const field = ['Key low', 'Key high', 'Stock low', 'Stock high', 'Label size'][index] ||
        'Label letter ' + String.fromCharCode(bytes[offset]);
      return ['body', 'Slot ' + i + ' · ' + field];
    }
  }
}

function node(name, text, className) {
  const el = document.createElement(name);
  el.textContent = text;
  if (className) el.className = className;
  return el;
}

function table(headers, body) {
  const el = document.createElement('table');
  const head = el.createTHead().insertRow();
  for (const h of headers) head.append(node('th', h));
  const group = el.createTBody();
  for (const values of body) {
    const tr = group.insertRow();
    for (const value of values) {
      const cell = tr.insertCell();
      if (value instanceof Element) cell.append(value);
      else cell.textContent = value;
    }
  }
  return el;
}

export function mount(root) {
  root.innerHTML = `
    <div class="seed">
      <p>Two rye packets hold fourteen seeds. Stage a trade of four seeds from packet 4 to packet 9.
        Try cutting the write one byte short, then repeat with the whole frame. Watch both counts.
        This sandbox lives in memory and resets when you leave.</p>
      <section class="seed-panel">
        <div class="seed-row">
          <h2>Packet catalogue</h2>
          <strong data-ref="sequence"></strong>
        </div>
        <div class="seed-actions">
          <button data-ref="trade" type="button" class="btn">Stage sample trade</button>
          <button data-ref="begin" type="button">Start batch</button>
          <button data-ref="checkpoint" type="button">Checkpoint</button>
          <button data-ref="reset" type="button">Reset example</button>
        </div>
        <div class="seed-status" data-ref="notice" role="status"></div>
        <div class="seed-scroll" data-ref="catalogue"></div>
        <small>Choose a key to load it into the editor. A dash means absent. The physical addresses belong to the committed table.</small>
        <form data-ref="edit" class="seed-edit" hidden>
          <label>Key<input data-ref="key" type="number" min="1" max="65535" step="1" value="4" required></label>
          <label>Stock<input data-ref="stock" type="number" min="0" max="65535" step="1" value="12" required></label>
          <label>Label<input data-ref="label" type="text" maxlength="20" pattern="[a-z]{1,20}" required
            title="Use 1 to 20 lowercase letters a to z" value="rye" autocomplete="off" autocapitalize="off"></label>
          <div class="seed-actions">
            <button type="submit">Stage put</button>
            <button data-ref="remove" type="button">Stage delete</button>
          </div>
          <small>Each put replaces a whole packet. Use 1–20 lowercase letters for the label.</small>
        </form>
        <div data-ref="publish" class="seed-actions" hidden>
          <button type="button" class="btn" data-ref="commit">Commit</button>
          <button type="button" data-ref="cancel">Roll back</button>
        </div>
      </section>
      <section class="seed-panel">
        <div class="seed-row">
          <h2>Journal &amp; crash test</h2>
          <span class="seed-meta" data-ref="sizes"></span>
        </div>
        <p>The checkpoint holds complete pages. The journal records later changes.
          Each <code>↵</code> stands for one line feed. Recovery waits for the last line feed of a commit.</p>
        <div class="seed-panes">
          <div>
            <h3>Saved journal</h3>
            <pre data-ref="log"></pre>
          </div>
          <div>
            <h3>Next write</h3>
            <pre data-ref="preview"></pre>
          </div>
        </div>
        <div data-ref="experiment" hidden>
          <label class="seed-row">Bytes to save before stopping
            <strong data-ref="length"></strong>
            <input type="range" data-ref="cut" min="0" max="1" step="1" aria-label="Journal bytes to save before a crash">
          </label>
          <small>Underlined bytes reach the journal. The rest are lost in the simulated crash.</small>
          <div class="seed-actions">
            <button type="button" data-ref="short">One byte short</button>
            <button type="button" data-ref="full">Whole frame</button>
            <button type="button" data-ref="tear" class="btn">Write prefix &amp; crash</button>
          </div>
        </div>
        <label class="seed-checkbox"><input data-ref="keep" type="checkbox"> Keep old journal at next checkpoint to test stale history</label>
        <div class="seed-actions">
          <button type="button" data-ref="crash">Crash &amp; reopen</button>
          <small>Discard any draft and reload saved files.</small>
        </div>
        <p class="seed-status" data-ref="recovery" role="status"></p>
      </section>
      <section class="seed-panel">
        <h2>Follow a key through the index</h2>
        <form class="seed-query" data-ref="search">
          <label>Find key<input data-ref="query" type="number" min="1" max="65535" step="1" required value="4"></label>
          <button type="submit">Trace lookup</button>
        </form>
        <p class="seed-status" data-ref="trace" role="status"></p>
        <div data-ref="leaves" class="seed-leaves"></div>
        <h3>Label index</h3>
        <p>Each label lists the keys of all its packets. A packet with zero seeds still has a key.</p>
        <div data-ref="labels" class="seed-scroll"></div>
      </section>
      <section class="seed-panel">
        <div class="seed-row">
          <h2>Inspect a 64-byte page</h2>
          <select data-ref="page" aria-label="Choose a committed page"></select>
        </div>
        <p data-ref="space"></p>
        <div data-ref="inspector">
          <div class="seed-key">
            <span class="seed-head">Header</span>
            <span class="seed-dir">Slots</span>
            <span class="seed-free">Gap</span>
            <span class="seed-body">Bodies</span>
          </div>
          <div class="seed-panes">
            <div>
              <div class="seed-bytes" data-ref="bytes" role="group" aria-label="Page bytes in rows of eight"></div>
              <p data-ref="byte" class="seed-readout" role="status"></p>
              <small>Choose a byte or navigate with the arrow keys. Offsets begin at zero.</small>
            </div>
            <div data-ref="slots" class="seed-scroll"></div>
          </div>
        </div>
      </section>
    </div>`;

  const ui = Object.fromEntries([...root.querySelectorAll('[data-ref]')].map(n => [n.dataset.ref, n]));
  let db = new Catalogue(), page = 0, offset = 0, query = 4;
  const asText = wire => wire.replaceAll('\n', '↵\n');
  const button = (text, handler) => {
    const b = node('button', text);
    b.type = 'button';
    b.onclick = handler;
    return b;
  };
  const packet = row => row ? row[1] + ' ' + row[2] : '—';

  function readForm(row) {
    ui.key.value = row[0];
    ui.stock.value = row[1];
    ui.label.value = row[2];
  }

  function showRows() {
    const current = db.index.rows;
    const draft = db.draft;
    const keys = new Set([...current.keys(), ...(draft ? draft.keys() : [])]);
    const headings = ['Key', 'Committed', ...(draft ? ['Draft'] : []), 'Page · slot'];
    const result = [];
    for (const key of [...keys].sort((a, b) => a - b)) {
      const entry = db.index.entries.find(e => e[0] === key);
      const edit = button(key, () => {
        if (!db.draft) db.begin();
        readForm(db.draft.get(key) || current.get(key));
        render('Editing packet ' + key + '. Stage a put or delete to change the draft.');
        ui.stock.focus();
      });
      const given = packet(current.get(key));
      const row = [edit, given];
      if (draft) {
        const proposed = packet(draft.get(key));
        row.push(given === proposed ? proposed : node('strong', proposed, 'seed-change'));
      }
      row.push(entry ? entry[1] + ' · ' + entry[2] : '—');
      result.push(row);
    }
    ui.catalogue.replaceChildren(result.length ? table(headings, result) : node('p', 'The catalogue is empty.'));
    ui.edit.hidden = ui.publish.hidden = !draft;
    ui.begin.disabled = ui.trade.disabled = ui.checkpoint.disabled = !!draft;
    ui.trade.disabled ||= (current.get(4)?.[1] ?? 0) < 4 || current.get(4)?.[2] !== 'rye' ||
      current.get(9)?.[2] !== 'rye' || current.get(9)?.[1] > 65531;
    ui.sequence.textContent = 'Committed · ' + db.sequence + (draft ? ' · Draft open' : '');
  }

  function showWire(change = false) {
    const write = db.preview();
    ui.log.textContent = db.journal ? asText(db.journal) : 'Empty journal';
    ui.sizes.textContent = 'Checkpoint ' + db.image.sequence + ' · ' + quantity(db.journal.length, 'journal byte');
    ui.experiment.hidden = !write;
    if (write) {
      const cut = change ? Number(ui.cut.value) : write.length - 1;
      ui.cut.max = write.length;
      ui.cut.value = cut;
      ui.length.textContent = cut + ' / ' + write.length;
      ui.preview.replaceChildren(node('u', asText(write.slice(0, cut))),
        node('span', asText(write.slice(cut)), 'seed-missing'));
    } else {
      ui.preview.textContent = db.draft ? 'No changes to write.' : 'Stage a change to test a cut.';
    }
  }

  function inspectByte(local, focus = false) {
    offset = local;
    const bytes = pack(db.pages[page]);
    const [, description] = byteInfo(bytes, offset);
    ui.byte.textContent = 'Offset ' + offset + ' · ' + description + ' · ' +
      hex(bytes[offset]) + ' hex = ' + bytes[offset];
    [...ui.bytes.children].forEach((b, i) => {
      b.tabIndex = i === offset ? 0 : -1;
      b.setAttribute('aria-pressed', String(i === offset));
    });
    if (focus) ui.bytes.children[offset].focus();
  }

  function showPage() {
    page = Math.max(0, Math.min(page, db.pages.length - 1));
    ui.page.replaceChildren();
    ui.inspector.hidden = ui.page.hidden = !db.pages.length;
    if (!db.pages.length) {
      ui.space.textContent = 'No pages. Commit a packet to allocate page 0.';
      return;
    }
    db.pages.forEach((_, i) => ui.page.add(new Option('Page ' + i, String(i))));
    ui.page.value = String(page);
    const slots = db.pages[page], bytes = pack(slots);
    const gap = bytes[2] - 4 - 2 * slots.length;
    ui.space.textContent = quantity(bytes[3], 'live row') + ' · ' + quantity(gap, 'free byte') + ' · ' +
      quantity(capacity(slots), 'byte') + ' available for a new body after slot costs.';
    ui.bytes.replaceChildren();
    bytes.forEach((byte, i) => {
      const [kind, info] = byteInfo(bytes, i);
      const b = button(hex(byte), () => inspectByte(i, true));
      b.className = 'seed-' + kind;
      b.title = 'Offset ' + i + ' · ' + info + ' · ' + byte;
      b.setAttribute('aria-label', b.title);
      ui.bytes.append(b);
    });
    const rows = slots.map((row, i) => [
      button(i, () => inspectByte(4 + 2 * i, true)),
      bytes[4 + 2 * i], bytes[5 + 2 * i], row ? row[0] : 'Hole',
    ]);
    ui.slots.replaceChildren(rows.length ? table(['Slot', 'Start', 'Size', 'Key'], rows)
      : node('p', 'This interior page is available for reuse.'));
    inspectByte(offset);
  }

  function trace(follow = false) {
    ui.query.value = query;
    const { bounds, leaves, labels, rows } = db.index;
    let lo = 0, hi = bounds.length;
    const probes = [];
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2);
      probes.push(bounds[mid]);
      if (bounds[mid] < query) lo = mid + 1;
      else hi = mid;
    }
    const candidate = leaves[lo];
    const entry = candidate?.find(e => e[0] === query);
    let answer;
    if (entry) {
      const [, p, s] = entry;
      answer = 'Leaf ' + lo + ' → page ' + p + ', slot ' + s + ' → ' + packet(rows.get(query)) + '.';
      if (follow) {
        page = p;
        offset = pack(db.pages[p])[4 + 2 * s];
      }
    } else {
      answer = candidate ? 'Leaf ' + lo + ' is the candidate, but it has no such key.'
        : 'No leaf reaches this key.';
    }
    ui.trace.textContent = 'Key ' + query + ' · Upper bounds checked ' + (probes.join(' → ') || '—') + '. ' + answer;
    ui.leaves.replaceChildren();
    leaves.forEach((leaf, i) => {
      const item = node('div', '', i === lo ? 'seed-current' : '');
      item.append(node('strong', 'Leaf ' + i + ' · max ' + bounds[i]));
      item.append(node('span', leaf.map(t => t[0]).join(' · ')));
      ui.leaves.append(item);
    });
    const names = [...labels.keys()].sort().map(name => {
      const keys = labels.get(name);
      const total = keys.reduce((sum, id) => sum + rows.get(id)[1], 0);
      return [name, keys.join(', '), keys.length, total];
    });
    ui.labels.replaceChildren(names.length ? table(['Label', 'Keys', 'Packets', 'Seeds'], names)
      : node('p', 'No labels yet.'));
    showPage();
  }

  function render(text) {
    ui.notice.textContent = text;
    ui.recovery.textContent = '';
    showRows();
    showWire();
    trace();
  }

  function crash(append = '') {
    db.journal += append;
    const { replayed, skipped, dropped } = db.reopen();
    const message = 'Reopened at sequence ' + db.sequence + '. Replayed ' +
      quantity(replayed, 'batch', 'batches') + ', skipped ' +
      quantity(skipped, 'old batch', 'old batches') + ' and discarded ' +
      quantity(dropped, 'unfinished byte') + '.';
    render(message);
    ui.recovery.textContent = message;
  }

  ui.begin.onclick = () => {
    db.begin();
    render('Draft started. A put or delete changes your private view first.');
    ui.key.focus();
  };
  ui.trade.onclick = () => {
    db.begin();
    const sender = db.draft.get(4), receiver = db.draft.get(9);
    db.draft.set(4, [4, sender[1] - 4, 'rye']);
    db.draft.set(9, [9, receiver[1] + 4, 'rye']);
    readForm(db.draft.get(4));
    render('Four seeds moved in the draft. Compare both columns, then try the crash test below.');
  };
  ui.edit.onsubmit = event => {
    event.preventDefault();
    const key = Number(ui.key.value), stock = Number(ui.stock.value), label = ui.label.value;
    if (!Number.isInteger(key) || !Number.isInteger(stock) || !/^[a-z]{1,20}$/.test(label)) return;
    if (!db.draft.has(key) && db.draft.size >= 64) {
      ui.notice.textContent = 'This sandbox holds up to 64 packets. Remove one first.';
      return;
    }
    db.draft.set(key, [key, stock, label]);
    render('Put staged for packet ' + key + '. The committed table is unchanged.');
  };
  ui.remove.onclick = () => {
    if (!ui.key.reportValidity()) return;
    const key = Number(ui.key.value);
    const removed = db.draft.delete(key);
    render(removed ? 'Delete staged for key ' + key + '.' : 'Key ' + key + ' was already absent.');
  };
  ui.commit.onclick = () => {
    const changed = !!db.preview();
    db.commit();
    render(changed ? 'Complete frame saved. The new rows and both indexes are visible.' :
      'No changes. The sequence and journal stayed put.');
  };
  ui.cancel.onclick = () => {
    db.draft = null;
    render('Rolled back. No journal bytes were written.');
  };
  ui.checkpoint.onclick = () => {
    db.checkpoint(ui.keep.checked);
    render('Checkpoint ' + db.sequence + ' installed. ' + (ui.keep.checked ?
      'The old journal remains. Crash and reopen to see recovery skip it.' : 'Old history retired.'));
  };
  ui.reset.onclick = () => {
    db = new Catalogue();
    query = 4;
    page = offset = 0;
    ui.keep.checked = false;
    readForm(db.index.rows.get(4));
    render('Restored the example. The previous sandbox draft is gone.');
  };
  ui.cut.oninput = () => showWire(true);
  ui.short.onclick = () => { ui.cut.value = Number(ui.cut.max) - 1; showWire(true); };
  ui.full.onclick = () => { ui.cut.value = ui.cut.max; showWire(true); };
  ui.tear.onclick = () => crash(db.preview().slice(0, Number(ui.cut.value)));
  ui.crash.onclick = () => crash();
  ui.search.onsubmit = event => {
    event.preventDefault();
    query = Number(ui.query.value);
    trace(true);
  };
  ui.page.onchange = () => { page = Number(ui.page.value); offset = 0; showPage(); };
  ui.bytes.onkeydown = event => {
    const shift = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -8, ArrowDown: 8 }[event.key];
    if (shift) {
      event.preventDefault();
      inspectByte(Math.max(0, Math.min(63, offset + shift)), true);
    }
  };
  render('Checkpoint 1 restored. Sequence 2 deleted key 13, leaving a hole in page 0.');
}
