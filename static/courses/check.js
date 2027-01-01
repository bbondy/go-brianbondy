// The page and the downloadable runner use the same fixtures. Source and practice output stay local.
const CourseCheck = (() => {
  const done = CourseProgress.done;

  // Clone the same illustrations into the lesson and the browsable course guide.
  const pictures = () => document.getElementById('lesson-figures')?.content;
  function figure(n) {
    return pictures()?.querySelector('[data-lesson="' + n + '"]')?.outerHTML || '';
  }

  function guide() {
    const items = Array.from(pictures()?.children || []);
    if (!items.length) return '';
    const links = items.map((item) => {
      const n = item.dataset.lesson;
      return `<details><summary>${n} · ${item.querySelector('h3').innerHTML}</summary>
        ${item.outerHTML}<a href="#${n}" class="link">Open lesson ${n} →</a></details>`;
    });
    return `<details class="fold illustrated-guide"><summary>Illustrated guide · ${items.length} diagrams</summary>
      <p>Choose a diagram and try the question underneath it.</p>${links.join('')}</details>`;
  }

  function workspace(course, number) {
    const project = course !== 'ccc' && course !== 'lab';
    const root = course === 'lab' ? 'token-lab' : course;
    const dir = project ? 'lessons/' + String(number).padStart(2, '0') : String(number);
    const up = project ? '../../' : '../';
    const guide = project ? '#guide' : course === 'ccc' ? '#setup' : '#kit';
    const command = 'python3 ' + up + course + '.py ' + number + ' ';
    return { root, dir, up, guide, command };
  }

  async function load(course) {
    const tests = await fetch('/static/courses/' + course + '/checks.gz');
    if (!tests.ok) throw new Error('Checker unavailable');
    return new Response(tests.body.pipeThrough(new DecompressionStream('gzip'))).json();
  }

  function matches(actual, expected) {
    if (typeof expected === 'number') {
      return (
        typeof actual === 'number' &&
        (Number.isInteger(expected)
          ? actual === expected
          : Math.abs(actual - expected) <= 1e-6 + 1e-5 * Math.abs(expected))
      );
    }
    return (
      actual !== null &&
      typeof actual === 'object' &&
      Array.isArray(actual) === Array.isArray(expected) &&
      Object.keys(actual).length === Object.keys(expected).length &&
      Object.keys(expected).every((k) => matches(actual[k], expected[k]))
    );
  }

  async function correct(test, output) {
    if (!test.hash) return matches(JSON.parse(output), test.expected);
    const text = output.replaceAll('\r\n', '\n').replace(/\n$/, '');
    const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return (
      Array.from(new Uint8Array(bytes), (x) => x.toString(16).padStart(2, '0')).join('') === test.hash
    );
  }

  let assets;
  async function mount(course, number, refresh = () => {}, runCommand = '') {
    const root = document.getElementById('checker');
    root.innerHTML = '<p role="status">Loading code checks…</p>';
    assets ??= load(course);
    let suite;
    try {
      suite = await assets;
    } catch {
      assets = null;
      root.innerHTML =
        '<p role="alert">Could not load the checker. Reload in a current browser to try again.</p>';
      return;
    }
    if (!root.isConnected) return;
    const problem = suite[number];
    const lab = course === 'lab';
    const cases = problem.cases;
    const query = (selector) => root.querySelector(selector);
    const file = course + '.py';
    const folder = workspace(course, number);
    root.innerHTML = `
      <div class="row"><h2>Check your code</h2><strong class="completion"></strong></div>
      <p>Use any language. Run your program with the input below and paste what it prints. Your code and output stay on this device.</p>
      ${lab ? '<p><code class="signature"></code> <span class="instructions"></span></p><p>Read a JSON array of arguments in the order above. Print the result as JSON. For example, a pair of values would look like <code>[2, 3]</code>. Use nested arrays for tensors. Small rounding differences are fine.</p>' : ''}
      <div class="row"><h3>Try one case</h3><select aria-label="Test case"></select></div>
      <div class="row"><strong>Input</strong><button class="copy-input">Copy input</button></div>
      <pre class="case-input"></pre>
      <label for="actual">Your output</label>
      <textarea id="actual" spellcheck="false" rows="2" placeholder="Paste program output"></textarea>
      <div class="row"><button class="btn test">Check output</button><span class="count"></span></div>
      <p class="feedback" role="status"></p>
      <details>
        <summary>Run all ${cases.length} tests on your computer</summary>
        <p>Keep one copy of <a class="download" download="${file}">${file}</a> in <code>${folder.root}/</code>. Save your program in <code>${folder.root}/${folder.dir}/</code> and open a terminal there. <a class="link" href="${folder.guide}" target="_blank" rel="noopener">Recommended folder setup ↗</a></p>
        <p>The checker uses Python 3. Choose one example below. Your program should read one case from standard input and print only the answer.</p>
        <div class="commands"></div>
        <p>Replace everything after <code>${number}</code> with your usual run command. On Windows, use <code>py</code> and <code>.\\solution.exe</code>. Each case has a 10-second limit.</p>
        <label for="receipt">Completion code from a passing run</label>
        <div class="row"><input id="receipt" autocomplete="off" spellcheck="false"><button class="btn save">Save progress</button></div>
        <p class="saved" role="status"></p>
      </details>`;
    query('.download').href = '/courses/' + file;
    if (lab) {
      query('.signature').textContent = problem.signature;
      query('.instructions').textContent = problem.description;
    }
    const examples = [
      ['C++17', './solution', 'c++ -std=c++17 solution.cpp -o solution\n'],
      ['Python 3', 'python3 solution.py', ''],
      ['JavaScript', 'node solution.js', ''],
    ];
    if (course === 'assembly') examples.unshift(['Assembly with runner.py', runCommand, '']);
    const primary = examples.findIndex(([, run]) => run === runCommand);
    if (primary > 0) examples.unshift(...examples.splice(primary, 1));
    function exampleCommand(name, text) {
      const label = document.createElement('small');
      label.textContent = name;
      const example = document.createElement('pre');
      example.textContent = text;
      query('.commands').append(label, example);
    }
    for (const [name, run, compile] of examples) {
      exampleCommand(name, compile + folder.command + run);
    }
    const kitCommand = {
      arcade: 'node run.js ' + number,
      ml: 'python3 run.py ' + number,
      os: 'python3 run.py ' + number,
      language: 'python3 run.py ' + number,
      database: 'python3 run.py ' + number,
      emulator: number === 30 && 'python3 replay.py',
      compiler: number === 30 && 'python3 chalk.py run',
      algorithms: number === 40 && 'python3 planner.py',
    }[course];
    if (kitCommand) {
      exampleCommand('Project kit only · run from ' + course + '/', 'python3 ' + file + ' ' + number + ' ' + kitCommand);
    }
    const completion = query('.completion');
    if (done(course, number)) completion.textContent = '✓ Code checks passed';
    const select = query('select');
    const output = query('#actual');
    const feedback = query('.feedback');
    const passed = new Set();
    cases.forEach((test, i) =>
      select.add(
        new Option('Case ' + (i + 1) + (problem.points?.length ? ' · Group ' + test.group : ''), i),
      ),
    );

    function show() {
      const input = cases[select.selectedIndex].input;
      query('.case-input').textContent =
        input.length > 1500 ? input.slice(0, 1500) + '\n… Copy input for the full case.' : input;
      output.value = feedback.textContent = '';
      query('.copy-input').textContent = 'Copy input';
    }
    function finish() {
      completion.textContent = '✓ Code checks passed';
      if (!CourseProgress.saveCheck(course, number)) {
        return 'All cases passed. Browser storage is unavailable.';
      }
      refresh();
      return CourseProgress.finalReady()
        ? 'Saved. Your final check is ready at the top of this page.'
        : 'All cases passed. Progress saved in this browser.';
    }
    select.onchange = show;
    show();
    query('.copy-input').onclick = async (event) => {
      const input = cases[select.selectedIndex].input;
      try {
        await navigator.clipboard.writeText(input + '\n');
        event.target.textContent = 'Copied';
      } catch {
        query('.case-input').textContent = input;
        feedback.textContent = 'Select the input above and copy it manually.';
      }
    };
    output.oninput = () => {
      feedback.textContent = '';
    };
    query('.test').onclick = async () => {
      const i = select.selectedIndex,
        value = output.value;
      let ok;
      try {
        ok = await correct(cases[i], value);
      } catch {
        feedback.textContent = lab
          ? 'Enter a valid JSON value.'
          : 'Use HTTPS or localhost for output checks.';
        return;
      }
      if (i !== select.selectedIndex || value !== output.value) return;
      if (!ok) {
        feedback.textContent = lab
          ? 'Check the result, including its shape and values.'
          : 'Output differs. Check the calculation, capitalization, spaces and line breaks.';
        return;
      }
      if (!passed.has(i)) select.options[i].textContent += ' ✓';
      passed.add(i);
      query('.count').textContent = passed.size + ' / ' + cases.length + ' passed';
      feedback.textContent =
        passed.size === cases.length
          ? finish()
          : 'Correct. Choose another case or run the full checker below.';
    };
    query('.save').onclick = () => {
      query('.saved').textContent =
        query('#receipt').value.trim().toLowerCase() === problem.code
          ? finish()
          : 'Use the code printed after passing every case for this lesson. If your checker is older, download the latest copy and run it again.';
    };

    // Embedded teaching machines can provide a bounded, local runCase.
    // Only the instructor-supplied simulator is run, never native learner code.
    return async function checkProgram(runCase) {
      for (const [index, test] of cases.entries()) {
        let result;
        try {
          result = runCase(test.input);
        } catch (error) {
          return 'Case ' + (index + 1) + ' stopped. ' + error.message;
        }
        if (!(await correct(test, result))) {
          return 'Case ' + (index + 1) + ' failed. Select it in Check your code to inspect the input.';
        }
        if (!root.isConnected) return '';
      }
      cases.forEach((_, i) => {
        if (!passed.has(i)) select.options[i].textContent += ' ✓';
        passed.add(i);
      });
      query('.count').textContent = cases.length + ' / ' + cases.length + ' passed';
      return finish();
    };
  }
  return { done, mount, correct, workspace, figure, guide };
})();
