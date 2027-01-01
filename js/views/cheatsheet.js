import { AVR_ISA, ATMEGA324P_VECTORS } from '../data/studyBank.js';
import { SEVEN_SEG_TABLE } from '../data/syllabus.js';

export function renderCheatSheet(container) {
  let activeTab = 'isa';
  let search = '';
  let cat = 'All';

  function render() {
    container.innerHTML = `
      <div class="subtabs" role="tablist">
        <button class="subtab ${activeTab === 'isa' ? 'active' : ''}" data-ctab="isa" role="tab">AVR Instruction Set (${AVR_ISA.length})</button>
        <button class="subtab ${activeTab === 'formulas' ? 'active' : ''}" data-ctab="formulas" role="tab">HCMUT Exam Formula Sheet</button>
        <button class="subtab ${activeTab === 'vectors' ? 'active' : ''}" data-ctab="vectors" role="tab">ATmega324P Interrupt Vectors</button>
        <button class="subtab ${activeTab === 'sevenseg' ? 'active' : ''}" data-ctab="sevenseg" role="tab">7-Segment Lookup Table</button>
      </div>
      <div id="cheat-body"></div>
    `;

    container.querySelectorAll('[data-ctab]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.ctab;
        render();
      });
    });

    const body = container.querySelector('#cheat-body');
    if (activeTab === 'isa') renderIsa(body);
    else if (activeTab === 'formulas') renderFormulas(body);
    else if (activeTab === 'vectors') renderVectors(body);
    else renderSevenSeg(body);
  }

  function renderIsa(body) {
    const q = search.trim().toLowerCase();
    const filtered = AVR_ISA.filter(row => {
      const catOk = cat === 'All' || row.cat === cat;
      const qOk = !q || row.mnem.toLowerCase().includes(q) || row.desc.toLowerCase().includes(q) || row.ops.toLowerCase().includes(q);
      return catOk && qOk;
    });

    body.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
            <input id="isa-search" class="input" type="search" placeholder="Search mnemonic or description (e.g. LDI, STS, stack, carry)..." value="${search.replace(/"/g, '&quot;')}" style="min-width:290px;" />
            <div class="filter-bar" style="margin:0;">
              ${['All', 'Transfer', 'Arithmetic', 'Logic/Bit', 'Branch'].map(c =>
                `<button class="filter-chip ${cat === c ? 'active' : ''}" data-isa-cat="${c}" type="button">${c}</button>`
              ).join('')}
            </div>
          </div>
          <span class="badge badge-blue">${filtered.length} shown</span>
        </div>

        <div class="data-table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Mnemonic</th>
                <th>Operands</th>
                <th>Category</th>
                <th>Cycles</th>
                <th>Flags Affected</th>
                <th>Operation &amp; Exam Notes</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.map(r => `
                <tr>
                  <td class="mono" style="font-weight:800; color:var(--accent);">${r.mnem}</td>
                  <td class="mono">${r.ops}</td>
                  <td><span class="badge badge-purple">${r.cat}</span></td>
                  <td class="mono">${r.cyc}</td>
                  <td class="mono" style="color:var(--amber);">${r.flags}</td>
                  <td>${r.desc}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    const input = body.querySelector('#isa-search');
    input.addEventListener('input', e => {
      search = e.target.value;
      renderIsa(body);
      const next = body.querySelector('#isa-search');
      next.focus();
      next.setSelectionRange(search.length, search.length);
    });

    body.querySelectorAll('[data-isa-cat]').forEach(btn => {
      btn.addEventListener('click', () => {
        cat = btn.dataset.isaCat;
        renderIsa(body);
      });
    });
  }

  function renderFormulas(body) {
    body.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <h3 class="card-title" style="margin-bottom:10px;">1. Software Delay Loop Cycle Formula</h3>
          <pre class="code-block">T_cycle = 1 / F_CPU   (e.g. 8 MHz -> 0.125 µs)

Single Loop (N iterations):
  LDI  R16, N       ; 1 cycle
L:DEC  R16          ; 1 × N cycles
  BRNE L            ; 2 × (N - 1) + 1 cycles
Total = 3N cycles   (or 3N - 1 inside loop)

Delay = Total_Cycles / F_CPU</pre>
        </div>

        <div class="card">
          <h3 class="card-title" style="margin-bottom:10px;">2. Timer / Counter (Normal, CTC, PWM)</h3>
          <pre class="code-block">f_tick = F_CPU / N      (N ∈ {1, 8, 64, 256, 1024})
Ticks  = Target_Delay × f_tick

Normal Overflow Preload:
  TCNT0 = 256   - Ticks      (8-bit)
  TCNT1 = 65536 - Ticks      (16-bit)

CTC Compare Match TOP:
  OCRnA = Ticks - 1          (exact!)

Fast PWM Frequency (8-bit):
  f_PWM = F_CPU / (N × 256)
  Duty% = (OCRnA + 1) / 256 × 100%</pre>
        </div>

        <div class="card">
          <h3 class="card-title" style="margin-bottom:10px;">3. USART0 Asynchronous Baud Rate</h3>
          <pre class="code-block">Normal Speed (U2X0 = 0):
  UBRR0 = round( F_CPU / (16 × Baud) - 1 )

Double Speed (U2X0 = 1):
  UBRR0 = round( F_CPU / (8 × Baud) - 1 )

Baud Error% = (Actual - Target) / Target × 100%
Safe limit: |Error| ≤ 2.0%

Common @ 8 MHz (U2X0=0):
  9600 bps  -> UBRR0 = 51 (+0.16%)
  38400 bps -> UBRR0 = 12 (+0.16%)</pre>
        </div>

        <div class="card">
          <h3 class="card-title" style="margin-bottom:10px;">4. 10-Bit ADC Conversion &amp; LM35 Trick</h3>
          <pre class="code-block">Required ADC Clock: 50 kHz ≤ F_CPU / Prescaler ≤ 200 kHz
  @ 8 MHz -> use ÷64 (125 kHz) or ÷128 (62.5 kHz)

Digital Output (0..1023):
  ADC = floor( V_in × 1024 / V_ref )
  Step (1 LSB) = V_ref / 1024

HCMUT LM35 Lab Trick (10 mV/°C + V_ref = 2.56 V):
  1 LSB = 2560 mV / 1024 = 2.5 mV
  Temp (°C) = ADC / 4   (just shift right by 2 bits!)</pre>
        </div>
      </div>
    `;
  }

  function renderVectors(body) {
    body.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">ATmega324P Interrupt Vector Table <span class="vi-term">(Bảng vector ngắt)</span></h3>
            <p class="card-sub">Each vector occupies 2 words (4 bytes) in Flash — use <code>JMP</code> at each <code>.ORG</code> vector address. Lower address = higher priority.</p>
          </div>
          <span class="badge badge-red">Priority: Top → Bottom</span>
        </div>
        <div class="data-table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Vec #</th>
                <th>Flash Word Addr</th>
                <th>Source / C ISR Name</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              ${ATMEGA324P_VECTORS.map(v => `
                <tr>
                  <td class="mono">${v.vec}</td>
                  <td class="mono" style="color:var(--accent); font-weight:700;">${v.addr}</td>
                  <td class="mono" style="font-weight:700;">${v.source}_vect</td>
                  <td>${v.desc}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderSevenSeg(body) {
    body.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">7-Segment LED Lookup Table <span class="vi-term">(Bảng mã LED 7 đoạn)</span></h3>
            <p class="card-sub">Standard bit wiring: <code>bit0=a, bit1=b, bit2=c, bit3=d, bit4=e, bit5=f, bit6=g, bit7=dp</code>. Common Anode = bitwise complement (~CC).</p>
          </div>
        </div>
        <div class="data-table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Digit</th>
                <th>Common Cathode (Active HIGH)</th>
                <th>Common Anode (Active LOW)</th>
                <th>Lit Segments</th>
              </tr>
            </thead>
            <tbody>
              ${SEVEN_SEG_TABLE.map(r => `
                <tr>
                  <td class="mono" style="font-size:16px; font-weight:800; color:var(--accent);">${r.digit}</td>
                  <td class="mono" style="font-weight:700; color:var(--green);">${r.cc}</td>
                  <td class="mono" style="font-weight:700; color:var(--amber);">${r.ca}</td>
                  <td class="mono">${r.segs}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  render();
}
