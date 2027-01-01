// Harbor interprets bounded arrays of data. One snapshot is kept per completed tick.
const operations = "SET ADD JNZ OUT EXIT BAD SLEEP YIELD LOAD STORE OPEN CLOSE SEEK WRITE READ SEND RECV".split(" ");
const withOperand = new Set("SET ADD JNZ SLEEP LOAD STORE OPEN SEEK".split(" "));
const live = new Set(["RUN", "SLEEP", "SEND", "RECV"]);
const demos = [
  ["Gate and printer", "Who gets the first ticket? Step until the reader wakes, then find its retry.", [1,2,20,[
    [["RECV",0],["OUT",0],["EXIT",0]],
    [["SET",9],["SEND",0],["EXIT",0]]
  ]]],
  ["File race", "Run to the end. Change the quantum from 1 to 4 and run again. Which byte survives in file 0?", [1,2,20,[
    [["SET",8],["OPEN",0],["ADD",1],["WRITE",0],["EXIT",0]],
    [["OPEN",0],["SET",2],["WRITE",0],["EXIT",0]]
  ]]],
  ["Memory pressure", "A guest keeps private memory while asleep. Give the machine a second frame and compare the display.", [2,1,20,[
    [["SET",44],["STORE",2],["SLEEP",2],["OUT",0],["EXIT",0]],
    [["LOAD",2],["OUT",0],["EXIT",0]]
  ]]],
  ["Waiting for space", "Find the first blocked instruction. Add a second guest with RECV and EXIT to get the sender moving.", [2,2,30,[
    [["SET",7],["STORE",5],["SEND",0],["SEND",0],["SEND",0],["EXIT",0]]
  ]]],
  ["Counting down", "Follow a jump back to slot 1. Lower the tick budget to 10. Does the display change?", [1,2,20,[
    [["SET",3],["OUT",0],["ADD",-1],["JNZ",1],["EXIT",0]]
  ]]],
  ["Timer bell", "Watch the queue at boundary 2. Give each guest two ticks per turn. Which guest now prints first?", [1,2,20,[
    [["SLEEP",1],["OUT",0],["EXIT",0]],
    [["SET",5],["OUT",0],["EXIT",0]]
  ]]]
];

function requireImage(image) {
  if (!Array.isArray(image) || image.length !== 4)
    throw new Error("Enter [quantum, frames, limit, programs].");
  const [q, frames, limit, programs] = image;
  function number(n, max, label, min = 1) {
    if (!Number.isInteger(n) || n < min || n > max)
      throw new Error(label + " must be an integer from " + min + " to " + max + ".");
  }
  number(q, 4, "Quantum");
  number(frames, 6, "Frames");
  number(limit, 80, "Tick limit");
  if (!Array.isArray(programs) || programs.length < 1 || programs.length > 4)
    throw new Error("Supply one to four guest programs.");
  programs.forEach((program, p) => {
    if (!Array.isArray(program) || program.length > 32)
      throw new Error("P" + p + " needs a list of at most 32 instructions.");
    program.forEach((pair, i) => {
      const where = "P" + p + " slot " + i;
      if (!Array.isArray(pair) || pair.length !== 2 || !operations.includes(pair[0]))
        throw new Error(where + " needs a pair with a known instruction. Use BAD to test a fault.");
      if (pair[0] === "SLEEP") number(pair[1], 8, where + " sleep time");
      else number(pair[1], 300, where + " operand", -300);
    });
  });
}

function instruction(pair) {
  if (!pair) return "invalid fetch";
  return pair[0] + (withOperand.has(pair[0]) ? " " + pair[1] : "");
}

