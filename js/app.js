import { SYLLABUS_MODULES } from './data/syllabus.js';
import { FLASHCARDS } from './data/studyBank.js';
import { renderOverview } from './views/overview.js';
import { renderArchitecture } from './views/architecture.js';
import { createSimulatorController } from './views/simulator.js';
import { renderPeripherals } from './views/peripherals.js';
import { renderCheatSheet } from './views/cheatsheet.js';
import { renderQuizView } from './views/quiz.js';

const STORAGE_KEY = 'hcmut_up_studio_v1';

const VIEW_META = {
  overview: {
    title: 'Syllabus & Study Hub',
    sub: 'HCMUT Faculty of Electrical & Electronics Engineering — Vi Xử Lý (AVR ATmega324P)'
  },
  architecture: {
    title: 'ATmega324P Pinout & Architecture',
    sub: 'Interactive 40-pin DIP explorer, DDRx/PORTx/PINx sandbox, SREG flags & Harvard memory map'
  },
  simulator: {
    title: 'Live AVR Assembly Simulator',
    sub: 'Cycle-accurate ATmega324P debugger with virtual PORTB LEDs, PINA buttons & PORTC 7-Segment display'
  },
  peripherals: {
    title: 'Timer · USART · ADC Calculators',
    sub: 'Step-by-step exam math, oscilloscope waveform previews & ready-to-paste Assembly / Embedded C code'
  },
  cheatsheet: {
    title: 'AVR ISA & HCMUT Cheat Sheet',
    sub: 'Searchable instruction set, exam formulas, ATmega324P interrupt vector table & 7-segment codes'
  },
  quiz: {
    title: 'Flashcards & Practice Exams',
    sub: 'Active recall deck and timed HCMUT Midterm / Final exam drill with worked solutions'
  }
};

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        theme: parsed.theme || 'dark',
        showVi: parsed.showVi !== false,
        completedTopics: parsed.completedTopics || {},
        cardStatus: parsed.cardStatus || {},
        bestQuizScore: parsed.bestQuizScore ?? null
      };
    }
  } catch { /* ignore storage errors */ }
  return {
    theme: 'dark',
    showVi: true,
    completedTopics: {},
    cardStatus: {},
    bestQuizScore: null
  };
}

const state = loadState();
function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* ignore */ }
}

// Toast helper
let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.hidden = false;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 2400);
}

// Sidebar Mastery meter
function updateSidebarMastery() {
  const totalTopics = SYLLABUS_MODULES.reduce((a, m) => a + m.topics.length, 0);
  const doneTopics = Object.values(state.completedTopics).filter(Boolean).length;
  const masteredCards = Object.values(state.cardStatus).filter(s => s === 'mastered').length;
  const totalUnits = totalTopics + FLASHCARDS.length;
  const pct = Math.round(((doneTopics + masteredCards) / totalUnits) * 100);

  document.getElementById('sidebar-mastery-pct').textContent = `${pct}%`;
  document.getElementById('sidebar-mastery-bar').style.width = `${pct}%`;
  document.getElementById('sidebar-mastery-bar-wrap').setAttribute('aria-valuenow', String(pct));
  document.getElementById('sidebar-mastery-meta').textContent = `${doneTopics}/${totalTopics} topics · ${masteredCards}/${FLASHCARDS.length} cards`;
}

// Theme & VI terms toggles
function applyPreferences() {
  document.documentElement.setAttribute('data-theme', state.theme);
  const isDark = state.theme === 'dark';
  document.getElementById('theme-icon').textContent = isDark ? '☀' : '☾';
  document.getElementById('theme-label').textContent = isDark ? 'Light Lab' : 'Dark Lab';

  document.body.classList.toggle('hide-vi', !state.showVi);
  document.getElementById('vi-state').textContent = state.showVi ? 'ON' : 'OFF';
  document.getElementById('vi-toggle').setAttribute('aria-pressed', String(state.showVi));
}

// Lazy-init view controllers
const initialized = new Set();
let simController = null;

const ctx = {
  state,
  saveState,
  showToast,
  updateSidebarMastery,
  navigate,
  openSimPreset(presetKey) {
    navigate('simulator');
    if (simController) simController.loadPreset(presetKey);
  }
};

function navigate(viewId) {
  const sidebar = document.getElementById('sidebar');
  sidebar.classList.remove('open');
  document.getElementById('mobile-menu-btn').setAttribute('aria-expanded', 'false');

  document.querySelectorAll('.nav-item').forEach(btn => {
    const active = btn.dataset.view === viewId;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', String(active));
  });

  document.querySelectorAll('.view').forEach(sec => {
    const active = sec.id === `view-${viewId}`;
    sec.classList.toggle('active', active);
    sec.hidden = !active;
  });

  const meta = VIEW_META[viewId] || VIEW_META.overview;
  document.getElementById('topbar-title').textContent = meta.title;
  document.getElementById('topbar-sub').textContent = meta.sub;

  const target = document.getElementById(`view-${viewId}`);
  if (viewId === 'overview') {
    renderOverview(target, ctx);
  } else if (!initialized.has(viewId)) {
    initialized.add(viewId);
    if (viewId === 'architecture') renderArchitecture(target);
    else if (viewId === 'simulator') {
      simController = createSimulatorController(target, ctx);
      simController.render();
    } else if (viewId === 'peripherals') renderPeripherals(target, ctx);
    else if (viewId === 'cheatsheet') renderCheatSheet(target);
    else if (viewId === 'quiz') renderQuizView(target, ctx);
  }
}

// Wire global chrome controls
document.querySelectorAll('.nav-item').forEach(btn => {
  btn.addEventListener('click', () => navigate(btn.dataset.view));
});

document.getElementById('theme-toggle').addEventListener('click', () => {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  saveState();
  applyPreferences();
});

document.getElementById('vi-toggle').addEventListener('click', () => {
  state.showVi = !state.showVi;
  saveState();
  applyPreferences();
});

document.getElementById('mobile-menu-btn').addEventListener('click', () => {
  const sb = document.getElementById('sidebar');
  const open = sb.classList.toggle('open');
  document.getElementById('mobile-menu-btn').setAttribute('aria-expanded', String(open));
});

// Boot
applyPreferences();
updateSidebarMastery();
navigate('overview');
