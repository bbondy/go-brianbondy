// Keep the original workbook keys so existing browser progress carries over.
const CourseProgress = (() => {
  const progress = document.getElementById('course-progress');
  const course = progress.parentElement.dataset.course;
  const problemNumbers = Array.from({ length: 40 }, (_, i) => i + 1);
  const labChecks = [1, 2, 9, 10, 13, 15, 16, 21, 23, 31, 34, 36];
  const quizKey = 'token-lab-v1';
  const checkKey = (id, number) => 'course-check-v1-' + id + '-' + number;
  const finalKey = (id) => 'course-final-v1-' + id;
  const completedKey = (id) => 'course-completed-v1-' + id;

  function read(key) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  function readList(key) {
    try {
      const list = JSON.parse(read(key));
      if (Array.isArray(list)) return list;
    } catch {}
    return [];
  }

  function save(key, value) {
    try {
      localStorage.setItem(key, value);
      return true;
    } catch {
      return false;
    }
  }

  function quizzes() {
    return new Set(readList(quizKey).filter((n) => problemNumbers.includes(n)));
  }

  function done(id, number) {
    return read(checkKey(id, number)) === 'passed';
  }

  function saveCheck(id, number) {
    if (!save(checkKey(id, number), 'passed')) return false;
    draw();
    return true;
  }

  function saveQuiz(number) {
    const passed = quizzes();
    passed.add(number);
    if (!save(quizKey, JSON.stringify([...passed]))) return false;
    draw();
    return true;
  }

  function finalInput(id) {
    const input = readList(finalKey(id));
    const lab = id === 'lab';
    if (input.length === (lab ? 4 : 32) && input.every(Number.isInteger)) return input;
    const random = (limit) => Math.floor(Math.random() * limit);
    const values = lab
      ? [300 + random(2000), 16 * (2 + random(9)), 16 * (6 + random(26)), 2 + random(9)]
      : Array.from({ length: 32 }, (_, i) => (i === 0 ? 0 : i % 7 === 0 ? -1 : 1 + random(1000000)));
    return save(finalKey(id), JSON.stringify(values)) ? values : null;
  }

  function finalResult(id, input) {
    if (id === 'lab') {
      // Token Lab 36 uses tied input and output weights.
      const [vocab, width, hidden, layers] = input;
      return vocab * width + layers * (4 * width * width + 3 * width * hidden + 2 * width) + width;
    }
    // CCC 40 permits one or two steps. Broken planks cannot be landed on.
    let previous = Infinity,
      current = 0;
    for (const cost of input.slice(1)) {
      const next = cost < 0 ? Infinity : Math.min(previous, current) + cost;
      previous = current;
      current = next;
    }
    return Number.isFinite(current) ? current : -1;
  }

  function showFinal(input) {
    if (!input) {
      progress.append(window.siteT('Browser storage is unavailable.'));
      return;
    }
    const lab = course === 'lab';
    const section = document.createElement('section');
    section.lang = 'en';
    section.className = 'course-final';
    section.innerHTML = `
      <h2>Final check</h2>
      <p>Run your solution to <a href="#${lab ? '36' : '40'}">${lab ? 'challenge 36 (parameter count)' : 'problem 40 (Broken boardwalk)'}</a> with this new input. Paste the number it prints to check your answer and save your completion date in this browser.</p>
      <pre></pre>
      <form class="row">
        <input required aria-label="Final answer" inputmode="numeric" placeholder="Your output">
        <button class="btn">Check and finish</button>
      </form>
      <div role="alert"></div>`;
    section.querySelector('pre').textContent = lab
      ? JSON.stringify(input)
      : input.length + '\n' + input.join(' ');
    section.querySelector('form').onsubmit = (event) => {
      event.preventDefault();
      const alert = section.querySelector('[role=alert]');
      if (section.querySelector('input').value.trim() !== String(finalResult(course, input))) {
        alert.textContent = 'Check your answer and try again.';
        return;
      }
      const key = completedKey(course);
      if (!read(key) && !save(key, new Date().toISOString())) {
        alert.textContent =
          'Correct. Browser storage is unavailable, so your completion could not be saved.';
        return;
      }
      draw();
    };
    progress.append(section);
  }

  let capstone;

  function showCapstone(number) {
    if (!capstone) return;
    const section = document.createElement('section');
    section.lang = 'en';
    section.className = 'course-final';
    section.innerHTML = `
      <h2>Final check</h2>
      <p>Run your <a href="#${number}">lesson ${number} program</a> once more with this new input.
        Paste its output to save the course completion date in this browser.</p>
      <pre></pre>
      <form>
        <label for="final-output">Final output</label>
        <textarea id="final-output" required rows="3" spellcheck="false"></textarea>
        <button class="btn">Check and finish</button>
      </form>
      <div role="alert"></div>`;
    const test = capstone;
    section.querySelector('pre').textContent = test.input;
    section.querySelector('form').onsubmit = async (event) => {
      event.preventDefault();
      const alert = section.querySelector('[role=alert]');
      const output = section.querySelector('textarea');
      const value = output.value;
      try {
        const correct = await CourseCheck.correct(test, value);
        if (value !== output.value || !section.isConnected) return;
        if (!correct) {
          alert.textContent = 'Output differs. Check the final exercise and try again.';
        } else if (!save(completedKey(course), new Date().toISOString())) {
          alert.textContent = 'Correct. Browser storage is unavailable.';
        } else {
          draw();
        }
      } catch {
        alert.textContent = 'Use HTTPS or localhost for output checks.';
      }
    };
    progress.append(section);
  }

  function draw() {
    progress.replaceChildren();
    const rows = course ? [progress.parentElement] : document.querySelectorAll('[data-progress]');
    for (const row of rows) {
      const id = course || row.dataset.progress;
      const total = Number(row.dataset.lessons);
      const lab = id === 'lab';
      const checks = lab ? labChecks : Array.from({ length: total }, (_, i) => i + 1);
      const remaining = checks.filter((n) => !done(id, n));
      const count = checks.length - remaining.length;
      const quizCount = lab ? quizzes().size : 0;
      const line = course ? progress : row;
      line.replaceChildren();
      const completed = read(completedKey(id));
      if (completed) {
        const date = new Date(completed).toLocaleDateString(window.siteLocale, { dateStyle: 'medium' });
        line.append(window.siteFormat('✓ Completed %s', date));
      } else if (!remaining.length && (!lab || quizCount === 40)) {
        if (!course) line.append(window.siteT('Final check ready'));
        else if (lab || id === 'ccc') showFinal(finalInput(id));
        else showCapstone(total);
      } else {
        line.append(
          lab
            ? window.siteFormat('%d/40 quizzes · %d/12 code checks', quizCount, count)
            : id === 'ccc'
              ? window.siteFormat('%d/40 problems solved', count)
              : window.siteFormat('%d/%d exercises passed', count, total),
        );
        if (course) {
          line.append(' · Finish all checks to unlock the final exercise.');
          if (lab && remaining.length) {
            const link = document.createElement('a');
            link.href = '#' + remaining[0];
            link.textContent = 'Next code check · ' + remaining[0];
            line.append(' ', link);
          }
        }
      }
    }
  }
  draw();
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) draw();
  });
  return {
    done,
    quizzes,
    saveCheck,
    saveQuiz,
    setCapstone(test) {
      capstone = test;
      draw();
    },
    finalReady: () => !!progress.querySelector('.course-final'),
  };
})();