export function boot(image) {
  requireImage(image);
  const [q, frames, limit, programs] = image;
  const guests = programs.map(() => ({
    pc: 0, a: 0, state: "RUN", alarm: -1, pages: [-1,-1,-1,-1], cursor: null,
    attempts: 0, first: -1, last: -1
  }));
  const ready = guests.map((_, p) => p);
  const readers = [], writers = [], trace = [], log = [], pipe = [], files = [[], [], []];
  const ram = Array(frames * 4).fill(0);
  const owners = Array(frames).fill(null);
  let left = q, switches = 0, idle = 0;
  const snapshots = [];
  let note = ["Booted. Each guest starts at slot 0 with a zero byte."];
  function wake(p) {
    guests[p].state = "RUN";
    guests[p].alarm = -1;
    ready.push(p);
    note.push("P" + p + " woke.");
  }
  function transfer(g, p, send) {
    if (send ? pipe.length === 2 : pipe.length === 0) {
      g.pc--;
      g.state = send ? "SEND" : "RECV";
      (send ? writers : readers).push(p);
      note.push("The pipe is " + (send ? "full" : "empty") + ". Retry slot " + g.pc + " after waking.");
      return;
    }
    if (send) pipe.push(g.a);
    else g.a = pipe.shift();
    note.push((send ? "Sent " : "Received ") + g.a + ".");
    const peers = send ? readers : writers;
    if (peers.length) wake(peers.shift());
  }
  function memory(g, p, op, n) {
    if (n < 0 || n >= 16) {
      g.state = "ADDR";
      return;
    }
    const page = n >> 2;
    let frame = g.pages[page];
    if (frame === -1) {
      frame = owners.indexOf(null);
      if (frame === -1) {
        g.state = "FULL";
        return;
      }
      g.pages[page] = frame;
      owners[frame] = [p,page];
      ram.fill(0, frame * 4, frame * 4 + 4);
      note.push("Page " + page + " claimed frame " + frame + ".");
    }
    const index = frame * 4 + n % 4;
    if (op === "LOAD") g.a = ram[index];
    else ram[index] = g.a;
    note.push("RAM[" + index + "] holds " + g.a + ".");
  }
  function file(g, op, n) {
    if (op === "OPEN" && n >= 0 && n < 3) {
      g.cursor = [n, 0];
      note.push("Opened file " + n + " at offset 0.");
    } else if (op === "OPEN" || !g.cursor) g.state = "IO";
    else if (op === "CLOSE") {
      g.cursor = null;
      note.push("Closed the cursor.");
    } else {
      const [f, offset] = g.cursor;
      const data = files[f];
      if (op === "SEEK") {
        if (n < 0 || n > data.length) g.state = "IO";
        else g.cursor[1] = n;
      } else if (op === "WRITE") {
        if (offset === 8) g.state = "IO";
        else {
          data[offset] = g.a;
          g.cursor[1]++;
        }
      } else if (offset === data.length) {
        g.a = 0;
        note.push("At file end. Read zero without moving.");
      } else {
        g.a = data[offset];
        g.cursor[1]++;
      }
      if (g.state === "RUN") note.push("File " + f + " cursor at " + g.cursor[1] + ".");
    }
  }
  for (let t = 0; ; t++) {
    const reason = guests.every(g => !live.has(g.state)) ? "DONE"
      : guests.every(g => !["RUN","SLEEP"].includes(g.state)) ? "DEADLOCK"
      : t === limit ? "LIMIT" : "GO";
    const states = guests.map(g => g.state);
    const stats = guests.map(g => [g.state,g.attempts,g.first,g.last]);
    const report = [reason,log,[idle,switches,stats],files,pipe,owners.filter(x => x === null).length];
    const state = [states,guests.map(g => [g.pc,g.a]),ready,guests.map(g => g.alarm),left,trace,log,
      guests.map(g => g.pages),ram,files,guests.map(g => g.cursor),pipe];
    snapshots.push(JSON.parse(JSON.stringify({state,report,readers,writers,owners,note: note.join(" ")})));
    if (reason !== "GO") return snapshots;

    const pid = ready.length ? ready.shift() : -1;
    if (pid >= 0 && t && trace[t-1] >= 0 && trace[t-1] !== pid) switches++;
    trace.push(pid);
    note = ["Tick " + t + " ·"];
    let yielded = false;
    if (pid < 0) {
      idle++;
      note.push("Idle while waiting for a timer.");
    } else {
      const g = guests[pid];
      if (g.attempts === 0) g.first = t;
      g.attempts++;
      g.last = t;
      const pair = programs[pid][g.pc++];
      const [op, n] = pair || ["BAD",0];
      note.push("P" + pid + " · " + instruction(pair) + ".");
      switch (op) {
        case "SET": case "ADD":
          g.a = ((op === "ADD" ? g.a : 0) + n) & 255;
          note.push("The accumulator is now " + g.a + ".");
          break;
        case "JNZ":
          if (g.a) g.pc = n;
          note.push("Continue at slot " + g.pc + ".");
          break;
        case "OUT": log.push([t,pid,g.a]); note.push("Printed " + g.a + "."); break;
        case "YIELD": yielded = true; break;
        case "EXIT": g.state = "EXIT"; break;
        case "BAD": g.state = "FAULT"; break;
        case "SEND": case "RECV": transfer(g, pid, op === "SEND"); break;
        case "SLEEP":
          g.alarm = t + 1 + n;
          g.state = "SLEEP";
          note.push("Alarm set for boundary " + g.alarm + ".");
          break;
        case "LOAD": case "STORE": memory(g, pid, op, n); break;
        default: file(g, op, n);
      }
      if (!live.has(g.state)) {
        note.push("P" + pid + " ended with " + g.state + ". Private resources released.");
        g.pages.forEach(f => {
          if (f < 0) return;
          owners[f] = null;
          ram.fill(0, f * 4, f * 4 + 4);
        });
        g.pages.fill(-1);
        g.cursor = null;
      }
    }
    guests.forEach((g, p) => {
      if (g.alarm === t + 1) wake(p);
    });
    if (pid >= 0) {
      left--;
      if (guests[pid].state !== "RUN") left = q;
      else if (yielded || !left) {
        ready.push(pid);
        left = q;
      } else ready.unshift(pid);
    }
  }
}

