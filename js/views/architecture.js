import { ATMEGA324P_PINS, MEMORY_REGIONS, SREG_BITS } from '../data/syllabus.js';

const PIN_FILTERS = [
  { id: 'all', label: 'All 40 Pins' },
  { id: 'adc', label: 'ADC (Port A)' },
  { id: 'timer', label: 'Timers / PWM' },
  { id: 'usart', label: 'USART0/1' },
  { id: 'spi', label: 'SPI / ISP' },
  { id: 'i2c', label: 'I2C (TWI)' },
  { id: 'int', label: 'Interrupts' },
  { id: 'power', label: 'Power / Clock' }
];

const GROUP_COLOR = {
  power: '#f43f5e',
  adc: '#a78bfa',
  timer: '#f59e0b',
  usart: '#22c55e',
  spi: '#38bdf8',
  i2c: '#ec4899',
  gpio: '#64748b'
};

function getPrimaryColor(pin, activeFilter) {
  if (activeFilter !== 'all' && pin.groups.includes(activeFilter)) {
    return GROUP_COLOR[activeFilter] || '#38bdf8';
  }
  if (pin.groups.includes('power')) return GROUP_COLOR.power;
  if (pin.groups.includes('adc')) return GROUP_COLOR.adc;
  if (pin.groups.includes('usart')) return GROUP_COLOR.usart;
  if (pin.groups.includes('spi')) return GROUP_COLOR.spi;
  if (pin.groups.includes('i2c')) return GROUP_COLOR.i2c;
  if (pin.groups.includes('timer')) return GROUP_COLOR.timer;
  return GROUP_COLOR.gpio;
}

