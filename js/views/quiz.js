import { FLASHCARDS, EXAM_QUESTIONS } from '../data/studyBank.js';

export function renderQuizView(container, ctx) {
  const { state, saveState, updateSidebarMastery, showToast } = ctx;

  let activeTab = 'flashcards'; // flashcards | exam

  // Flashcard state
  let fcCat = 'All';
  let fcIdx = 0;
  let fcFlipped = false;

  // Exam state
  let examTopic = 'All';
  let examMode = 'practice'; // practice | timed
  let examStarted = false;
  let examQuestions = [];
  let examIdx = 0;
  let examAnswers = {};
  let examFinished = false;
  let examSecondsLeft = 15 * 60;
  let examTimer = null;

  function stopExamTimer() {
    if (examTimer) { clearInterval(examTimer); examTimer = null; }
  }

  function render() {
    container.innerHTML = `
      <div class="subtabs" role="tablist">
        <button class="subtab ${activeTab === 'flashcards' ? 'active' : ''}" data-qtab="flashcards" role="tab">Active Recall Flashcards (${FLASHCARDS.length})</button>
        <button class="subtab ${activeTab === 'exam' ? 'active' : ''}" data-qtab="exam" role="tab">HCMUT Midterm &amp; Final Exam Drill (${EXAM_QUESTIONS.length})</button>
      </div>
      <div id="quiz-body"></div>
    `;

    container.querySelectorAll('[data-qtab]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.qtab;
        if (activeTab !== 'exam') stopExamTimer();
        render();
      });
    });

    const body = container.querySelector('#quiz-body');
    if (activeTab === 'flashcards') renderFlashcards(body);
    else renderExam(body);
  }

  function renderFlashcards(body) {
    const cats = ['All', ...new Set(FLASHCARDS.map(c => c.cat))];
    const deck = fcCat === 'All' ? FLASHCARDS : FLASHCARDS.filter(c => c.cat === fcCat);
    if (fcIdx >= deck.length) fcIdx = 0;
    const card = deck[fcIdx];
    const status = state.cardStatus[card.id] || 'new';
    const masteredCount = Object.values(state.cardStatus).filter(s => s === 'mastered').length;

    body.innerHTML = `
      <div class="stack">
        <div class="card" style="padding:12px 16px;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
            <div class="filter-bar" style="margin:0;">
              ${cats.map(c => `<button class="filter-chip ${fcCat === c ? 'active' : ''}" data-fc-cat="${c}" type="button">${c}</button>`).join('')}
            </div>
            <span class="badge badge-green">${masteredCount} / ${FLASHCARDS.length} Mastered</span>
          </div>
        </div>

        <div class="flashcard-stage">
          <div class="flashcard ${fcFlipped ? 'flipped' : ''}" id="fc-card" tabindex="0" role="button" aria-label="Flip flashcard">
            <div class="flashcard-face">
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <span class="badge badge-blue">${card.cat} · Card ${fcIdx + 1}/${deck.length}</span>
                <span class="badge ${status === 'mastered' ? 'badge-green' : status === 'review' ? 'badge-amber' : 'badge-purple'}">${status.toUpperCase()}</span>
              </div>
              <div class="flashcard-q">${card.q}</div>
              <div style="font-size:12px; color:var(--text-dim); text-align:center;">Click card (or press Space) to reveal answer</div>
            </div>
            <div class="flashcard-face flashcard-back">
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <span class="badge badge-green">Answer &amp; Key Takeaway</span>
                <span class="badge badge-blue">${card.cat}</span>
              </div>
              <div class="flashcard-a">${card.a}</div>
              <div style="font-size:12px; color:var(--text-dim); text-align:center;">Rate your recall below to track mastery</div>
            </div>
          </div>

          <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; margin-top:16px; flex-wrap:wrap;">
            <div style="display:flex; gap:8px;">
              <button class="btn" id="fc-prev" type="button">← Prev</button>
              <button class="btn" id="fc-flip" type="button">Flip Card</button>
              <button class="btn" id="fc-next" type="button">Next →</button>
            </div>
            <div style="display:flex; gap:8px;">
              <button class="btn btn-danger btn-sm" id="fc-again" type="button">Needs Review</button>
              <button class="btn btn-success btn-sm" id="fc-master" type="button">✓ Mark Mastered</button>
            </div>
          </div>
        </div>
      </div>
    `;

    body.querySelectorAll('[data-fc-cat]').forEach(btn => {
      btn.addEventListener('click', () => {
        fcCat = btn.dataset.fcCat;
        fcIdx = 0;
        fcFlipped = false;
        renderFlashcards(body);
      });
    });

    const toggleFlip = () => {
      fcFlipped = !fcFlipped;
      body.querySelector('#fc-card')?.classList.toggle('flipped', fcFlipped);
    };
    body.querySelector('#fc-card').addEventListener('click', toggleFlip);
    body.querySelector('#fc-card').addEventListener('keydown', e => {
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); toggleFlip(); }
    });
    body.querySelector('#fc-flip').addEventListener('click', toggleFlip);

    body.querySelector('#fc-prev').addEventListener('click', () => {
      fcIdx = (fcIdx - 1 + deck.length) % deck.length;
      fcFlipped = false;
      renderFlashcards(body);
    });
    body.querySelector('#fc-next').addEventListener('click', () => {
      fcIdx = (fcIdx + 1) % deck.length;
      fcFlipped = false;
      renderFlashcards(body);
    });

    body.querySelector('#fc-again').addEventListener('click', () => {
      state.cardStatus[card.id] = 'review';
      saveState();
      updateSidebarMastery();
      fcIdx = (fcIdx + 1) % deck.length;
      fcFlipped = false;
      renderFlashcards(body);
    });

    body.querySelector('#fc-master').addEventListener('click', () => {
      state.cardStatus[card.id] = 'mastered';
      saveState();
      updateSidebarMastery();
      showToast('Card marked Mastered!');
      fcIdx = (fcIdx + 1) % deck.length;
      fcFlipped = false;
      renderFlashcards(body);
    });
  }

  function renderExam(body) {
    if (!examStarted) {
      const topics = ['All', 'Midterm Only', 'Final Only', ...new Set(EXAM_QUESTIONS.map(q => q.topic))];
      body.innerHTML = `
        <div class="card" style="max-width:760px; margin:0 auto;">
          <span class="badge badge-amber">HCMUT EE2005 / EE3413 Question Bank</span>
          <h3 style="margin:10px 0 6px; font-size:18px;">Practice Exam &amp; Timed Simulation</h3>
          <p style="margin:0 0 16px; color:var(--text-muted);">Test your ATmega324P register tracing, delay-loop math, Timer CTC/PWM formulas, UART UBRR calculations, and ADC configurations with worked HCMUT-style solutions.</p>

          <div class="grid-2" style="gap:14px; margin-bottom:16px;">
            <div class="field">
              <label for="ex-topic">Question Filter</label>
              <select id="ex-topic">
                ${topics.map(t => `<option value="${t}" ${examTopic === t ? 'selected' : ''}>${t}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label for="ex-mode">Exam Mode</label>
              <select id="ex-mode">
                <option value="practice" ${examMode === 'practice' ? 'selected' : ''}>Practice Mode (Instant Worked Solution)</option>
                <option value="timed" ${examMode === 'timed' ? 'selected' : ''}>Timed Exam Mode (15 min · Score at End)</option>
              </select>
            </div>
          </div>

          <button class="btn btn-primary" id="ex-start" type="button">Start Exam Session →</button>
        </div>
      `;

      body.querySelector('#ex-topic').addEventListener('change', e => { examTopic = e.target.value; });
      body.querySelector('#ex-mode').addEventListener('change', e => { examMode = e.target.value; });
      body.querySelector('#ex-start').addEventListener('click', () => {
        if (examTopic === 'All') examQuestions = [...EXAM_QUESTIONS];
        else if (examTopic === 'Midterm Only') examQuestions = EXAM_QUESTIONS.filter(q => q.tag === 'Midterm');
        else if (examTopic === 'Final Only') examQuestions = EXAM_QUESTIONS.filter(q => q.tag === 'Final');
        else examQuestions = EXAM_QUESTIONS.filter(q => q.topic === examTopic);

        examIdx = 0;
        examAnswers = {};
        examFinished = false;
        examStarted = true;
        examSecondsLeft = Math.max(5, examQuestions.length) * 60;
        stopExamTimer();
        if (examMode === 'timed') {
          examTimer = setInterval(() => {
            examSecondsLeft -= 1;
            const el = body.querySelector('#ex-clock');
            if (el) {
              const m = Math.floor(examSecondsLeft / 60);
              const s = String(examSecondsLeft % 60).padStart(2, '0');
              el.textContent = `${m}:${s}`;
            }
            if (examSecondsLeft <= 0) {
              stopExamTimer();
              examFinished = true;
              renderExam(body);
            }
          }, 1000);
        }
        renderExam(body);
      });
      return;
    }

    if (examFinished) {
      stopExamTimer();
      let correct = 0;
      const byTopic = {};
      examQuestions.forEach(q => {
        if (!byTopic[q.topic]) byTopic[q.topic] = { total: 0, right: 0 };
        byTopic[q.topic].total += 1;
        if (examAnswers[q.id] === q.answer) {
          correct += 1;
          byTopic[q.topic].right += 1;
        }
      });
      const pct = Math.round((correct / examQuestions.length) * 100);
      if (state.bestQuizScore === null || pct > state.bestQuizScore) {
        state.bestQuizScore = pct;
        saveState();
      }

      body.innerHTML = `
        <div class="stack" style="max-width:860px; margin:0 auto;">
          <div class="card" style="text-align:center; padding:24px;">
            <span class="badge ${pct >= 80 ? 'badge-green' : pct >= 60 ? 'badge-amber' : 'badge-red'}">Exam Complete</span>
            <div style="font-size:42px; font-weight:800; font-family:var(--font-mono); margin:8px 0; color:var(--accent);">${pct}%</div>
            <p style="margin:0 0 16px; color:var(--text-muted);">You answered <strong>${correct} of ${examQuestions.length}</strong> HCMUT Microprocessor questions correctly.</p>
            <div style="display:flex; justify-content:center; gap:10px; flex-wrap:wrap; margin-bottom:16px;">
              ${Object.entries(byTopic).map(([t, s]) =>
                `<span class="badge ${s.right === s.total ? 'badge-green' : 'badge-amber'}">${t}: ${s.right}/${s.total}</span>`
              ).join('')}
            </div>
            <button class="btn btn-primary" id="ex-restart" type="button">New Exam Session</button>
          </div>

          <div class="card">
            <h3 class="card-title" style="margin-bottom:12px;">Detailed Solution Review</h3>
            <div class="stack" style="gap:12px;">
              ${examQuestions.map((q, idx) => {
                const picked = examAnswers[q.id];
                const ok = picked === q.answer;
                return `
                  <div style="padding:12px; border-radius:8px; background:var(--bg-input); border:1px solid ${ok ? 'var(--green)' : 'var(--red)'};">
                    <div style="display:flex; justify-content:space-between; margin-bottom:6px;">
                      <span class="badge badge-blue">Q${idx + 1} · ${q.topic}</span>
                      <span class="badge ${ok ? 'badge-green' : 'badge-red'}">${ok ? 'Correct' : 'Incorrect'}</span>
                    </div>
                    <div style="white-space:pre-wrap; font-weight:600; margin-bottom:6px;">${q.q}</div>
                    <div style="font-size:12.5px; color:var(--green);">Correct: ${q.options[q.answer]}</div>
                    ${!ok && picked !== undefined ? `<div style="font-size:12.5px; color:var(--red);">Your answer: ${q.options[picked]}</div>` : ''}
                    <div class="explanation-box">${q.exp}</div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        </div>
      `;

      body.querySelector('#ex-restart').addEventListener('click', () => {
        examStarted = false;
        examFinished = false;
        renderExam(body);
      });
      return;
    }

    // Active question view
    const q = examQuestions[examIdx];
    const picked = examAnswers[q.id];
    const showFeedback = examMode === 'practice' && picked !== undefined;
    const mins = Math.floor(examSecondsLeft / 60);
    const secs = String(examSecondsLeft % 60).padStart(2, '0');

    body.innerHTML = `
      <div class="card" style="max-width:820px; margin:0 auto;">
        <div class="card-header">
          <div style="display:flex; gap:8px; align-items:center;">
            <span class="badge badge-blue">Question ${examIdx + 1} / ${examQuestions.length}</span>
            <span class="badge badge-purple">${q.topic} · ${q.tag}</span>
          </div>
          <div style="display:flex; gap:8px; align-items:center;">
            ${examMode === 'timed' ? `<span class="badge badge-amber">⏱ <span id="ex-clock">${mins}:${secs}</span></span>` : ''}
            <button class="btn btn-ghost btn-sm" id="ex-quit" type="button">Exit</button>
          </div>
        </div>

        <div style="font-size:15px; font-weight:700; white-space:pre-wrap; line-height:1.55; margin-bottom:14px; font-family:${q.q.includes('\n') ? 'var(--font-mono)' : 'inherit'};">${q.q}</div>

        <div class="stack" style="gap:8px;">
          ${q.options.map((opt, oi) => {
            let cls = '';
            if (showFeedback) {
              if (oi === q.answer) cls = 'correct';
              else if (oi === picked) cls = 'wrong';
            } else if (oi === picked) {
              cls = 'selected';
            }
            return `
              <button class="quiz-option ${cls}" data-opt="${oi}" type="button">
                <strong class="mono">${String.fromCharCode(65 + oi)}.</strong>
                <span>${opt}</span>
              </button>
            `;
          }).join('')}
        </div>

        ${showFeedback ? `
          <div class="explanation-box">
            <strong>${picked === q.answer ? '✓ Correct!' : '✗ Not quite.'}</strong> ${q.exp}
          </div>
        ` : ''}

        <div style="display:flex; justify-content:space-between; margin-top:18px;">
          <button class="btn" id="ex-prev" type="button" ${examIdx === 0 ? 'disabled' : ''}>← Previous</button>
          ${examIdx < examQuestions.length - 1
            ? `<button class="btn btn-primary" id="ex-next" type="button">Next Question →</button>`
            : `<button class="btn btn-success" id="ex-finish" type="button">Finish &amp; Grade Exam ✓</button>`}
        </div>
      </div>
    `;

    body.querySelectorAll('[data-opt]').forEach(btn => {
      btn.addEventListener('click', () => {
        examAnswers[q.id] = Number(btn.dataset.opt);
        renderExam(body);
      });
    });

    body.querySelector('#ex-prev')?.addEventListener('click', () => { examIdx -= 1; renderExam(body); });
    body.querySelector('#ex-next')?.addEventListener('click', () => { examIdx += 1; renderExam(body); });
    body.querySelector('#ex-finish')?.addEventListener('click', () => { examFinished = true; renderExam(body); });
    body.querySelector('#ex-quit')?.addEventListener('click', () => {
      stopExamTimer();
      examStarted = false;
      renderExam(body);
    });
  }

  render();
}
