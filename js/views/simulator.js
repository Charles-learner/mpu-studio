import { AvrSimulator, SIM_PRESETS, IO_REGS } from '../sim/avrEngine.js';

const SREG_LABELS = ['I', 'T', 'H', 'S', 'V', 'N', 'Z', 'C'];

function renderSevenSegSvg(byteVal) {
  // Common Cathode mapping: bit0=a, bit1=b, bit2=c, bit3=d, bit4=e, bit5=f, bit6=g, bit7=dp
  const on = bit => ((byteVal >> bit) & 1) ? '#22c55e' : '#1e293b';
  const glow = bit => ((byteVal >> bit) & 1) ? 'filter="drop-shadow(0 0 4px #22c55e)"' : '';
  return `
    <svg viewBox="0 0 80 120" width="66" height="98" aria-label="7-Segment LED Display on PORTC">
      <rect x="2" y="2" width="76" height="116" rx="8" fill="#070c17" stroke="#2d4269" stroke-width="1.5" />
      <!-- a -->
      <polygon points="18,14 54,14 50,21 22,21" fill="${on(0)}" ${glow(0)} />
      <!-- b -->
      <polygon points="56,16 61,21 58,54 52,50 54,22" fill="${on(1)}" ${glow(1)} />
      <!-- c -->
      <polygon points="55,61 59,66 56,99 50,94 52,65" fill="${on(2)}" ${glow(2)} />
      <!-- d -->
      <polygon points="14,102 52,102 48,95 19,95" fill="${on(3)}" ${glow(3)} />
      <!-- e -->
      <polygon points="15,61 21,65 18,94 12,99 13,66" fill="${on(4)}" ${glow(4)} />
      <!-- f -->
      <polygon points="17,16 23,22 20,50 14,54 15,21" fill="${on(5)}" ${glow(5)} />
      <!-- g -->
      <polygon points="18,57 22,53 50,53 54,57 50,61 22,61" fill="${on(6)}" ${glow(6)} />
      <!-- dp -->
      <circle cx="67" cy="100" r="4" fill="${on(7)}" ${glow(7)} />
    </svg>
  `;
}

