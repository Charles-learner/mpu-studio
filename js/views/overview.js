import { SYLLABUS_MODULES, HCMUT_LABS } from '../data/syllabus.js';

export function renderOverview(container, ctx) {
  const { state, saveState, navigate, openSimPreset, updateSidebarMastery } = ctx;
  const totalTopics = SYLLABUS_MODULES.reduce((acc, m) => acc + m.topics.length, 0);
  const completedCount = Object.values(state.completedTopics).filter(Boolean).length;
  const masteredCards = Object.values(state.cardStatus).filter(s => s === 'mastered').length;
  const bestQuiz = state.bestQuizScore ?? null;

  container.innerHTML = `
    <div class="stack">
      <div class="hero-banner">
        <div>
          <span class="badge badge-blue">HCMUT · EE2005 / EE2039 / EE3413</span>
          <h2 style="margin-top:8px;">Microprocessor Study Workbench <span class="vi-term">(Vi Xử Lý — ATmega324P)</span></h2>
          <p>Master AVR ATmega324P architecture, trace Assembly instructions cycle-by-cycle, compute Timer/UART/ADC registers with instant code generation, and drill HCMUT Midterm &amp; Final exam problems.</p>
        </div>
        <div class="hero-actions">
          <button class="btn btn-primary" data-goto="simulator">Open AVR Simulator</button>
          <button class="btn" data-goto="peripherals">Timer / UART / ADC Lab</button>
          <button class="btn" data-goto="quiz">Practice Exam</button>
        </div>
      </div>

      <!-- KPI Row -->
      <div class="grid-4">
        <div class="stat-tile">
          <div class="stat-label">Syllabus Checklist</div>
          <div class="stat-value">${completedCount} / ${totalTopics}</div>
          <div class="stat-hint">${Math.round((completedCount / totalTopics) * 100)}% of HCMUT topics reviewed</div>
        </div>
        <div class="stat-tile">
          <div class="stat-label">Flashcards Mastered</div>
          <div class="stat-value">${masteredCards}</div>
          <div class="stat-hint">Active recall deck across 6 topics</div>
        </div>
        <div class="stat-tile">
          <div class="stat-label">Best Practice Exam</div>
          <div class="stat-value">${bestQuiz !== null ? `${bestQuiz}%` : '—'}</div>
          <div class="stat-hint">${bestQuiz !== null ? 'Keep pushing toward 90%+' : 'Take a timed quiz to benchmark'}</div>
        </div>
        <div class="stat-tile">
          <div class="stat-label">HCMUT Grading Split</div>
          <div class="stat-value" style="font-size:17px; padding-top:4px;">30% · 20% · 50%</div>
          <div class="stat-hint">Labs 30% · Midterm 20% · Final 50%</div>
        </div>
      </div>

      <!-- Syllabus Modules -->
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">HCMUT Course Syllabus Roadmap <span class="vi-term">(Đề cương môn học)</span></h3>
            <p class="card-sub">Check off topics as you master them — progress saves automatically in your browser.</p>
          </div>
          <button class="btn btn-ghost btn-sm" id="reset-progress-btn" type="button">Reset Checklist</button>
        </div>
        <div class="grid-2">
          ${SYLLABUS_MODULES.map(mod => {
            const doneInMod = mod.topics.filter(t => state.completedTopics[t.id]).length;
            return `
              <div class="module-card">
                <div class="module-head">
                  <div>
                    <span class="badge badge-${mod.color}">${mod.code} · ${mod.examTag}</span>
                    <h4 style="margin:6px 0 2px; font-size:14.5px;">${mod.title} <span class="vi-term">(${mod.vi})</span></h4>
                  </div>
                  <span class="badge badge-${doneInMod === mod.topics.length ? 'green' : 'blue'}">${doneInMod}/${mod.topics.length}</span>
                </div>
                <ul class="topic-list">
                  ${mod.topics.map(t => {
                    const checked = !!state.completedTopics[t.id];
                    return `
                      <li>
                        <label class="topic-item ${checked ? 'done' : ''}">
                          <input type="checkbox" data-topic-id="${t.id}" ${checked ? 'checked' : ''} />
                          <span class="topic-text">${t.text}</span>
                        </label>
                      </li>
                    `;
                  }).join('')}
                </ul>
              </div>
            `;
          }).join('')}
        </div>
      </div>

      <!-- HCMUT Practical Labs -->
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">HCMUT 4-Lab Practical Track <span class="vi-term">(Thí nghiệm Vi Xử Lý)</span></h3>
            <p class="card-sub">Launch pre-loaded ATmega324P lab experiments or peripheral configurators directly.</p>
          </div>
        </div>
        <div class="grid-4">
          ${HCMUT_LABS.map(lab => `
            <div class="module-card" style="justify-content:space-between;">
              <div>
                <span class="badge badge-amber">${lab.num}</span>
                <h4 style="margin:8px 0 4px; font-size:14px;">${lab.title} <span class="vi-term">(${lab.vi})</span></h4>
                <p style="margin:0; font-size:12px; color:var(--text-muted);">${lab.skills}</p>
              </div>
              <button class="btn btn-sm" style="margin-top:8px; width:100%;" data-lab-preset="${lab.simPreset || ''}" data-lab-view="${lab.viewTarget || ''}">
                ${lab.simPreset ? 'Load in Simulator →' : 'Open Configurator →'}
              </button>
            </div>
          `).join('')}
        </div>
      </div>
    </div>
  `;

  // Wire navigation buttons
  container.querySelectorAll('[data-goto]').forEach(btn => {
    btn.addEventListener('click', () => navigate(btn.dataset.goto));
  });

  // Wire Lab quick launch
  container.querySelectorAll('[data-lab-preset]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.dataset.labPreset) {
        openSimPreset(btn.dataset.labPreset);
      } else if (btn.dataset.labView) {
        navigate(btn.dataset.labView);
      }
    });
  });

  // Wire syllabus checkboxes
  container.querySelectorAll('input[data-topic-id]').forEach(cb => {
    cb.addEventListener('change', () => {
      state.completedTopics[cb.dataset.topicId] = cb.checked;
      saveState();
      updateSidebarMastery();
      renderOverview(container, ctx);
    });
  });

  // Reset checklist
  container.querySelector('#reset-progress-btn')?.addEventListener('click', () => {
    state.completedTopics = {};
    saveState();
    updateSidebarMastery();
    renderOverview(container, ctx);
    ctx.showToast('Syllabus checklist reset.');
  });
}