function imageText(image) {
  return "[\n  " + image.slice(0,3).join(", ") + ",\n  [\n    " +
    image[3].map(program => JSON.stringify(program)).join(",\n    ") + "\n  ]\n]";
}

export function mount(root) {
  const lab = document.createElement("div");
  lab.className = "harbor";
  lab.innerHTML = `
    <div class="hb-head">
      <div><span class="eyebrow">One CPU · four guest slots</span><h2>Harbor</h2></div>
      <label>Workload<select data-hb="demo"></select></label>
    </div>
    <p data-hb="prompt"></p>
    <details class="hb-source">
      <summary>Edit the boot image</summary>
      <label>JSON from lesson 28 or 30
        <textarea data-hb="source" rows="7" maxlength="12000" spellcheck="false"></textarea>
      </label>
      <div class="hb-line">
        <button type="button" data-hb="apply" class="btn">Boot this image</button>
        <button type="button" data-hb="undo">Discard edits</button>
      </div>
      <p data-hb="error" role="alert"></p>
      <p>Enter [quantum, frames, limit, programs]. Supply 1–4 programs of up to 32 pairs like <code>["ADD",1]</code>. Each operand is an integer from −300 to 300. SLEEP needs 1–8. Set unused operands to zero. Use BAD for an intentional fault.</p>
      <small data-hb="ops"></small>
    </details>
    <div class="hb-settings">
      <label>Quantum<select data-hb="q"></select></label>
      <label>Frames<select data-hb="f"></select></label>
      <label>Tick limit<select data-hb="l"></select></label>
    </div>
    <div class="hb-console">
      <div class="hb-line">
        <button type="button" data-hb="step" class="btn">Step</button>
        <button type="button" data-hb="back">Back</button>
        <button type="button" data-hb="run">Run to end</button>
        <button type="button" data-hb="reset">Restart</button>
      </div>
      <div class="hb-status" role="status">
        <strong data-hb="position"></strong>
        <span data-hb="action"></span>
      </div>
      <div data-hb="timeline" class="hb-strip" aria-hidden="true"></div>
      <input data-hb="slider" aria-label="Inspect a tick boundary" type="range" min="0" value="0">
      <small>One block per tick. A number is a PID. A dash marks an idle tick. Drag or use the arrow keys to replay.</small>
    </div>
    <div class="hb-line hb-meta" data-hb="meta"></div>
    <div data-hb="guests" class="hb-guests"></div>
    <section class="hb-outputs"><h3>Display events</h3><div data-hb="events"></div></section>
    <div class="hb-devices">
      <section><h3>Physical memory</h3><div data-hb="ram"></div></section>
      <section><h3>Shared files</h3><div data-hb="files"></div></section>
      <section><h3>Pipe</h3><div data-hb="pipe"></div></section>
    </div>
    <details class="hb-export">
      <summary>Inspect JSON at this boundary</summary>
      <p>Use the state to compare your lesson 28 simulator. The lesson 30 report appears once the machine stops. At an earlier boundary, choose that tick count as your budget to test a shorter run.</p>
      <label>State · lesson 28<textarea data-hb="state" rows="4" readonly></textarea></label>
      <label>Report · lesson 30<textarea data-hb="report" rows="3" readonly></textarea></label>
      <small>Select the text and copy it to compare with the offline kit.</small>
    </details>`;
  root.replaceChildren(lab);
  const ui = Object.fromEntries(Array.from(lab.querySelectorAll("[data-hb]"), el => [el.dataset.hb, el]));
  function options(select, values) {
    values.forEach((name, i) => {
      const opt = document.createElement("option");
      opt.textContent = name;
      opt.value = String(i + 1);
      select.append(opt);
    });
  }
  options(ui.demo, demos.map(d => d[0]).concat("Custom workload"));
  ui.demo.lastElementChild.disabled = true;
  for (const [key, max] of [["q",4],["f",6],["l",80]]) {
    options(ui[key], Array.from({length: max}, (_, i) => i + 1));
  }
  ui.ops.textContent = "Commands · " + operations.join(" ");
  let image, history;
  let tick = 0;
  function append(parent, tag, text, cls = "") {
    const el = document.createElement(tag);
    el.textContent = text;
    el.className = cls;
    parent.append(el);
    return el;
  }
  const queue = list => list.length ? list.map(p => "P" + p).join(" → ") : "empty";
  function bytes(parent, values, count) {
    const bar = append(parent, "div", "", count === 2 ? "hb-bytes hb-pipe" : "hb-bytes");
    for (let i = 0; i < count; i++) {
      append(bar, "span", values[i] ?? "·", i < values.length ? "" : "empty");
    }
  }
  function render() {
    const {state,report,note,readers,writers,owners} = history[tick];
    const [states,regs,ready,alarms,left,trace,log,tables,ram,files,cursors,pipe] = state;
    const [reason,,[idle,switches,rows]] = report;
    const done = reason !== "GO";
    ui.position.textContent = "Boundary " + tick + " · " + (done ? reason :
      ready.length ? "Next P" + ready[0] + " · " + instruction(image[3][ready[0]][regs[ready[0]][0]]) : "Next idle");
    ui.action.textContent = note;
    ui.state.value = JSON.stringify(state);
    ui.report.value = done ? JSON.stringify(report) : "Still running. Choose Run to end to get a final report.";
    ui.slider.value = String(tick);
    ui.step.disabled = ui.run.disabled = done;
    ui.reset.disabled = ui.back.disabled = tick === 0;
    ui.timeline.replaceChildren();
    history[history.length - 1].state[5].forEach((pid, i) => {
      const el = append(ui.timeline, "span", i >= tick ? "·" : pid < 0 ? "–" : pid, i >= tick ? "future" : "hb-p" + pid);
      el.title = "Tick " + i;
    });
    ui.meta.replaceChildren();
    for (const text of ["Ready · " + queue(ready), "Slice left · " + left, "Idle · " + idle, "Switches · " + switches])
      append(ui.meta, "strong", text);
    ui.guests.replaceChildren();
    states.forEach((s,p) => {
      const [pc,a] = regs[p];
      const active = !done && p === ready[0];
      const box = append(ui.guests, "section", "", "hb-p" + p + (active ? " hb-next" : ""));
      append(box, "h3", "P" + p + " · " + s + (active ? " · next" : ""));
      append(box, "div", "PC " + pc + "   a " + a + "   used " + rows[p][1], "hb-registers");
      append(box, "div", live.has(s) ? instruction(image[3][p][pc]) : "Stopped", "hb-instruction");
      if (s === "SLEEP") append(box, "div", "Wake at " + alarms[p]);
      const cursor = cursors[p];
      append(box, "div", cursor ? "File " + cursor[0] + " · offset " + cursor[1] : "Cursor closed");
      append(box, "small", "Pages 0–3 → frames");
      bytes(box, tables[p].map(f => f < 0 ? "–" : f), 4);
    });
    ui.events.replaceChildren();
    if (!log.length) append(ui.events, "small", "No bytes printed yet.");
    for (const [time,p,value] of log) append(ui.events, "span", "t" + time + " · P" + p + " → " + value, "hb-p" + p);
    ui.ram.replaceChildren();
    owners.forEach((holder,f) => {
      append(ui.ram, "small", "Frame " + f + (holder ? " · P" + holder[0] + " page " + holder[1] : " · free"));
      bytes(ui.ram, ram.slice(4*f,4*f+4), 4);
    });
    ui.files.replaceChildren();
    files.forEach((data, f) => {
      append(ui.files, "small", "File " + f + " · " + data.length + " / 8");
      bytes(ui.files, data, 8);
    });
    ui.pipe.replaceChildren();
    append(ui.pipe, "small", "Oldest first · " + pipe.length + " / 2");
    bytes(ui.pipe, pipe, 2);
    append(ui.pipe, "div", "Readers · " + queue(readers));
    append(ui.pipe, "div", "Writers · " + queue(writers));
  }
  function pending(changed) {
    ui.error.textContent = "";
    ui.source.removeAttribute("aria-invalid");
    for (const field of [ui.demo, ui.q, ui.f, ui.l]) field.disabled = changed;
    if (changed) ui.error.textContent = "The controls below still show the previous image. Boot or discard your edits to change settings.";
  }
  function reset(next) {
    history = boot(next);
    image = next;
    [ui.q.value, ui.f.value, ui.l.value] = next.slice(0,3).map(String);
    ui.source.value = imageText(next);
    ui.slider.max = String(history.length - 1);
    pending(false);
    tick = 0;
    render();
  }
  function loadDemo() {
    const [, prompt, data] = demos[Number(ui.demo.value) - 1];
    ui.prompt.textContent = prompt;
    reset(data);
  }
  ui.demo.onchange = loadDemo;
  ui.source.oninput = () => pending(ui.source.value !== imageText(image));
  ui.apply.onclick = () => {
    try {
      reset(JSON.parse(ui.source.value));
      ui.demo.selectedIndex = demos.length;
      ui.prompt.textContent = "Custom workload. Follow the highlighted guest and predict the next register change.";
    } catch (error) {
      ui.error.textContent = error instanceof SyntaxError ?
        "Check the JSON brackets, double quotes and commas. The previous image is still loaded." : error.message;
      ui.source.setAttribute("aria-invalid", "true");
      ui.source.focus();
    }
  };
  ui.undo.onclick = () => { ui.source.value = imageText(image); pending(false); };
  for (const field of [ui.q, ui.f, ui.l]) {
    field.onchange = () => reset([+ui.q.value, +ui.f.value, +ui.l.value, image[3]]);
  }
  ui.step.onclick = () => { tick++; render(); };
  ui.back.onclick = () => { tick--; render(); };
  ui.reset.onclick = () => { tick = 0; render(); };
  ui.run.onclick = () => { tick = history.length - 1; render(); };
  ui.slider.oninput = () => { tick = +ui.slider.value; render(); };
  loadDemo();
}