export function createSimulatorController(container, ctx) {
  const sim = new AvrSimulator();
  let currentPreset = 'blink-shift';
  let sourceCode = SIM_PRESETS[currentPreset].code;
  let fCpuMhz = 8;
  let runTimer = null;
  let speedMs = 160;
  let sramBase = 0x0100;

  sim.assemble(sourceCode);

  function stopRun() {
    if (runTimer) {
      clearInterval(runTimer);
      runTimer = null;
    }
  }

  function hex2(v) { return (v & 0xFF).toString(16).toUpperCase().padStart(2, '0'); }
  function hex4(v) { return (v & 0xFFFF).toString(16).toUpperCase().padStart(4, '0'); }

  function render() {
    const activeInst = sim.instructions[sim.pc];
    const activeLine = activeInst ? activeInst.lineNo : -1;
    const lines = sourceCode.split(/\r?\n/);

    const portb = sim.mem[0x20 + IO_REGS.PORTB];
    const ddrb = sim.mem[0x20 + IO_REGS.DDRB];
    const portc = sim.mem[0x20 + IO_REGS.PORTC];
    const ddrc = sim.mem[0x20 + IO_REGS.DDRC];
    const pinaLive = sim.readIO(IO_REGS.PINA);
    const sreg = sim.getSreg();
    const sp = sim.getSP();
    const timeUs = (sim.cycles / fCpuMhz).toFixed(2);

    const xVal = (sim.getReg(27) << 8) | sim.getReg(26);
    const yVal = (sim.getReg(29) << 8) | sim.getReg(28);
    const zVal = (sim.getReg(31) << 8) | sim.getReg(30);

    // Build SRAM slice (16 bytes from sramBase)
    const sramCells = [];
    for (let i = 0; i < 16; i++) {
      const addr = sramBase + i;
      sramCells.push({ addr, val: sim.mem[addr] || 0 });
    }

    // Build Stack top preview (top 4 bytes below RAMEND)
    const stackBytes = [];
    for (let a = 0x08FF; a > sp && a >= 0x08F8; a--) {
      stackBytes.push({ addr: a, val: sim.mem[a] });
    }

    container.innerHTML = `
      <div class="stack">
        <!-- Toolbar -->
        <div class="card" style="padding:12px 16px;">
          <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap;">
            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
              <label for="sim-preset-select" style="font-size:12px; font-weight:700; color:var(--text-muted);">HCMUT Preset:</label>
              <select id="sim-preset-select">
                ${Object.entries(SIM_PRESETS).map(([id, p]) =>
                  `<option value="${id}" ${id === currentPreset ? 'selected' : ''}>${p.name}</option>`
                ).join('')}
              </select>
              <label for="sim-fcpu" style="font-size:12px; font-weight:700; color:var(--text-muted); margin-left:6px;">F<sub>osc</sub>:</label>
              <select id="sim-fcpu">
                <option value="1" ${fCpuMhz === 1 ? 'selected' : ''}>1 MHz</option>
                <option value="8" ${fCpuMhz === 8 ? 'selected' : ''}>8 MHz (HCMUT Kit)</option>
                <option value="16" ${fCpuMhz === 16 ? 'selected' : ''}>16 MHz</option>
              </select>
            </div>

            <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
              <button class="btn btn-primary btn-sm" id="sim-assemble" type="button">Assemble</button>
              <button class="btn btn-success btn-sm" id="sim-step" type="button">Step (1 inst)</button>
              <button class="btn btn-sm" id="sim-run" type="button">${runTimer ? '⏸ Pause' : '▶ Run'}</button>
              <button class="btn btn-ghost btn-sm" id="sim-reset" type="button">Reset</button>
              <select id="sim-speed" aria-label="Simulation speed" style="padding:5px 8px; font-size:12px;">
                <option value="450" ${speedMs === 450 ? 'selected' : ''}>Slow</option>
                <option value="160" ${speedMs === 160 ? 'selected' : ''}>Normal</option>
                <option value="35" ${speedMs === 35 ? 'selected' : ''}>Fast</option>
              </select>
            </div>
          </div>
          ${SIM_PRESETS[currentPreset] ? `<p style="margin:8px 0 0; font-size:12px; color:var(--text-muted);">${SIM_PRESETS[currentPreset].desc}</p>` : ''}
        </div>

        <div class="sim-layout">
          <!-- Left: Assembly Editor + Live Hardware Board -->
          <div class="stack">
            <div class="card">
              <div class="card-header" style="margin-bottom:10px;">
                <h3 class="card-title">AVR Assembly Editor <span class="vi-term">(Trình soạn Hợp ngữ)</span></h3>
                <span class="badge ${sim.errors.length ? 'badge-red' : 'badge-green'}">
                  ${sim.errors.length ? `${sim.errors.length} Error(s)` : `${sim.instructions.length} inst assembled`}
                </span>
              </div>
              <div class="code-editor-wrap">
                <div class="line-gutter" id="sim-gutter" aria-hidden="true">
                  ${lines.map((_, idx) => {
                    const ln = idx + 1;
                    return `<div class="ln ${ln === activeLine ? 'active-line' : ''}">${ln === activeLine ? '▶' : ln}</div>`;
                  }).join('')}
                </div>
                <textarea id="sim-editor" class="code-textarea" spellcheck="false" aria-label="AVR Assembly Code Editor">${sourceCode.replace(/</g, '&lt;')}</textarea>
              </div>
              <div style="margin-top:8px; font-family:var(--font-mono); font-size:12px; color:${sim.errors.length || sim.lastEvent.startsWith('Runtime') ? 'var(--red)' : 'var(--accent)'};">
                ${sim.errors.length ? sim.errors.join(' | ') : sim.lastEvent}
              </div>
            </div>

            <!-- Live Virtual HCMUT Hardware Trainer Panel -->
            <div class="card">
              <div class="card-header" style="margin-bottom:10px;">
                <h3 class="card-title">Virtual HCMUT Trainer Board <span class="vi-term">(Mô phỏng Kit thực hành)</span></h3>
                <span class="badge badge-blue">Live I/O</span>
              </div>
              <div class="hw-board">
                <div class="stack" style="gap:12px;">
                  <div>
                    <div style="font-size:11.5px; font-weight:700; color:var(--text-muted); margin-bottom:6px;">
                      PORTB LEDs (DDRB=0x${hex2(ddrb)}, PORTB=0x${hex2(portb)})
                    </div>
                    <div class="led-bank">
                      ${[7,6,5,4,3,2,1,0].map(b => {
                        const lit = ((ddrb >> b) & 1) && ((portb >> b) & 1);
                        return `
                          <div class="led-unit">
                            <div class="led-bulb ${lit ? 'lit' : ''}" style="margin:0;"></div>
                            <span>PB${b}</span>
                          </div>
                        `;
                      }).join('')}
                    </div>
                  </div>

                  <div>
                    <div style="font-size:11.5px; font-weight:700; color:var(--text-muted); margin-bottom:6px;">
                      PINA Active-Low Buttons (Click to press/release · PINA=0x${hex2(pinaLive)})
                    </div>
                    <div class="led-bank">
                      ${[7,6,5,4,3,2,1,0].map(b => {
                        const pressed = (sim.extButtonsA >> b) & 1;
                        return `
                          <div class="led-unit">
                            <button class="sw-btn ${pressed ? 'pressed' : ''}" data-sim-btn="${b}" type="button">${pressed ? '0' : '1'}</button>
                            <span>PA${b}</span>
                          </div>
                        `;
                      }).join('')}
                    </div>
                  </div>
                </div>

                <div style="text-align:center;">
                  <div style="font-size:11px; font-weight:700; color:var(--text-muted); margin-bottom:4px;">PORTC 7-Seg</div>
                  ${renderSevenSegSvg(portc & ddrc)}
                  <div class="mono" style="font-size:11px; color:var(--accent); margin-top:4px;">0x${hex2(portc & ddrc)}</div>
                </div>
              </div>
            </div>
          </div>

          <!-- Right: CPU Core State, SREG, Registers, SRAM & Stack -->
          <div class="stack">
            <!-- Timing & Core Counters -->
            <div class="card">
              <div class="grid-4" style="gap:8px;">
                <div class="stat-tile" style="padding:10px;">
                  <div class="stat-label">PC (Flash)</div>
                  <div class="stat-value" style="font-size:16px;">0x${hex4(sim.pc)}</div>
                </div>
                <div class="stat-tile" style="padding:10px;">
                  <div class="stat-label">SP (Stack)</div>
                  <div class="stat-value" style="font-size:16px;">0x${hex4(sp)}</div>
                </div>
                <div class="stat-tile" style="padding:10px;">
                  <div class="stat-label">CPU Cycles</div>
                  <div class="stat-value" style="font-size:16px; color:var(--green);">${sim.cycles}</div>
                </div>
                <div class="stat-tile" style="padding:10px;">
                  <div class="stat-label">Time @ ${fCpuMhz}MHz</div>
                  <div class="stat-value" style="font-size:16px; color:var(--amber);">${timeUs} µs</div>
                </div>
              </div>

              <div style="margin-top:12px;">
                <div style="display:flex; justify-content:space-between; font-size:12px; font-weight:700; color:var(--text-muted); margin-bottom:6px;">
                  <span>SREG Flags (0x${hex2(sreg)})</span>
                  <span class="mono">X=0x${hex4(xVal)} · Y=0x${hex4(yVal)} · Z=0x${hex4(zVal)}</span>
                </div>
                <div class="bit-grid">
                  ${SREG_LABELS.map((lbl, idx) => {
                    const bit = 7 - idx;
                    const v = (sreg >> bit) & 1;
                    const chg = sim.lastSregChanged.has(bit);
                    return `
                      <div class="bit-cell ${v ? 'on' : ''} ${chg ? 'changed' : ''}" style="cursor:default; padding:5px 2px;">
                        <span class="bit-name">${lbl}</span>
                        <span class="bit-val" style="font-size:14px;">${v}</span>
                      </div>
                    `;
                  }).join('')}
                </div>
              </div>
            </div>

            <!-- General Purpose Registers R0..R31 -->
            <div class="card">
              <div class="card-header" style="margin-bottom:8px;">
                <h3 class="card-title">General Purpose Registers (R0–R31)</h3>
                <span class="badge badge-amber">Amber = Modified</span>
              </div>
              <div class="reg-grid">
                ${Array.from({ length: 32 }, (_, r) => {
                  const val = sim.getReg(r);
                  const chg = sim.lastChangedRegs.has(r);
                  const tag = r === 26 ? 'XL' : r === 27 ? 'XH' : r === 28 ? 'YL' : r === 29 ? 'YH' : r === 30 ? 'ZL' : r === 31 ? 'ZH' : '';
                  return `
                    <div class="reg-cell ${val ? 'nonzero' : ''} ${chg ? 'changed' : ''}" title="R${r} = ${val} dec / 0b${val.toString(2).padStart(8,'0')}">
                      <span class="reg-name">R${r}${tag ? `<small style="color:var(--accent)">/${tag}</small>` : ''}</span>
                      <span class="reg-val">0x${hex2(val)}</span>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>

            <!-- SRAM & Stack Inspector -->
            <div class="card">
              <div class="card-header" style="margin-bottom:8px;">
                <h3 class="card-title">SRAM &amp; Stack Inspector</h3>
                <span class="badge badge-purple">SRAM 0x${hex4(sramBase)}–0x${hex4(sramBase + 15)}</span>
              </div>
              <div class="reg-grid" style="margin-bottom:10px;">
                ${sramCells.map(c => `
                  <div class="reg-cell ${c.val ? 'nonzero' : ''}">
                    <span class="reg-name">${hex4(c.addr)}</span>
                    <span class="reg-val">0x${hex2(c.val)}</span>
                  </div>
                `).join('')}
              </div>
              <div style="font-size:12px; color:var(--text-muted); border-top:1px solid var(--border); padding-top:8px;">
                <strong>Stack (growing ↓ from 0x08FF):</strong>
                ${stackBytes.length
                  ? stackBytes.map(s => `<span class="badge badge-amber" style="margin-left:4px;">[0x${hex4(s.addr)}]=0x${hex2(s.val)}</span>`).join('')
                  : '<span style="margin-left:6px; color:var(--text-dim);">Empty (SP = 0x08FF)</span>'}
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    // Sync editor text & wire controls
    const editor = container.querySelector('#sim-editor');
    editor.addEventListener('input', () => {
      sourceCode = editor.value;
    });

    container.querySelector('#sim-preset-select').addEventListener('change', e => {
      stopRun();
      currentPreset = e.target.value;
      sourceCode = SIM_PRESETS[currentPreset].code;
      sim.assemble(sourceCode);
      render();
    });

    container.querySelector('#sim-fcpu').addEventListener('change', e => {
      fCpuMhz = Number(e.target.value);
      render();
    });

    container.querySelector('#sim-speed').addEventListener('change', e => {
      speedMs = Number(e.target.value);
      if (runTimer) {
        stopRun();
        startRun();
      }
    });

    container.querySelector('#sim-assemble').addEventListener('click', () => {
      stopRun();
      const ok = sim.assemble(sourceCode);
      ctx.showToast(ok ? `Assembled ${sim.instructions.length} instructions.` : 'Assembly errors found.');
      render();
    });

    container.querySelector('#sim-step').addEventListener('click', () => {
      stopRun();
      sim.step();
      render();
    });

    function startRun() {
      runTimer = setInterval(() => {
        const ok = sim.step();
        if (!ok || sim.halted) stopRun();
        render();
      }, speedMs);
    }

    container.querySelector('#sim-run').addEventListener('click', () => {
      if (runTimer) {
        stopRun();
        render();
      } else {
        if (sim.halted) sim.assemble(sourceCode);
        startRun();
        render();
      }
    });

    container.querySelector('#sim-reset').addEventListener('click', () => {
      stopRun();
      sim.assemble(sourceCode);
      render();
    });

    container.querySelectorAll('[data-sim-btn]').forEach(btn => {
      btn.addEventListener('click', () => {
        const bit = Number(btn.dataset.simBtn);
        sim.extButtonsA ^= (1 << bit);
        render();
      });
    });
  }

  return {
    render,
    loadPreset(presetKey) {
      stopRun();
      if (SIM_PRESETS[presetKey]) {
        currentPreset = presetKey;
        sourceCode = SIM_PRESETS[presetKey].code;
        sim.assemble(sourceCode);
      }
      render();
    }
  };
}
