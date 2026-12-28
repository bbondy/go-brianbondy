const $ = (s) => document.querySelector(s),
  page = $('#page'),
  lessons = C.lessons,
  pad = (n) => String(n).padStart(2, '0'),
  esc = (s) => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;'),
  fmt = (s) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>');
function nav(n) {
  const q = $('#search').value.toLowerCase().trim();
  $('#list').innerHTML =
    C.units
      .map((u) => {
        const a = lessons.filter(
          (d) =>
            d.unit == u.id &&
            [pad(d.number), d.title, d.label, u.title, u.focus].join(' ').toLowerCase().includes(q),
        );
        if (!a.length) return '';
        return (
          '<details ' +
          (q || u.id == (n ? Math.ceil(n / 5) : 1) ? 'open' : '') +
          '><summary><span>' +
          pad(u.id) +
          '</span>' +
          u.title +
          '</summary>' +
          a
            .map(
              (d) =>
                '<a href="#' +
                d.number +
                '" class="' +
                (n == d.number ? 'active' : '') +
                '"><span class="num">' +
                (CourseCheck.done('ccc', d.number) ? '✓' : pad(d.number)) +
                '</span>' +
                d.title +
                '</a>',
            )
            .join('') +
          '</details>'
        );
      })
      .join('') || '<small>No matching lessons</small>';
}
function home() {
  const solved = lessons.filter((d) => CourseCheck.done('ccc', d.number)).length;
  const next = lessons.find((d) => !CourseCheck.done('ccc', d.number));
  const action = !solved
    ? 'Start problem 1'
    : next
      ? 'Continue with problem ' + next.number
      : 'Review problem 1';
  return `<section class="collection-hero editorial-hero">
    <div class="eyebrow">Canadian Computing Competition (CCC)</div>
    <h1>Competitive programming</h1>
    <p>Learn to solve programming problems one small program at a time. Work through 35 problems that get progressively harder, then try a five-question mock contest.</p>
    <p>You can use any language you already know how to run. The optional examples use C++17.</p>
    <div class="actions">
      <a href="#${next?.number || 1}" class="btn">${action}</a>
      <small>${solved} of 40 solved</small>
    </div>
  </section>
  <section class="course-intro">
    <h2>How it works</h2>
    <ol>
      <li><strong>Read the problem.</strong> In problem 1, you’re given four runners’ times and a school record. Your program must work out whether the fastest three runners together can beat the record.</li>
      <li><strong>Write a program in your editor.</strong> It should read the numbers from standard input and print the answer. Run it with the sample input and compare the result with the sample output.</li>
      <li><strong>Check your solution.</strong> Paste the output for a new test case into the lesson, or <a class="link" href="/courses/ccc.py" download>download the checker</a> once to run all tests locally. Each problem includes the command to use. Your source code stays on your computer.</li>
    </ol>
  </section>
  <div class="row break"><h2>Problem sets</h2><a class="link" href="#guide">Study guide</a></div>
  <div class="tiles">${C.units.map((u, i) => `<a class="tile" href="#${i === 7 ? 'exam' : i * 5 + 1}"><div class="eyebrow">Problems ${pad(i * 5 + 1)}–${pad(i * 5 + 5)}</div><h3>${u.title}</h3><p>${u.goal}</p><small>${i === 7 ? 'Open contest' : 'Open set'}</small></a>`).join('')}</div>`;
}
function table(head, rows) {
  return (
    '<div class="table"><table><thead><tr>' +
    head.map((x) => '<th>' + x + '</th>').join('') +
    '</tr></thead><tbody>' +
    rows.map((r) => '<tr>' + r.map((v) => '<td>' + v + '</td>').join('') + '</tr>').join('') +
    '</tbody></table></div>'
  );
}
function guide() {
  return (
    '<div class="eyebrow">Field guide</div><h1>How to practise</h1>' +
    C.guide
      .map(
        ([h, p], i) =>
          '<section class="sheet"><h2>' +
          h +
          '</h2><p>' +
          p +
          '</p>' +
          (i === 4
            ? table(['Time', 'Example', 'Scale at N = 100000'], C.complexity) +
              '<small>These are growth estimates. Actual running time depends on the work in each step.</small>'
            : '') +
          '</section>',
      )
      .join('') +
    '<a class="btn" href="#1">Start problem 1</a>'
  );
}
function sample(name, text, label = 'Sample') {
  return (
    '<div class="sample"><div class="row">' +
    label +
    ' ' +
    name +
    (text ? '<button class="copy" data-copy>Copy</button>' : '') +
    '</div><pre>' +
    (text ? esc(text) : '<em>No input</em>') +
    '</pre></div>'
  );
}
function task(d) {
  return `<section class="sheet"><h2>Problem Description</h2><p>${fmt(d.description)}</p><h3>Input Specification</h3><p>${fmt(d.input)}</p>
  <p><strong>Input is guaranteed to be valid.</strong> You don’t need to check the format or reject out-of-range values.${d.inputNote ? ' ' + fmt(d.inputNote) : ''}</p>${
    d.marks.length
      ? table(
          ['Marks', 'Additional constraints'],
          d.marks.map((g) => [g.points, g.constraints]),
        )
      : ''
  }<h3>Output Specification</h3><p>${fmt(d.output)}</p><div class="samples">${sample('Input', d.sample.input)}${sample('Output', d.sample.output)}</div><h3>Explanation of Sample Output</h3><p>${fmt(d.sample.explanation)}</p></section>`;
}
function exam() {
  return (
    '<div class="exam"><div class="eyebrow">Original practice set &nbsp; / &nbsp; 75 marks</div><h1>Race day</h1><p>Five independent programs. Each scoring group earns its points when every test in that group passes. Start with any problem. No hints or starter code in this round.</p><div class="bar"><button class="btn" onclick="print()">Print problem set</button><a href="#guide">How to practise</a></div>' +
    lessons
      .slice(35)
      .map(
        (d) =>
          '<article><div class="eyebrow">' +
          d.label +
          '</div><h2>' +
          d.title +
          '</h2>' +
          task(d) +
          '<a class="btn" href="#' +
          d.number +
          '">Check ' +
          d.label +
          '</a></article>',
      )
      .join('') +
    '</div>'
  );
}
function fold(label, body) {
  return '<details class="fold"><summary>' + label + '</summary>' + body + '</details>';
}
function cppExample(d) {
  if (!d.example) return '';
  return fold(
    'C++ background knowledge · ' + fmt(d.topic),
    `<p>${fmt(d.tutorial)}</p>
      <h3>Try it in C++17</h3>
      ${d.number === 1 ? '<p>Save this program as <code>example.cpp</code>. Compile with <code>c++ -std=c++17 example.cpp -o example</code>, run <code>./example</code> and enter the example input below.</p>' : ''}
      <div class="row"><small>Standalone example</small><button class="copy" data-copy>Copy program</button></div>
      <pre>${esc(d.example)}</pre>
      <div class="samples">${sample('input', d.exampleInput, 'Example')}${sample('output', d.exampleOutput, 'Example')}</div>
      <h3>How it works</h3><p>${fmt(d.trace)}</p>`,
  );
}
function lessonHelp(d) {
  if (!d.starter) return '';
  return `
    ${fold('Starter code · C++17', '<div class="row"><small>Complete this program in your editor.</small><button class="copy" data-copy>Copy code</button></div><pre>' + esc(d.starter) + '</pre>')}
    <button class="btn" type="button" id="show-hint" data-hide="Hide hint" aria-expanded="false" aria-controls="hint">Reveal hint</button>
    <section class="panel" id="hint" hidden>
      <h3>Hint</h3>
      <p>${fmt(d.hint)}</p>
      <button class="link" type="button" id="show-review" data-hide="Hide explanation" aria-expanded="false" aria-controls="review">Why the solution works</button>
      <p id="review" hidden>${fmt(d.review)}</p>
    </section>
    ${fold('After you solve it', '<p>' + fmt(d.reflection) + '</p>')}`;
}
function lesson(n) {
  const d = lessons[n - 1],
    u = C.units[d.unit - 1];
  return `<div class="row"><div class="eyebrow">Set ${pad(u.id)} &nbsp; / &nbsp; ${u.title} &nbsp; / &nbsp; Problem ${pad(n)}</div>${d.label ? '<span class="pill">' + d.label + '</span>' : ''}</div><h1>${d.title}</h1><div class="setnav" aria-label="Problems in this set">${lessons
    .slice((u.id - 1) * 5, u.id * 5)
    .map(
      (o) =>
        '<a href="#' +
        o.number +
        '" class="' +
        (n === o.number ? 'here' : '') +
        '" aria-label="' +
        pad(o.number) +
        ' ' +
        o.title +
        '">' +
        pad(o.number) +
        '</a>',
    )
    .join('')}</div>
${d.tutorial ? '' : '<a href="#exam"><u>View all five contest problems</u></a>'}
${task(d)}
${cppExample(d)}
<div id="checker"></div>
${lessonHelp(d)}
${n % 5 === 0 && n < 36 ? '<h3>Set review</h3><p>' + u.exit + '</p>' : ''}
<div class="bar"><a href="#${n === 1 ? 'home' : n - 1}">${n === 1 ? 'Outline' : 'Previous'}</a><a class="btn" href="#${n === 40 ? 'home' : n === 35 ? 'exam' : n + 1}">${n === 40 ? 'Back to outline' : n === 35 ? 'Practice contest' : pad(n + 1) + ' · ' + lessons[n].title}</a></div>`;
}
function closeMenu() {
  $('#index').close();
}
function toggleHelp(button) {
  const content = document.getElementById(button.getAttribute('aria-controls'));
  const opening = content.hidden;
  content.hidden = !opening;
  button.setAttribute('aria-expanded', String(opening));
  if (opening) button.dataset.show = button.textContent;
  button.textContent = opening ? button.dataset.hide : button.dataset.show;
}
function render() {
  let id = location.hash.slice(1) || 'home';
  let n = Number(id);
  if (!Number.isInteger(n) || n < 1 || n > 40) n = 0;
  closeMenu();
  $('#search').value = '';
  nav(n);
  page.innerHTML = n ? lesson(n) : id === 'guide' ? guide() : id === 'exam' ? exam() : home();
  if (n) CourseCheck.mount('ccc', n, () => nav(n));
  document.title = (n ? lessons[n - 1].title : 'Practice') + ' | C++ to the CCC';
  document
    .querySelectorAll('header nav a')
    .forEach((a) => a.classList.toggle('current', a.hash === '#' + id));
  window.scrollTo(0, 0);
}
$('#search').oninput = () => nav(Number(location.hash.slice(1)));
$('#menu').onclick = () => $('#index').showModal();
$('#close').onclick = closeMenu;
document.addEventListener('click', async (e) => {
  if (e.target.closest('a')) closeMenu();
  if (e.target.id === 'show-hint') {
    if (!$('#review').hidden) toggleHelp($('#show-review'));
    toggleHelp(e.target);
  }
  if (e.target.id === 'show-review') toggleHelp(e.target);
  const b = e.target.closest('[data-copy]');
  if (!b) return;
  const pre = b.parentNode.nextElementSibling,
    s = pre.textContent,
    prev = b.textContent;
  try {
    await navigator.clipboard.writeText(s);
    b.textContent = 'Copied';
  } catch {
    let range = document.createRange();
    range.selectNodeContents(pre);
    let sel = getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
    b.textContent = document.execCommand('copy') ? 'Copied' : 'Selected';
  }
  setTimeout(() => (b.textContent = prev), 1800);
});
window.onhashchange = render;
render();
