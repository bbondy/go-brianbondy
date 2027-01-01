// A project workbook has one public lesson stream, separate solution files
// and a lazy, course-specific playground. No learner input leaves the page.
(() => {
  const page = document.querySelector('.project-course');
  const id = page.dataset.id;
  const base = '/static/courses/' + id + '/';
  const menu = document.getElementById('index');
  const search = document.getElementById('search');
  const list = document.getElementById('list');
  const pad = (n) => String(n).padStart(2, '0');
  const done = (n) => CourseCheck.done(id, n);
  const escape = (s) => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
  const inline = (s) => escape(s).replace(/`([^`]+)`/g, '<code>$1</code>');
  const paragraphs = (s) => s.split(/\n\n+/).map((part) =>
    '<p>' + inline(part).replaceAll('\n', '<br>') + '</p>').join('');
  let course, lessons, units, cleanup;
  let preferCPP = false;
  const responses = new Map();

  async function read(file) {
    const result = await fetch(base + file);
    if (!result.ok) throw new Error('Could not load ' + file);
    return result.json();
  }

  function code(text, label) {
    return `<div class="example-block">
      <div class="row"><small>${escape(label)}</small><button type="button" data-copy>Copy</button></div>
      <pre tabindex="0">${escape(text)}</pre></div>`;
  }

  function table([header, ...rows]) {
    return `<div class="table" tabindex="0"><table><thead><tr>
      ${header.map((v) => '<th scope="col">' + inline(v) + '</th>').join('')}
      </tr></thead><tbody>${rows.map((row) =>
        '<tr>' + row.map((v) => '<td>' + inline(v) + '</td>').join('') + '</tr>').join('')}
      </tbody></table></div>`;
  }

  function section(s) {
    return `<section class="reading">
      <h2>${inline(s.title)}</h2>${paragraphs(s.body)}
      ${s.table ? table(s.table) : ''}
      ${s.code ? code(s.code, 'Example') : ''}
      ${s.caption ? paragraphs(s.caption) : ''}
    </section>`;
  }

  function lessonLink(d, current) {
    const passed = done(d.number);
    return `<a class="jump${current === d.number ? ' active' : ''}" href="#${d.number}"
      ${current === d.number ? 'aria-current="page"' : ''}>
      <span class="num">${pad(d.number)}</span>${escape(d.title)}
      ${passed ? '<span class="passed" aria-label="Passed">✓</span>' : ''}</a>`;
  }

  function unitLinks(number) {
    return `<div class="actions">
      <a class="link" href="#trace-${number}">Step through an example</a>
      <a class="link" href="#review-${number}">Review this unit</a>
      <a class="link" href="#tests-${number}">Design tests</a>
      <a class="link" href="#debug-${number}">Debug a program</a>
    </div>`;
  }

  async function traceExample(group) {
    const unit = group.lessons[0].unit;
    page.innerHTML = `<div class="eyebrow">Unit ${pad(unit)} · Step through an example</div>
      <div class="trace-example"><p role="status">Loading example…</p></div>`;
    const root = page.querySelector('.trace-example');
    let trace;
    try {
      trace = await read(`trace-${unit}.json`);
    } catch (error) {
      console.error(error);
      root.innerHTML = '<p role="alert">Could not open this example. Reload the page to try again.</p>';
      return;
    }
    if (!root.isConnected) return;
    const { lesson, title, intro, listing, labels, initial, steps } = trace;
    document.title = title + ' | ' + course.title;
    root.innerHTML = `<h1>${escape(title)}</h1>${paragraphs(intro)}
      <p class="small">Predict the value after each highlighted line. You can reveal any step. This practice does not affect your course progress.</p>
      <section class="sheet">
        <div class="row"><strong data-position></strong><button type="button" class="link" data-reset>Start over</button></div>
        <ol class="trace-lines">${listing.map(line => `<li><code>${escape(line)}</code></li>`).join('')}</ol>
        <div data-state></div>
        <form>
          <label for="prediction"></label>
          <div class="actions">
            <input id="prediction" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="128">
            <button class="btn" type="submit">Check prediction</button>
            <button type="button" data-show>Reveal step</button>
          </div>
        </form>
        <div role="status" aria-atomic="true"></div>
        <div class="actions">
          <button type="button" data-back>Previous step</button>
          <button type="button" class="btn" data-next>Next step</button>
        </div>
      </section>
      <section class="reading" data-end hidden>
        <h2>Change one thing</h2>${paragraphs(trace.experiment)}
        <details class="fold"><summary>Check your prediction</summary>${paragraphs(trace.answer)}</details>
      </section>
      <nav class="bar"><a href="#home">Course outline</a>
        <a href="#${lesson}">Return to lesson ${lesson}</a>
        <a href="#review-${unit}">Review unit ${unit}</a>
      </nav>`;
    const get = selector => root.querySelector(selector);
    const form = get('form');
    const input = get('input');
    const feedback = get('[role="status"]');
    const back = get('[data-back]');
    const next = get('[data-next]');
    const end = get('[data-end]');
    let index = 0;
    const previous = () => index ? steps[index - 1].values : initial;

    function state(after) {
      const before = previous();
      const step = steps[index];
      get('[data-state]').innerHTML = `<div class="eyebrow">${after ? 'After' : 'Before'} line ${step.line}</div>
        <dl>${labels.map((name, i) => {
          const changed = after && step.values[i] !== before[i];
          return `<div class="${step.focus === i ? 'watched' : ''}">
            <dt>${escape(name)}</dt>
            <dd>${changed ? `<span>${escape(before[i])} → </span>` : ''}${escape(after ? step.values[i] : before[i])}</dd>
          </div>`;
        }).join('')}</dl>`;
    }

    function begin(position, focus = true) {
      index = position;
      const step = steps[index];
      get('[data-position]').textContent = `Step ${index + 1} of ${steps.length} · Line ${step.line}`;
      root.querySelectorAll('li').forEach((row, i) => {
        if (i + 1 === step.line) row.setAttribute('aria-current', 'step');
        else row.removeAttribute('aria-current');
      });
      state(false);
      get('label').innerHTML = inline(step.prompt);
      input.placeholder = `Predict ${labels[step.focus]}`;
      form.hidden = false;
      feedback.replaceChildren();
      input.value = '';
      back.disabled = !index;
      next.hidden = end.hidden = true;
      get('details').open = false;
      if (focus) input.focus();
    }

    function reveal(correct) {
      const step = steps[index];
      state(true);
      form.hidden = true;
      feedback.innerHTML = `<strong>${correct ? 'Correct. ' : ''}${escape(labels[step.focus])} = ${escape(step.values[step.focus])}</strong>${paragraphs(step.explain)}`;
      next.hidden = index === steps.length - 1;
      end.hidden = !next.hidden;
      (next.hidden ? get('summary') : next).focus();
    }

    form.onsubmit = event => {
      event.preventDefault();
      const step = steps[index];
      if (input.value.trim().toLowerCase() === step.values[step.focus].toLowerCase()) {
        reveal(true);
      } else {
        feedback.textContent = input.value.trim()
          ? `Try again. Review the values before line ${step.line}. What will ${labels[step.focus]} be after it runs?`
          : 'Enter a prediction or reveal this step.';
        input.focus();
        input.select();
      }
    };
    get('[data-show]').onclick = () => reveal(false);
    get('[data-reset]').onclick = () => begin(0);
    next.onclick = () => begin(index + 1);
    back.onclick = () => begin(index - 1);
    begin(0, false);
  }

  // A test exposes a bug when that version's output differs from the contract.
  // Keep the answer matrix out of the initial workbook download.
  async function designTests(group) {
    const number = group.lessons[0].unit;
    page.innerHTML = `<div class="eyebrow">Unit ${pad(number)} · Test design</div>
      <div id="test-design"><p role="status">Loading exercise…</p></div>`;
    const root = page.querySelector('#test-design');
    try {
      const p = await read('tests-' + number + '.json');
      if (!root.isConnected) return;
      document.title = p.title + ' | ' + course.title;
      root.innerHTML = `<h1>${escape(p.title)}</h1>
        ${paragraphs(p.contract)}
        <section class="reading">
          <h2>Catch three bugs</h2>
          <p>Three versions each have one bug. Each follows the rules above except for the change listed here.</p>
          <ol>${p.faults.map(s => '<li>' + inline(s) + '</li>').join('')}</ol>
        </section>
        <form class="sheet">
          <h2>Choose your tests</h2>
          <p>Each input is paired with the correct output. Pick as few inputs as possible to catch all three bugs. You catch a bug when that version prints a different answer.</p>
          <div class="test-grid">
            ${p.tests.map(([input, expected], i) => `<label>
              <input type="checkbox" value="${i}">
              <span><small>Input</small><code>${escape(input)}</code></span>
              <span><small>Expected</small><code>${escape(expected)}</code></span>
            </label>`).join('')}
          </div>
          <div class="actions">
            <button class="btn" type="submit">Run selected tests</button>
            <button type="reset">Clear selection</button>
          </div>
          <p role="status"></p>
          <div class="test-results"></div>
        </form>
        <section class="reading">
          <div class="actions">${button('clue', 'hint')}${button('pair', 'one solution')}</div>
          <div id="clue" hidden>${paragraphs(p.hint)}</div>
          <div id="pair" hidden>${paragraphs(p.explanation)}</div>
          <p class="small">Optional practice. Your program checks and saved progress stay the same.</p>
        </section>
        <nav class="bar"><a href="#home">Outline</a><a href="#review-${number}">Review unit</a>
          <a href="#debug-${number}">Debug a program</a></nav>`;
      const form = root.querySelector('form');
      const status = form.querySelector('[role=status]');
      const output = form.querySelector('.test-results');
      const clear = () => {
        status.textContent = '';
        output.replaceChildren();
      };
      form.onchange = clear;
      form.onreset = clear;
      form.onsubmit = (event) => {
        event.preventDefault();
        const rows = Array.from(form.querySelectorAll('input:checked'), el => p.tests[Number(el.value)]);
        if (!rows.length) {
          status.textContent = 'Pick at least one input first.';
          return;
        }
        const missed = [];
        output.innerHTML = p.faults.map((_, i) => {
          const found = rows.some(row => row[i + 2] !== row[1]);
          if (!found) missed.push(i + 1);
          const tests = rows.map(row => `<li><code>${escape(row[0])}</code> gives <code>${escape(row[i + 2])}</code> · ${
            row[i + 2] === row[1] ? 'matches' : 'expected <code>' + escape(row[1]) + '</code>'}</li>`);
          return `<h3>Bug ${i + 1} · ${found ? 'Caught' : 'Missed'}</h3><ul>${tests.join('')}</ul>`;
        }).join('');
        status.textContent = missed.length
          ? 'Caught ' + (3 - missed.length) + ' of 3. Look for a case that changes the output for bug ' + missed[0] + '.'
          : rows.length === 2 ? 'Caught all three with two tests. No single input here can catch all three.'
            : 'Caught all three with ' + rows.length + ' tests. Can you do it with fewer?';
      };
    } catch (error) {
      console.error(error);
      root.innerHTML = '<p role="alert">Could not load this exercise. Reload the page to try again.</p>';
    }
  }

  async function workshop(group) {
    const number = group.lessons[0].unit;
    page.innerHTML = `<div class="eyebrow">Unit ${pad(number)} · ${escape(group.title)}</div>
      <div id="workshop"><p role="status">Loading debugging workshop…</p></div>`;
    const root = page.querySelector('#workshop');
    try {
      const w = await read('debug-' + number + '.json');
      if (!root.isConnected) return;
      document.title = w.title + ' | ' + course.title;
      root.innerHTML = `<h1>${escape(w.title)}</h1>
        <section class="reading">
          <h2>Bug report</h2>${paragraphs(w.report)}
          <p>This ${escape(course.language)} program takes no input. Predict what it will actually print, then run it and find the first point where the result goes wrong.</p>
          ${code(w.broken, 'Program to debug')}
          ${code(w.expected, 'What a correct program should print')}
        </section>
        <section class="sheet">
          <h2>Trace the bug</h2>
          <label for="prediction">What will the original program print?</label>
          <textarea id="prediction" spellcheck="false" rows="${Math.min(w.actual.split('\n').length + 1, 8)}"></textarea>
          <div class="actions">
            <button class="btn" type="button" data-predict>Check prediction</button>
            ${button('evidence', 'output and clues', 'link')}
          </div>
          <p role="status"></p>
          <div id="evidence" hidden>${code(w.actual, 'Actual output')}${paragraphs(w.investigate)}</div>
        </section>
        <section class="reading">
          <h2>Repair and retest</h2>
          <p>Make the smallest change you can. Run the failing example again and check that every line matches the intended result.</p>
          ${button('repair', 'repair')}
          <div id="repair" hidden>
            <h3>What went wrong</h3>${paragraphs(w.diagnosis)}
            ${code(w.fixed, 'Corrected program')}
            <h3>Try a regression test</h3>${paragraphs(w.regression)}
          </div>
        </section>
        <nav class="bar" aria-label="Workshop navigation">
          <a href="#home">Outline</a><a href="#review-${number}">Review this unit</a>
          <a href="#${group.lessons[0].number}">Unit ${number} lessons</a>
        </nav>`;
      const input = root.querySelector('#prediction');
      const status = root.querySelector('[role=status]');
      input.oninput = () => { status.textContent = ''; };
      root.querySelector('[data-predict]').onclick = () => {
        const prediction = input.value.replace(/\n$/, '');
        if (!prediction) {
          status.textContent = 'Enter a prediction or reveal the output to follow the trace.';
        } else if (prediction === w.actual) {
          status.textContent = 'Correct. Your prediction matches the original program. Now try to repair it.';
        } else if (prediction === w.expected) {
          status.textContent = 'That is the target after the repair. Trace the code as written first.';
        } else {
          const lines = prediction.split('\n');
          const actual = w.actual.split('\n');
          const mismatch = actual.findIndex((s, i) => s !== lines[i]);
          status.textContent = 'Check line ' + (mismatch < 0 ? actual.length + 1 : mismatch + 1) + ' of your prediction. Spaces and capitalization count.';
        }
      };
    } catch (error) {
      console.error(error);
      root.innerHTML = '<p role="alert">Could not load this workshop. Reload the page to try again.</p>';
    }
  }

  function outline() {
    const next = lessons.find((d) => !done(d.number));
    const count = lessons.filter((d) => done(d.number)).length;
    return `<header class="collection-hero editorial-hero">
      <div class="eyebrow">${units.length} units · ${lessons.length} exercises · ${escape(course.language)}${lessons[0].cpp ? ' and C++17' : ''}</div>
      <h1>${escape(course.title)}</h1>${paragraphs(course.intro)}
      <div class="actions">
        <a href="#${next?.number || 1}" class="btn">${count === 0 ? 'Start lesson 1' : next ? 'Continue with lesson ' + next.number : 'Review lesson 1'}</a>
        <a class="link" href="#lab">Open ${escape(course.lab)}</a>
      </div></header>
      <section class="course-intro">
        <h2>What you’ll build</h2>${paragraphs(course.project)}
        <h3>Before you start</h3>${paragraphs(course.prerequisites)}
        <p>Work in any language that reads standard input and prints text. Each lesson has a sample to trace, a program to write and new cases to check. You can try the checks on this page or run them all with one command on your computer.</p>
        ${companionNote()}
        <div class="actions"><a class="link" href="#guide">Setup and project guide</a>
          ${packLink()}
        </div>
        <p class="small">The offline workbook includes the lessons, project kit, starter files and checker. Open <code>START-HERE.html</code> after unzipping.</p>
      </section>
      ${CourseCheck.guide()}
      <div class="row break"><h2>Course outline</h2>
        <button type="button" class="link" data-search>Find a lesson</button>
      </div>
      <div class="tiles syllabus">${units.map((u, i) =>
        `<section class="sheet"><div class="eyebrow">Unit ${pad(i + 1)} · ${u.lessons.filter((d) => done(d.number)).length} / ${u.lessons.length} passed</div>
           <h3>${escape(u.title)}</h3>${paragraphs(u.goal)}
           <nav aria-label="Unit ${i + 1} lessons">${u.lessons.map((d) => lessonLink(d)).join('')}</nav>
           ${unitLinks(i + 1)}
         </section>`).join('')}</div>`;
  }

  function packLink() {
    return `<a href="${base}workbook.zip" download="${id}-workbook.zip" class="link">Download offline workbook (.zip)</a>`;
  }

  function companionNote() {
    return lessons[0].cpp ? `<p>Using C++? Each lesson includes an optional C++17 example, starter and solution. Choose the solution language beside <strong>Reveal solution</strong>. The project kit and debugging workshops use Python.</p>` : '';
  }

  function companion(cpp) {
    return `<details class="fold"${preferCPP ? ' open' : ''}>
      <summary>C++17 background · ${inline(cpp.title)}</summary>
      ${paragraphs(cpp.body)}
      ${code(cpp.code, 'C++17 example')}
      ${code(cpp.output, 'Example output')}
      ${paragraphs(cpp.caption)}
    </details>`;
  }

  function setup(n) {
    const { dir } = CourseCheck.workspace(id, n || 1);
    const ext = { assembly: 's', arcade: 'js', renderer: 'cpp' }[id] || 'py';
    return `<p>${packLink()} to get the lessons, starter files, project kit and checker together. Extract it into a folder called <code>${id}</code>. Open <code>START-HERE.html</code> for the offline lessons.</p>
      ${n ? `<p>Work in <code>${id}/${dir}/</code>. <a class="link" href="#guide" target="_blank" rel="noopener">Recommended folder setup ↗</a></p>` :
        `<h3>Recommended folder setup</h3>
        <p>The workbook already has a folder for each lesson. Keep the checker and project files together at the top level. If you downloaded only the kit, add the checker and create the lesson folders yourself.</p>
        <pre>${id}/
├── ${id}.py
├── practice.py
${id === 'assembly' ? '├── runner.py\n' : ''}└── lessons/
    ├── 01/
    │   ├── solution.${ext}
    │   ├── sample.txt
    │   └── expected.txt
    └── 02/
        └── solution.${ext}</pre>
        <p>Open a terminal in <code>${id}/</code> and run <code>cd lessons/01</code>. Complete the starter here. Compare your output with <code>expected.txt</code>. To start lesson 2, run <code>cd ../02</code>. Go back to the top level with <code>cd ../..</code> for project kit commands.</p>`}
      ${paragraphs(course.setup)}
      ${lessons[0].cpp ? `<h3>Using C++17</h3>
        <p>Save a C++ example as <code>example.cpp</code>. Compile and run it with the commands below. Examples supply their own data. For the exercise, use <code>solution.cpp</code> and pass the sample input to your compiled program. Recompile after edits.</p>
        ${code('c++ -std=c++17 example.cpp -o example\n./example', 'C++17 example')}
        ${companionNote()}` : ''}
      <div class="actions">
        <a href="${base}kit.zip" download="${id}-kit.zip" class="link">Project kit (.zip)</a>
        ${id === 'assembly' ? '<a class="link" href="' + base + 'runner.py" download>runner.py</a>' : ''}
        <a class="link" href="/courses/${id}.py" download>${id}.py checker</a>
      </div>`;
  }

  function practice(n) {
    const { dir, up } = CourseCheck.workspace(id, n);
    const run = 'python3 ' + up + 'practice.py ' + n;
    return `<details class="fold"><summary>Extra practice · generate new inputs</summary>
      <p>Use Python 3.9 or later in <code>${id}/${dir}/</code>. Leave <code>practice.py</code> and <code>extra_cases.py</code> together at the top level of the extracted <a class="link" href="${base}kit.zip" download="${id}-kit.zip">project kit</a> or workbook.</p>
      <p>A seed is a case number. Try predicting the output before checking it. Use the same seed with the same kit to replay a case. Some exercises have only a few possible inputs, so different seeds can repeat.</p>
      ${code(run + ' --seed 42', 'Print one input')}
      ${code(run + ' --seed 42 --answer', 'Print the expected output')}
      <p>To check a program automatically, replace everything after <code>--</code> with your run command. The first mismatch shows the seed, input and first difference. Fix it and replay that seed with <code>--count 1</code>.</p>
      ${code(run + ' --seed 42 --count 25 -- ' + course.command, 'Test seeds 42 through 66')}
      ${lessons[0].cpp ? code(run + ' --seed 42 --count 25 -- ./solution', 'For compiled C++17') : ''}
      <p>Practice runs stay on your computer. Use the regular checker to save your progress.</p>
    </details>`;
  }

  function guide() {
    return `<div class="eyebrow">${escape(course.title)}</div><h1>Guide &amp; kit</h1>
      <section class="sheet"><h2>Set up your workspace</h2>${setup()}
        <h3>Inside the kit</h3>${paragraphs(course.kit)}
      </section>
      <section class="reading"><h2>Check a program</h2>
        <p>Run these commands from <code>${id}/lessons/01/</code>. The path <code>../../</code> goes up two folders to the checker. Use Python 3 to run it, even if you write your answers in another language.</p>
        ${code((id === 'renderer' ? 'c++ -std=c++17 solution.cpp -o solution\n' : '') + course.command + ' < sample.txt\n' + CourseCheck.workspace(id, 1).command + course.command, 'Lesson 1 · sample and checks')}
        <p>Replace <code>1</code> with the lesson number and everything that follows with your own run command. The checker starts a fresh process for each case. Each input ends with a newline. Output is compared exactly, allowing Windows line endings and an optional final newline.</p>
        <p>After all cases pass, paste the completion code in that lesson under <strong>Run all tests</strong>. You can also paste each case’s output in the lesson. Both methods save progress only in this browser. Complete every exercise to unlock a new case for your final program.</p>
      </section>
      ${practice(1)}
      ${course.guide.map(section).join('')}
      ${course.references?.length ? `<section class="reading"><h2>Further reading</h2><ul>${course.references.map((r) =>
        '<li><a class="link" href="' + escape(r.url) + '">' + escape(r.title) + '</a></li>').join('')}</ul></section>` : ''}
      <div class="bar"><a href="#home">Outline</a><a href="#1" class="btn">Start lesson 1</a></div>`;
  }

  function feedback(q, choice) {
    if (choice === undefined) return '';
    const result = choice === q.answer ? 'Correct.' : 'Try again.';
    return '<strong>' + result + '</strong> ' + inline(q.choices[choice][1]);
  }

  function question(d, review = false) {
    const q = d.warmup;
    const choice = responses.get(d.number);
    return `<section class="panel warmup" data-question="${d.number}">
      <div class="row">
        <h2>${review ? 'Lesson ' + pad(d.number) : 'Quick check'}</h2>
        ${review ? '<a class="link" href="#' + d.number + '">Read lesson</a>' : '<small>Optional</small>'}
      </div>
      ${q.code ? '<pre tabindex="0">' + escape(q.code) + '</pre>' : ''}
      <p id="prompt-${d.number}">${inline(q.prompt)}</p>
      <div class="quiz-options" role="group" aria-labelledby="prompt-${d.number}">
        ${q.choices.map(([label], index) =>
          `<button type="button" data-choice="${index}" aria-pressed="${choice === index}">
            <span aria-hidden="true">${'ABC'[index]}</span><span>${inline(label)}</span>
          </button>`).join('')}
      </div>
      <p class="why-choice" role="status">${feedback(q, choice)}</p>
    </section>`;
  }

  function choose(btn) {
    const panel = btn.closest('[data-question]');
    const number = Number(panel.dataset.question);
    const q = lessons[number - 1].warmup;
    const choice = Number(btn.dataset.choice);
    responses.set(number, choice);
    for (const answer of panel.querySelectorAll('[data-choice]')) {
      answer.setAttribute('aria-pressed', String(btn === answer));
    }
    panel.querySelector('[role=status]').innerHTML = feedback(q, choice);
    const tally = page.querySelector('#review-count');
    if (tally) tally.textContent = reviewCount(units[lessons[number - 1].unit - 1]);
  }

  function reviewCount(group) {
    const solved = group.lessons.filter((d) => responses.get(d.number) === d.warmup.answer);
    return solved.length + ' of ' + group.lessons.length + ' correct';
  }

  function reviewUnit(group) {
    const number = group.lessons[0].unit;
    return `<div class="eyebrow">Unit ${pad(number)} · Review</div><h1>${escape(group.title)}</h1>
      <p>Revisit the quick checks from each lesson. Choose an answer to see the reasoning.
      You can try again or open the lesson for a worked example. These practice answers last until you reload and don’t count toward code checks.</p>
      ${group.lessons.map((d) => question(d, true)).join('')}
      <div class="row"><strong id="review-count" role="status">${reviewCount(group)}</strong>
        <button type="button" class="link" data-restart-review="${number}">Try this unit again</button>
      </div>
      <section class="reading"><h2>Unit project</h2>${paragraphs(group.review)}
        <div class="actions"><a class="link" href="#tests-${number}">Design tests</a>
          <a class="link" href="#debug-${number}">Debug a program</a></div>
      </section>
      <div class="bar"><a href="#home">Outline</a>
        <a class="btn" href="#${group.lessons[0].number}">Open lesson ${group.lessons[0].number}</a>
      </div>`;
  }

  function button(target, label, style = 'solution-button', hide = 'Hide ' + label) {
    return `<button type="button" class="${style}" data-reveal aria-controls="${target}"
      aria-expanded="false" data-hide="${hide}">Reveal ${label}</button>`;
  }

  function help(d) {
    return `<section class="lesson-help">
      <div class="actions">${button('hint', 'hint', 'btn')}
        ${d.cpp ? `<label class="solution-language">Solution language
          <select data-language><option value="py">Python 3</option><option value="cpp"${preferCPP ? ' selected' : ''}>C++17</option></select></label>` : ''}
        ${button('solution', 'solution')}</div>
      <section class="panel" id="hint" hidden>
        <h3>Hint</h3>${paragraphs(d.hint)}
        <button type="button" class="link" data-reveal aria-controls="review"
          aria-expanded="false" data-hide="Hide explanation">Why the solution works</button>
        <div id="review" hidden>${paragraphs(d.why)}</div>
      </section>
      <section class="sheet" id="solution" aria-live="polite" hidden></section>
    </section>`;
  }

  async function answers(panel, number) {
    const cpp = page.querySelector('[data-language]')?.value === 'cpp';
    const example = (answer) => `<h3>${inline(answer.title)}</h3>${paragraphs(answer.note)}
      ${code(answer.code, cpp ? 'C++17' : course.language)}`;
    panel.textContent = 'Loading solution…';
    try {
      const file = 'solution-' + number + '.json';
      const [first, second] = cpp ? [await read('cpp-' + file)] : await read(file);
      if (!panel.isConnected) return;
      panel.innerHTML = example(first) + (second ?
        button('alternate', 'alternate solution') + '<div id="alternate" hidden>' + example(second) + '</div>' : '');
      panel.dataset.ready = 'true';
    } catch {
      panel.textContent = 'Could not load the solution. Close and reopen it to retry.';
    }
  }

  function toggle(btn) {
    const panel = document.getElementById(btn.getAttribute('aria-controls'));
    const open = panel.hidden;
    if (!open) {
      const child = panel.querySelector('button[data-reveal][aria-expanded="true"]');
      if (child) toggle(child);
    }
    panel.hidden = !open;
    btn.dataset.show ??= btn.textContent;
    btn.textContent = open ? btn.dataset.hide : btn.dataset.show;
    btn.setAttribute('aria-expanded', String(open));
    if (open && panel.id === 'solution' && !panel.dataset.ready) answers(panel, Number(location.hash.slice(1)));
  }

  function lesson(d) {
    const n = d.number;
    const u = units[d.unit - 1];
    const end = n === lessons.length;
    return `<div class="eyebrow">Lesson ${n} of ${lessons.length} · Unit ${pad(d.unit)} · ${escape(u.title)}</div>
      <h1>${escape(d.title)}</h1>${paragraphs(d.goal)}
      ${coursePager(lessons, n, 'Lesson')}
      <details class="fold"${n === 1 ? ' open' : ''}><summary>Setup and downloads</summary>${setup(n)}</details>
      ${d.sections.map(section).join('')}
      ${CourseCheck.figure(n)}
      ${d.trace ? `<p class="actions"><a class="link" href="#trace-${d.trace}">Step through an example from this lesson</a></p>` : ''}
      ${d.cpp ? companion(d.cpp) : ''}
      ${d.warmup ? question(d) : ''}
      <section class="sheet">
        <div class="eyebrow">Exercise ${pad(n)}</div><h2>Your task</h2>${paragraphs(d.task)}
        <h3>Input</h3>${paragraphs(d.input)}<p>You can rely on the input guarantees above. Only check for errors the exercise asks you to detect.</p>
        <h3>Output</h3>${paragraphs(d.output)}
        <div class="samples">${code(d.sample.input, 'Sample input')}${code(d.sample.output, 'Sample output')}</div>
        <h3>Walk through the sample</h3>${paragraphs(d.sample.explanation)}
      </section>
      ${d.starter ? '<details class="fold"><summary>Starter code · ' + escape(course.language) + '</summary>' + code(d.starter, 'Starter') + '</details>' : ''}
      ${d.cpp ? '<details class="fold"><summary>Starter code · C++17</summary>' + code(d.cpp.starter, 'C++17 starter') + '</details>' : ''}
      ${id === 'assembly' ? '<details class="fold" id="editor"><summary>Write and run assembly in the debugger</summary><div class="course-lab"></div></details>' : ''}
      <div id="checker"></div>${practice(n)}${help(d)}
      <section class="reading"><h2>Build on it</h2>${paragraphs(d.build)}
      ${n === u.lessons.at(-1).number ? '<h3>Unit project</h3>' + paragraphs(u.review) + unitLinks(d.unit) : ''}
      <div class="actions">
        <a href="#lab" class="link">Open ${escape(course.lab)}</a><a href="#guide" class="link">Project guide</a>
      </div></section>
      <nav class="bar" aria-label="Lesson navigation">
        <a href="#${n === 1 ? 'home' : n - 1}">${n === 1 ? 'Outline' : 'Previous'}</a>
        <a class="btn" href="#${end ? 'home' : n + 1}">${end ? 'Back to outline' : pad(n + 1) + ' · ' + escape(lessons[n].title)}</a>
      </nav>`;
  }

  function find() {
    const q = search.value.trim().toLowerCase();
    const n = Number(location.hash.slice(1));
    list.innerHTML = units.map((u) => {
      const matches = u.lessons.filter((d) =>
        [pad(d.number), d.title, u.title, d.goal, ...d.sections.map((s) => s.title)]
          .join(' ').toLowerCase().includes(q));
      return matches.length ? '<h3>' + escape(u.title) + '</h3>' +
        matches.map((d) => lessonLink(d, n)).join('') : '';
    }).join('') || '<p>No matching lessons</p>';
  }

  function openMenu() {
    search.value = '';
    find();
    menu.showModal();
    search.focus();
  }

  async function copy(btn) {
    const pre = btn.parentElement.nextElementSibling;
    try {
      await navigator.clipboard.writeText(pre.textContent);
      btn.textContent = 'Copied';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(pre);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      btn.textContent = 'Selected';
    }
    setTimeout(() => btn.textContent = 'Copy', 1600);
  }

  async function lab(root, d, checker) {
    root.textContent = 'Loading…';
    try {
      const module = await import(base + 'lab.js');
      const check = await checker;
      if (!root.isConnected) return;
      root.replaceChildren();
      cleanup = module.mount(root, d, check, course);
    } catch (error) {
      console.error(error);
      root.textContent = 'Could not open the lab. Reload the page to try again.';
    }
  }

  function render(event) {
    const key = location.hash.slice(1);
    const d = lessons.find((item) => String(item.number) === key);
    const review = units.find((u, i) => key === 'review-' + (i + 1));
    const debug = units.find((u, i) => key === 'debug-' + (i + 1));
    const tests = units.find((u, i) => key === 'tests-' + (i + 1));
    const trace = units.find((u, i) => key === 'trace-' + (i + 1));
    const tab = d || review || debug || tests || trace ? key : ['guide', 'lab'].includes(key) ? key : 'home';
    if (typeof cleanup === 'function') cleanup();
    cleanup = null;
    menu.close();
    document.querySelectorAll('.course-nav nav a').forEach((a) => {
      a.classList.toggle('current', a.hash === '#' + tab);
    });
    if (d) {
      page.innerHTML = lesson(d);
      const check = CourseCheck.mount(id, d.number, find, d.cpp && preferCPP ? './solution' : course.command);
      const language = page.querySelector('[data-language]');
      if (language) language.onchange = () => {
        preferCPP = language.value === 'cpp';
        const button = page.querySelector('[aria-controls="solution"]');
        const solution = page.querySelector('#solution');
        if (!solution.hidden) toggle(button);
        // A previous request can still be in flight. Give it a detached target.
        solution.replaceWith(Object.assign(document.createElement('section'), {
          id: 'solution', className: 'sheet', hidden: true, ariaLive: 'polite',
        }));
      };
      const editor = page.querySelector('#editor');
      if (editor) {
        editor.ontoggle = () => {
          if (!editor.open) return;
          editor.ontoggle = null;
          lab(editor.querySelector('.course-lab'), d, check);
        };
      }
    } else if (trace) {
      traceExample(trace);
    } else if (tests) {
      designTests(tests);
    } else if (debug) {
      workshop(debug);
    } else if (review) {
      page.innerHTML = reviewUnit(review);
    } else if (tab === 'lab') {
      page.innerHTML = `<div class="eyebrow">${escape(course.title)}</div>
        <h1>${escape(course.lab)}</h1><div class="course-lab"></div>
        <nav class="bar"><a href="#home">Course outline</a><a href="#guide">Guide &amp; kit</a></nav>`;
      lab(page.querySelector('.course-lab'));
    } else {
      page.innerHTML = tab === 'guide' ? guide() : outline();
    }
    const title = (tests || debug || review || trace || d)?.title || (tab === 'lab' ? course.lab : tab === 'guide' ? 'Guide' : 'Outline');
    document.title = title + ' | ' + course.title;
    if (event) page.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }

  async function start() {
    course = await read('course.json');
    lessons = course.lessons.map((d, i) => ({ ...d, number: i + 1 }));
    units = course.units.map((u, i) => ({ ...u, lessons: lessons.filter((d) => d.unit === i + 1) }));
    CourseProgress.setCapstone(course.final);
    document.getElementById('lab-link').textContent = course.lab;
    document.getElementById('menu').onclick = openMenu;
    document.getElementById('close').onclick = () => menu.close();
    search.oninput = find;
    list.onclick = (event) => {
      if (event.target.closest('a')) menu.close();
    };
    page.onclick = (event) => {
      const btn = event.target.closest('button');
      if (!btn || btn.closest('.course-lab')) return;
      if (btn.hasAttribute('data-choice')) choose(btn);
      if (btn.hasAttribute('data-restart-review')) {
        const group = units[Number(btn.dataset.restartReview) - 1];
        group.lessons.forEach((item) => responses.delete(item.number));
        render(event);
      }
      if (btn.hasAttribute('data-search')) openMenu();
      if (btn.hasAttribute('data-reveal')) toggle(btn);
      if (btn.hasAttribute('data-copy')) copy(btn);
    };
    window.addEventListener('hashchange', render);
    render();
  }
  start().catch((error) => {
    console.error(error);
    page.innerHTML = '<p role="alert">Unable to load this workbook. Reload the page to try again.</p>';
  });
})();