export function renderArchitecture(container) {
  let activeTab = 'pinout';
  let activeFilter = 'all';
  let selectedPinNum = 14; // PD0 RXD0 default

  // Interactive GPIO sandbox state (Port B)
  let ddrb = 0b00001111;   // PB0..PB3 Output, PB4..PB7 Input
  let portb = 0b11000101;  // PB6,PB7 Pull-up; PB0,PB2 Output HIGH
  let extIn = 0b00000000;  // External button driving pin LOW when pressed (1 = pressed to GND)
  let sregVal = 0b10000010; // I=1, Z=1

  function render() {
    container.innerHTML = `
      <div class="subtabs" role="tablist">
        <button class="subtab ${activeTab === 'pinout' ? 'active' : ''}" data-subtab="pinout" role="tab">40-Pin ATmega324P Pinout</button>
        <button class="subtab ${activeTab === 'gpio' ? 'active' : ''}" data-subtab="gpio" role="tab">GPIO (DDRx / PORTx / PINx) &amp; SREG Lab</button>
        <button class="subtab ${activeTab === 'memory' ? 'active' : ''}" data-subtab="memory" role="tab">Harvard Memory Map</button>
      </div>
      <div id="arch-tab-body"></div>
    `;

    container.querySelectorAll('[data-subtab]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.subtab;
        render();
      });
    });

    const body = container.querySelector('#arch-tab-body');
    if (activeTab === 'pinout') renderPinout(body);
    else if (activeTab === 'gpio') renderGpioLab(body);
    else renderMemoryMap(body);
  }

  function renderPinout(body) {
    const leftPins = ATMEGA324P_PINS.slice(0, 20);
    const rightPins = ATMEGA324P_PINS.slice(20, 40).reverse(); // 40 down to 21
    const selected = ATMEGA324P_PINS.find(p => p.num === selectedPinNum) || ATMEGA324P_PINS[0];

    const shortAlt = p => {
      const first = p.alt.split('/')[0].trim();
      return first.length > 11 ? first.slice(0, 10) + '…' : first;
    };

    const rowH = 24;
    const svgH = 20 * rowH + 40;
    const svgW = 560;
    const chipX = 195;
    const chipW = 170;

    let svgRows = '';
    for (let i = 0; i < 20; i++) {
      const y = 24 + i * rowH;
      const lp = leftPins[i];
      const rp = rightPins[i];

      const lMatch = activeFilter === 'all' || lp.groups.includes(activeFilter);
      const rMatch = activeFilter === 'all' || rp.groups.includes(activeFilter);
      const lCol = getPrimaryColor(lp, activeFilter);
      const rCol = getPrimaryColor(rp, activeFilter);

      // Left pin
      svgRows += `
        <g class="pin-row ${!lMatch ? 'dimmed' : ''} ${lp.num === selectedPinNum ? 'selected' : ''}" data-pin="${lp.num}" tabindex="0" role="button" aria-label="Pin ${lp.num} ${lp.name}">
          <rect class="pin-pill" x="6" y="${y}" width="178" height="20" rx="4" fill="rgba(15,23,42,0.85)" stroke="${lCol}" stroke-width="1" />
          <rect x="184" y="${y + 6}" width="11" height="8" fill="#94a3b8" />
          <text x="14" y="${y + 13.5}" fill="#94a3b8" font-size="9.2" font-family="monospace">${shortAlt(lp)}</text>
          <text x="156" y="${y + 13.5}" text-anchor="end" fill="#f8fafc" font-size="10.2" font-weight="700" font-family="monospace">${lp.name}</text>
          <text x="178" y="${y + 13.5}" text-anchor="end" fill="${lCol}" font-size="10" font-weight="700" font-family="monospace">${lp.num}</text>
        </g>
      `;

      // Right pin
      svgRows += `
        <g class="pin-row ${!rMatch ? 'dimmed' : ''} ${rp.num === selectedPinNum ? 'selected' : ''}" data-pin="${rp.num}" tabindex="0" role="button" aria-label="Pin ${rp.num} ${rp.name}">
          <rect x="${chipX + chipW}" y="${y + 6}" width="11" height="8" fill="#94a3b8" />
          <rect class="pin-pill" x="${chipX + chipW + 11}" y="${y}" width="178" height="20" rx="4" fill="rgba(15,23,42,0.85)" stroke="${rCol}" stroke-width="1" />
          <text x="${chipX + chipW + 17}" y="${y + 13.5}" fill="${rCol}" font-size="10" font-weight="700" font-family="monospace">${rp.num}</text>
          <text x="${chipX + chipW + 39}" y="${y + 13.5}" fill="#f8fafc" font-size="10.2" font-weight="700" font-family="monospace">${rp.name}</text>
          <text x="${chipX + chipW + 182}" y="${y + 13.5}" text-anchor="end" fill="#94a3b8" font-size="9.2" font-family="monospace">${shortAlt(rp)}</text>
        </g>
      `;
    }

    body.innerHTML = `
      <div class="filter-bar" role="group" aria-label="Filter pins by peripheral">
        ${PIN_FILTERS.map(f => `
          <button class="filter-chip ${activeFilter === f.id ? 'active' : ''}" data-pin-filter="${f.id}" type="button">${f.label}</button>
        `).join('')}
      </div>

      <div class="pinout-layout">
        <div class="pinout-canvas">
          <svg viewBox="0 0 ${svgW} ${svgH}" width="540" height="${svgH}" aria-label="ATmega324P 40-pin DIP Pinout Diagram">
            <!-- IC Body -->
            <rect x="${chipX}" y="14" width="${chipW}" height="${svgH - 28}" rx="8" fill="#111827" stroke="#334155" stroke-width="2" />
            <!-- Pin 1 Notch -->
            <path d="M ${chipX + chipW / 2 - 18} 14 A 18 18 0 0 0 ${chipX + chipW / 2 + 18} 14" fill="#090e1a" stroke="#475569" stroke-width="1.5" />
            <circle cx="${chipX + 20}" cy="34" r="5" fill="#38bdf8" opacity="0.7" />
            <text x="${chipX + chipW / 2}" y="${svgH / 2 - 18}" text-anchor="middle" fill="#e2e8f0" font-size="14" font-weight="800" font-family="monospace">ATmega324P</text>
            <text x="${chipX + chipW / 2}" y="${svgH / 2 + 2}" text-anchor="middle" fill="#38bdf8" font-size="10.5" font-family="monospace">40-Pin PDIP</text>
            <text x="${chipX + chipW / 2}" y="${svgH / 2 + 20}" text-anchor="middle" fill="#64748b" font-size="9.5" font-family="monospace">AVR 8-bit RISC</text>
            <text x="${chipX + chipW / 2}" y="${svgH / 2 + 36}" text-anchor="middle" fill="#64748b" font-size="9.5" font-family="monospace">32KB Flash · 2KB SRAM</text>
            ${svgRows}
          </svg>
        </div>

        <div class="stack">
          <div class="card">
            <div class="card-header">
              <h3 class="card-title">Pin ${selected.num}: <span class="mono" style="color:var(--accent)">${selected.name}</span></h3>
              <span class="badge badge-blue">${selected.port ? `${selected.port} · Bit ${selected.bit}` : 'System Pin'}</span>
            </div>
            <p style="margin:0 0 10px; font-family:var(--font-mono); font-size:12.5px; color:var(--amber);">Alternate Functions: ${selected.alt}</p>
            <p style="margin:0 0 14px; color:var(--text-muted);">${selected.desc}</p>
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              ${selected.groups.map(g => `<span class="badge badge-purple">${g.toUpperCase()}</span>`).join('')}
            </div>
            ${selected.port ? `
              <div style="margin-top:14px; padding-top:12px; border-top:1px solid var(--border);">
                <div style="font-size:12px; font-weight:700; margin-bottom:6px;">Quick Register Snippets for ${selected.name}</div>
                <pre class="code-block">; Assembly — Configure ${selected.name} as Output &amp; set HIGH
SBI DDR${selected.port.slice(-1)}, ${selected.bit}
SBI ${selected.port}, ${selected.bit}

// Embedded C (avr-gcc)
DDR${selected.port.slice(-1)}  |= (1 &lt;&lt; ${selected.bit});
${selected.port} |= (1 &lt;&lt; ${selected.bit});</pre>
              </div>
            ` : ''}
          </div>

          <div class="card">
            <h4 class="card-title" style="margin-bottom:8px;">HCMUT Exam &amp; Lab Traps on ATmega324P</h4>
            <ul style="margin:0; padding-left:18px; color:var(--text-muted); display:flex; flex-direction:column; gap:6px; font-size:12.5px;">
              <li><strong>JTAG on PC2–PC5:</strong> JTAGEN fuse is ON by default! If Port C bits 2–5 don't respond in lab, disable JTAG via fuse or write <code>MCUCR |= (1&lt;&lt;JTD)</code> twice within 4 clock cycles.</li>
              <li><strong>Input vs Output reading:</strong> Always read external logic levels from <code>PINx</code>, NEVER <code>PORTx</code>! Writing 1 to <code>PINx</code> on ATmega324P actually <em>toggles</em> <code>PORTx</code>!</li>
              <li><strong>Extended I/O trap:</strong> USART, ADC, Timer1/2 registers live at <code>0x60–0xFF</code> — use <code>LDS</code> / <code>STS</code> (not <code>IN</code> / <code>OUT</code>)!</li>
            </ul>
          </div>
        </div>
      </div>
    `;

    body.querySelectorAll('[data-pin-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeFilter = btn.dataset.pinFilter;
        renderPinout(body);
      });
    });

    body.querySelectorAll('[data-pin]').forEach(g => {
      const select = () => {
        selectedPinNum = Number(g.dataset.pin);
        renderPinout(body);
      };
      g.addEventListener('click', select);
      g.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(); }
      });
    });
  }

  function renderGpioLab(body) {
    // Compute PINB live:
    // If DDRB bit = 1 (Output), PINB reads PORTB bit.
    // If DDRB bit = 0 (Input): if ext button pressed (1), pin pulled LOW (0); else if pull-up enabled (PORTB=1), reads 1; else floating (0).
    let pinb = 0;
    const states = [];
    for (let b = 7; b >= 0; b--) {
      const d = (ddrb >> b) & 1;
      const p = (portb >> b) & 1;
      const pressed = (extIn >> b) & 1;
      let mode, level, bulbClass;
      if (d === 1) {
        level = p;
        mode = p ? 'OUT HIGH' : 'OUT LOW';
        bulbClass = p ? 'lit' : '';
      } else {
        if (p === 1) {
          level = pressed ? 0 : 1;
          mode = pressed ? 'IN (LOW)' : 'IN PULLUP';
          bulbClass = pressed ? '' : 'pullup';
        } else {
          level = 0;
          mode = 'IN Hi-Z';
          bulbClass = 'hiz';
        }
      }
      if (level) pinb |= (1 << b);
      states.push({ b, d, p, pressed, mode, level, bulbClass });
    }

    const fmtHex = v => '0x' + v.toString(16).toUpperCase().padStart(2, '0');
    const fmtBin = v => '0b' + v.toString(2).padStart(8, '0');

    body.innerHTML = `
      <div class="stack">
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Interactive GPIO Port B Lab <span class="vi-term">(Thanh ghi DDRB / PORTB / PINB)</span></h3>
              <p class="card-sub">Click any bit in DDRB or PORTB, or press simulated active-low buttons to observe exact ATmega324P I/O behavior.</p>
            </div>
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              <span class="badge badge-blue">DDRB = ${fmtHex(ddrb)} (${fmtBin(ddrb)})</span>
              <span class="badge badge-green">PORTB = ${fmtHex(portb)}</span>
              <span class="badge badge-amber">PINB = ${fmtHex(pinb)}</span>
            </div>
          </div>

          <div class="stack" style="gap:12px;">
            <div>
              <div style="font-size:12px; font-weight:700; margin-bottom:6px; color:var(--text-muted);">DDRB — Data Direction (1 = Output, 0 = Input)</div>
              <div class="bit-grid">
                ${[7,6,5,4,3,2,1,0].map(b => {
                  const v = (ddrb >> b) & 1;
                  return `<button class="bit-cell ${v ? 'on' : ''}" data-reg="ddrb" data-bit="${b}" type="button"><span class="bit-name">DDB${b}</span><span class="bit-val">${v}</span></button>`;
                }).join('')}
              </div>
            </div>

            <div>
              <div style="font-size:12px; font-weight:700; margin-bottom:6px; color:var(--text-muted);">PORTB — Output Data (if Output) / Internal Pull-Up Enable (if Input)</div>
              <div class="bit-grid">
                ${[7,6,5,4,3,2,1,0].map(b => {
                  const v = (portb >> b) & 1;
                  return `<button class="bit-cell ${v ? 'on' : ''}" data-reg="portb" data-bit="${b}" type="button"><span class="bit-name">PB${b}</span><span class="bit-val">${v}</span></button>`;
                }).join('')}
              </div>
            </div>

            <div>
              <div style="font-size:12px; font-weight:700; margin-bottom:6px; color:var(--text-muted);">Live Physical Pin State &amp; Read Value (PINB)</div>
              <div class="gpio-pin-grid">
                ${states.map(s => `
                  <div class="gpio-pin-card">
                    <div style="font-weight:700;">PB${s.b}</div>
                    <div class="led-bulb ${s.bulbClass}" title="${s.mode}"></div>
                    <div style="font-size:10px; color:var(--accent); font-weight:700;">${s.mode}</div>
                    <div style="font-size:10.5px; margin:4px 0;">PINB.${s.b} = <strong>${s.level}</strong></div>
                    ${s.d === 0 ? `<button class="sw-btn ${s.pressed ? 'pressed' : ''}" data-ext-bit="${s.b}" type="button" title="Toggle external active-low button to GND">${s.pressed ? 'GND' : 'BTN'}</button>` : '<span style="font-size:10px; color:var(--text-dim);">Driven</span>'}
                  </div>
                `).join('')}
              </div>
            </div>
          </div>
        </div>

        <!-- SREG Interactive Explorer -->
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Status Register (SREG — 0x3F / 0x5F) <span class="vi-term">(Thanh ghi trạng thái)</span></h3>
              <p class="card-sub">Click any flag bit to inspect its exact role in AVR arithmetic, branching, and interrupts.</p>
            </div>
            <span class="badge badge-purple">SREG = ${fmtHex(sregVal)} (${fmtBin(sregVal)})</span>
          </div>
          <div class="bit-grid" style="margin-bottom:14px;">
            ${SREG_BITS.map(sb => {
              const on = (sregVal >> sb.bit) & 1;
              return `
                <button class="bit-cell ${on ? 'on' : ''}" data-sreg-bit="${sb.bit}" type="button">
                  <span class="bit-name">Bit ${sb.bit} · ${sb.name}</span>
                  <span class="bit-val">${on}</span>
                </button>
              `;
            }).join('')}
          </div>
          <div class="grid-2">
            ${SREG_BITS.map(sb => {
              const on = (sregVal >> sb.bit) & 1;
              return `
                <div style="padding:8px 10px; border-radius:8px; background:var(--bg-input); border:1px solid ${on ? 'var(--accent)' : 'var(--border)'};">
                  <div style="font-family:var(--font-mono); font-size:12px; font-weight:700; color:${on ? 'var(--accent)' : 'var(--text)'};">
                    ${sb.name} (Bit ${sb.bit}) — ${sb.full} [${on}]
                  </div>
                  <div style="font-size:12px; color:var(--text-muted); margin-top:2px;">${sb.desc}</div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `;

    body.querySelectorAll('[data-reg]').forEach(btn => {
      btn.addEventListener('click', () => {
        const bit = Number(btn.dataset.bit);
        if (btn.dataset.reg === 'ddrb') ddrb ^= (1 << bit);
        else portb ^= (1 << bit);
        renderGpioLab(body);
      });
    });

    body.querySelectorAll('[data-ext-bit]').forEach(btn => {
      btn.addEventListener('click', () => {
        extIn ^= (1 << Number(btn.dataset.extBit));
        renderGpioLab(body);
      });
    });

    body.querySelectorAll('[data-sreg-bit]').forEach(btn => {
      btn.addEventListener('click', () => {
        sregVal ^= (1 << Number(btn.dataset.sregBit));
        renderGpioLab(body);
      });
    });
  }

  function renderMemoryMap(body) {
    body.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Program Memory (Flash) — 32 KB <span class="vi-term">(Bộ nhớ chương trình)</span></h3>
            <span class="badge badge-blue">16-bit Word Addressed</span>
          </div>
          <p class="card-sub" style="margin-bottom:12px;">Harvard Architecture separates Flash from SRAM so the CPU fetches the next instruction while executing the current one (single-cycle RISC pipeline).</p>
          <div class="stack" style="gap:8px;">
            <div class="mem-block" style="border-color:var(--red);">
              <span><strong>Interrupt Vector Table</strong> (Reset + 30 IRQs)</span>
              <span class="badge badge-red">0x0000 – 0x003D</span>
            </div>
            <div class="mem-block" style="border-color:var(--accent);">
              <span><strong>Application Flash Section</strong> (Program Code &amp; .DB tables)</span>
              <span class="badge badge-blue">0x003E – 0x37FF</span>
            </div>
            <div class="mem-block" style="border-color:var(--amber);">
              <span><strong>Boot Loader Flash Section</strong> (Optional)</span>
              <span class="badge badge-amber">0x3800 – 0x3FFF</span>
            </div>
          </div>
          <div class="explanation-box">
            <strong>Exam Formula:</strong> 32 KB = 32,768 bytes = <strong>16,384 words</strong> (16K × 16-bit). Thus the Program Counter (PC) on ATmega324P is <strong>14 bits</strong> wide (2<sup>14</sup> = 16,384), covering word addresses <code>0x0000</code> to <code>0x3FFF</code>. For <code>LPM</code>, Z register holds a <em>byte</em> address (<code>label &lt;&lt; 1</code>).
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Data Memory Space — SRAM &amp; Registers <span class="vi-term">(Bộ nhớ dữ liệu)</span></h3>
            <span class="badge badge-purple">8-bit Byte Addressed</span>
          </div>
          <p class="card-sub" style="margin-bottom:12px;">Unified data address space from <code>0x0000</code> to <code>0x08FF</code> (<code>RAMEND</code>).</p>
          <div class="stack" style="gap:8px;">
            ${MEMORY_REGIONS.map(r => `
              <div class="mem-block" style="flex-direction:column; align-items:stretch; border-color:var(--${r.color === 'blue' ? 'accent' : r.color});">
                <div style="display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap;">
                  <strong>${r.name}</strong>
                  <span class="badge badge-${r.color}">${r.range} (${r.size})</span>
                </div>
                <div style="font-family:var(--font-sans); font-size:12px; color:var(--text-muted);">${r.note}</div>
              </div>
            `).join('')}
          </div>
          <div class="explanation-box">
            <strong>EEPROM (Separate Space):</strong> 1 KB (1024 bytes, <code>0x0000–0x03FF</code>) non-volatile data storage accessed indirectly through <code>EEARH/L</code>, <code>EEDR</code>, and <code>EECR</code>.
          </div>
        </div>
      </div>
    `;
  }

  render();
}
