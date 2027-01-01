// Interactive ATmega324P Peripheral Calculators & Code Generators (Timer, USART, ADC)

const PRESCALERS = [
  { n: 1, csBits: 0b001, label: '1 (CS=001)' },
  { n: 8, csBits: 0b010, label: '8 (CS=010)' },
  { n: 64, csBits: 0b011, label: '64 (CS=011)' },
  { n: 256, csBits: 0b100, label: '256 (CS=100)' },
  { n: 1024, csBits: 0b101, label: '1024 (CS=101)' }
];

function hex2(v) { return '0x' + (v & 0xFF).toString(16).toUpperCase().padStart(2, '0'); }
function bin8(v) { return '0b' + (v & 0xFF).toString(2).padStart(8, '0'); }
function escHtml(str) {
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function renderPeripherals(container, ctx) {
  let activeTab = 'timer';

  // Timer state
  let tFcpu = 8000000;
  let tUnit = 'timer0'; // timer0 (8-bit) | timer1 (16-bit)
  let tMode = 'ctc';    // normal | ctc | fastpwm
  let tTargetMs = 10;
  let tDuty = 50;
  let tPrescaler = 'auto';

  // USART state
  let uFcpu = 8000000;
  let uBaud = 9600;
  let uDouble = false;
  let uFrame = '8N1';
  let uRxInt = true;
  let uSampleChar = 'A';

  // ADC state
  let aFcpu = 8000000;
  let aRef = 'avcc'; // avcc | int256 | int11 | aref
  let aRefVolt = 5.0;
  let aChannel = 0;
  let aPrescaler = 64;
  let aAdlar = 0;
  let aVin = 2.5;

  function copyCode(text) {
    navigator.clipboard?.writeText(text).then(
      () => ctx.showToast('Copied code to clipboard!'),
      () => ctx.showToast('Copy ready — select and press Ctrl+C.')
    );
  }

  function render() {
    container.innerHTML = `
      <div class="subtabs" role="tablist">
        <button class="subtab ${activeTab === 'timer' ? 'active' : ''}" data-ptab="timer" role="tab">Timer0 / Timer1 &amp; PWM</button>
        <button class="subtab ${activeTab === 'usart' ? 'active' : ''}" data-ptab="usart" role="tab">USART0 Baud &amp; Frame</button>
        <button class="subtab ${activeTab === 'adc' ? 'active' : ''}" data-ptab="adc" role="tab">10-Bit ADC Configurator</button>
      </div>
      <div id="periph-body"></div>
    `;

    container.querySelectorAll('[data-ptab]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.ptab;
        render();
      });
    });

    const body = container.querySelector('#periph-body');
    if (activeTab === 'timer') renderTimer(body);
    else if (activeTab === 'usart') renderUsart(body);
    else renderAdc(body);
  }

  function renderTimer(body) {
    const is16 = tUnit === 'timer1';
    const maxCount = is16 ? 65535 : 255;
    const topPlus1 = maxCount + 1;
    const targetSec = Math.max(0.00001, tTargetMs / 1000);

    // Choose prescaler
    let chosen = PRESCALERS[2];
    if (tPrescaler === 'auto') {
      if (tMode === 'fastpwm') {
        const targetFreq = 1 / targetSec;
        chosen = PRESCALERS.reduce((best, p) => {
          const f = tFcpu / (p.n * topPlus1);
          const fBest = tFcpu / (best.n * topPlus1);
          return Math.abs(f - targetFreq) < Math.abs(fBest - targetFreq) ? p : best;
        }, PRESCALERS[0]);
      } else {
        const fit = PRESCALERS.find(p => (targetSec * tFcpu) / p.n <= topPlus1);
        chosen = fit || PRESCALERS[PRESCALERS.length - 1];
      }
    } else {
      chosen = PRESCALERS.find(p => p.n === Number(tPrescaler)) || PRESCALERS[2];
    }

    const tickFreq = tFcpu / chosen.n;
    const tickUs = 1e6 / tickFreq;
    let idealTicks = targetSec * tickFreq;
    let regLabel = '', regVal = 0, achievedMs = 0, errPct = 0, overflowWarn = false;
    let pwmFreqHz = 0;

    if (tMode === 'normal') {
      const ticks = Math.round(idealTicks);
      if (ticks > topPlus1 || ticks < 1) overflowWarn = true;
      const clampedTicks = Math.max(1, Math.min(topPlus1, ticks));
      regLabel = is16 ? 'TCNT1 Preload' : 'TCNT0 Preload';
      regVal = topPlus1 - clampedTicks;
      achievedMs = (clampedTicks / tickFreq) * 1000;
      errPct = ((achievedMs - tTargetMs) / tTargetMs) * 100;
    } else if (tMode === 'ctc') {
      const ocr = Math.round(idealTicks) - 1;
      if (ocr > maxCount || ocr < 0) overflowWarn = true;
      regLabel = is16 ? 'OCR1A (TOP)' : 'OCR0A (TOP)';
      regVal = Math.max(0, Math.min(maxCount, ocr));
      achievedMs = ((regVal + 1) / tickFreq) * 1000;
      errPct = ((achievedMs - tTargetMs) / tTargetMs) * 100;
    } else {
      // Fast PWM (8-bit for Timer0, 8-bit Fast PWM Mode 5 or 16-bit Mode 14 — use standard 8-bit TOP=255 for T0, 10-bit or 16-bit for T1)
      pwmFreqHz = tFcpu / (chosen.n * (is16 ? 1024 : 256));
      const pwmTop = is16 ? 1023 : 255;
      regLabel = is16 ? 'OCR1A (10-bit Fast PWM)' : 'OCR0A (8-bit Fast PWM)';
      regVal = Math.round((tDuty / 100) * pwmTop);
      achievedMs = 1000 / pwmFreqHz;
      errPct = 0;
    }

    // Register bit calculations
    let tccrA = 0, tccrB = chosen.csBits;
    if (!is16) {
      if (tMode === 'ctc') tccrA = 0b00000010; // WGM01=1
      else if (tMode === 'fastpwm') tccrA = 0b10000011; // COM0A1=1, WGM01=1, WGM00=1
    } else {
      if (tMode === 'ctc') tccrB |= 0b00001000; // WGM12=1
      else if (tMode === 'fastpwm') { tccrA = 0b10000011; tccrB |= 0b00001000; } // Mode 7: 10-bit Fast PWM
    }

    const asmCode = !is16
      ? `; ATmega324P Timer0 (${tMode.toUpperCase()}) @ ${(tFcpu / 1e6).toFixed(2)} MHz, N=${chosen.n}
        LDI R16, ${hex2(tccrA)}         ; TCCR0A (${bin8(tccrA)})
        OUT TCCR0A, R16
        LDI R16, ${hex2(tccrB)}         ; TCCR0B: Prescaler N=${chosen.n} (${bin8(tccrB)})
        OUT TCCR0B, R16
        LDI R16, ${regVal}              ; ${regLabel} = ${hex2(regVal)}
        OUT ${tMode === 'normal' ? 'TCNT0' : 'OCR0A'}, R16${tMode === 'fastpwm' ? '\n        SBI DDRB, 3             ; PB3 (OC0A) as PWM Output' : `\n        LDI R16, ${tMode === 'ctc' ? '0x02' : '0x01'}           ; Enable ${tMode === 'ctc' ? 'OCIE0A' : 'TOIE0'} interrupt\n        STS TIMSK0, R16         ; Extended I/O -> MUST use STS!\n        SEI`}`
      : `; ATmega324P Timer1 (${tMode.toUpperCase()}) @ ${(tFcpu / 1e6).toFixed(2)} MHz, N=${chosen.n}
        LDI R16, ${hex2(tccrA)}         ; TCCR1A (Extended I/O -> STS!)
        STS TCCR1A, R16
        LDI R16, ${hex2(tccrB)}         ; TCCR1B: Prescaler N=${chosen.n}
        STS TCCR1B, R16
        LDI R16, ${hex2((regVal >> 8) & 0xFF)}         ; Write HIGH byte FIRST!
        STS ${tMode === 'normal' ? 'TCNT1H' : 'OCR1AH'}, R16
        LDI R16, ${hex2(regVal & 0xFF)}         ; Write LOW byte SECOND!
        STS ${tMode === 'normal' ? 'TCNT1L' : 'OCR1AL'}, R16${tMode === 'fastpwm' ? '\n        SBI DDRD, 5             ; PD5 (OC1A) as PWM Output' : `\n        LDI R16, ${tMode === 'ctc' ? '0x02' : '0x01'}           ; Enable ${tMode === 'ctc' ? 'OCIE1A' : 'TOIE1'}\n        STS TIMSK1, R16\n        SEI`}`;

    const cCode = !is16
      ? `// Embedded C (avr-gcc) — ATmega324P Timer0 (${tMode.toUpperCase()})
#include <avr/io.h>
#include <avr/interrupt.h>

void timer0_init(void) {
    TCCR0A = ${hex2(tccrA)};  // ${bin8(tccrA)}
    TCCR0B = ${hex2(tccrB)};  // Prescaler N = ${chosen.n}
    ${tMode === 'normal' ? `TCNT0  = ${regVal};` : `OCR0A  = ${regVal};`}
    ${tMode === 'fastpwm' ? 'DDRB  |= (1 << PB3); // OC0A output pin' : `TIMSK0 = (1 << ${tMode === 'ctc' ? 'OCIE0A' : 'TOIE0'});\n    sei();`}
}`
      : `// Embedded C (avr-gcc) — ATmega324P Timer1 (${tMode.toUpperCase()})
#include <avr/io.h>
#include <avr/interrupt.h>

void timer1_init(void) {
    TCCR1A = ${hex2(tccrA)};
    TCCR1B = ${hex2(tccrB)};  // Prescaler N = ${chosen.n}
    ${tMode === 'normal' ? `TCNT1  = ${regVal};` : `OCR1A  = ${regVal};`}
    ${tMode === 'fastpwm' ? 'DDRD  |= (1 << PD5); // OC1A output pin' : `TIMSK1 = (1 << ${tMode === 'ctc' ? 'OCIE1A' : 'TOIE1'});\n    sei();`}
}`;

    // Build SVG Oscilloscope Waveform
    const dutyFrac = tMode === 'fastpwm' ? tDuty / 100 : 0.5;
    let wavePath = '';
    const periodPx = 140;
    for (let cy = 0; cy < 3; cy++) {
      const x0 = 20 + cy * periodPx;
      const xHi = x0 + Math.max(4, Math.round(periodPx * dutyFrac));
      const xEnd = x0 + periodPx;
      wavePath += `M ${x0} 72 L ${x0} 22 L ${xHi} 22 L ${xHi} 72 L ${xEnd} 72 `;
    }

    body.innerHTML = `
      <div class="grid-2">
        <div class="stack">
          <div class="card">
            <div class="card-header">
              <h3 class="card-title">Timer / Counter Parameters <span class="vi-term">(Cấu hình Bộ định thời)</span></h3>
              <span class="badge badge-blue">${is16 ? '16-bit (0–65535)' : '8-bit (0–255)'}</span>
            </div>
            <div class="grid-2" style="gap:12px;">
              <div class="field">
                <label for="t-fcpu">System Clock (F<sub>CPU</sub>)</label>
                <select id="t-fcpu">
                  <option value="1000000" ${tFcpu === 1000000 ? 'selected' : ''}>1 MHz</option>
                  <option value="8000000" ${tFcpu === 8000000 ? 'selected' : ''}>8 MHz (HCMUT Kit)</option>
                  <option value="11059200" ${tFcpu === 11059200 ? 'selected' : ''}>11.0592 MHz</option>
                  <option value="16000000" ${tFcpu === 16000000 ? 'selected' : ''}>16 MHz</option>
                </select>
              </div>
              <div class="field">
                <label for="t-unit">Timer Peripheral</label>
                <select id="t-unit">
                  <option value="timer0" ${tUnit === 'timer0' ? 'selected' : ''}>Timer0 (8-bit · OC0A=PB3)</option>
                  <option value="timer1" ${tUnit === 'timer1' ? 'selected' : ''}>Timer1 (16-bit · OC1A=PD5)</option>
                </select>
              </div>
              <div class="field">
                <label for="t-mode">Operating Mode</label>
                <select id="t-mode">
                  <option value="ctc" ${tMode === 'ctc' ? 'selected' : ''}>CTC (Clear Timer on Compare)</option>
                  <option value="normal" ${tMode === 'normal' ? 'selected' : ''}>Normal Overflow (Preload TCNT)</option>
                  <option value="fastpwm" ${tMode === 'fastpwm' ? 'selected' : ''}>Fast PWM (Non-Inverting)</option>
                </select>
              </div>
              <div class="field">
                <label for="t-presc">Prescaler (N)</label>
                <select id="t-presc">
                  <option value="auto" ${tPrescaler === 'auto' ? 'selected' : ''}>Auto Optimal (N=${chosen.n})</option>
                  ${PRESCALERS.map(p => `<option value="${p.n}" ${String(tPrescaler) === String(p.n) ? 'selected' : ''}>${p.label}</option>`).join('')}
                </select>
              </div>
              ${tMode !== 'fastpwm' ? `
                <div class="field" style="grid-column:span 2;">
                  <label for="t-ms">Target Delay / Period (ms): <strong>${tTargetMs} ms</strong></label>
                  <input id="t-ms" class="input" type="number" step="0.1" min="0.01" max="8000" value="${tTargetMs}" />
                </div>
              ` : `
                <div class="field" style="grid-column:span 2;">
                  <label for="t-duty">PWM Duty Cycle: <strong>${tDuty}%</strong></label>
                  <input id="t-duty" type="range" min="0" max="100" value="${tDuty}" />
                </div>
              `}
            </div>
          </div>

          <!-- Calculation Results -->
          <div class="card">
            <div class="card-header">
              <h3 class="card-title">Step-by-Step Exam Math</h3>
              ${overflowWarn ? '<span class="badge badge-red">Exceeds single-cycle range — use Timer1 or larger N!</span>' : '<span class="badge badge-green">Valid Single-Shot Fit</span>'}
            </div>
            <div class="grid-3" style="gap:10px; margin-bottom:12px;">
              <div class="stat-tile" style="padding:10px;">
                <div class="stat-label">${regLabel}</div>
                <div class="stat-value" style="font-size:18px;">${regVal}</div>
                <div class="stat-hint mono">${hex2(regVal > 255 ? regVal >> 8 : regVal)}${regVal > 255 ? ' / ' + hex2(regVal & 0xFF) : ''}</div>
              </div>
              <div class="stat-tile" style="padding:10px;">
                <div class="stat-label">${tMode === 'fastpwm' ? 'PWM Frequency' : 'Actual Delay'}</div>
                <div class="stat-value" style="font-size:18px; color:var(--green);">${tMode === 'fastpwm' ? `${pwmFreqHz.toFixed(1)} Hz` : `${achievedMs.toFixed(3)} ms`}</div>
                <div class="stat-hint">Tick = ${tickUs.toFixed(2)} µs</div>
              </div>
              <div class="stat-tile" style="padding:10px;">
                <div class="stat-label">Timing Error</div>
                <div class="stat-value" style="font-size:18px; color:${Math.abs(errPct) > 1 ? 'var(--amber)' : 'var(--accent)'};">${errPct.toFixed(2)}%</div>
                <div class="stat-hint">Prescaler N = ${chosen.n}</div>
              </div>
            </div>

            <div class="explanation-box mono" style="font-size:12px;">
              f<sub>tick</sub> = F<sub>CPU</sub> / N = ${(tFcpu / 1e6).toFixed(2)}MHz / ${chosen.n} = ${tickFreq.toFixed(1)} Hz (1 tick = ${tickUs.toFixed(2)} µs)<br/>
              ${tMode === 'ctc'
                ? `OCR = (T × f<sub>tick</sub>) − 1 = (${targetSec.toFixed(5)} × ${tickFreq.toFixed(1)}) − 1 = <strong>${regVal}</strong>`
                : tMode === 'normal'
                  ? `TCNT = ${topPlus1} − (T × f<sub>tick</sub>) = ${topPlus1} − ${Math.round(idealTicks)} = <strong>${regVal}</strong>`
                  : `f<sub>PWM</sub> = F<sub>CPU</sub> / (N × ${is16 ? 1024 : 256}) = <strong>${pwmFreqHz.toFixed(2)} Hz</strong> · OCR = ${tDuty}% × ${is16 ? 1023 : 255} = <strong>${regVal}</strong>`}
            </div>
          </div>
        </div>

        <!-- Right: Oscilloscope + Generated Code -->
        <div class="stack">
          <div class="card">
            <div class="card-header" style="margin-bottom:8px;">
              <h3 class="card-title">Oscilloscope Output Preview (${is16 ? 'OC1A / PD5' : 'OC0A / PB3'})</h3>
              <span class="badge badge-amber">${tMode === 'fastpwm' ? `Duty ${tDuty}%` : 'Toggle on Match'}</span>
            </div>
            <div class="scope-box">
              <svg viewBox="0 0 460 95" width="100%" height="95" aria-label="Timer output waveform">
                <line x1="15" y1="22" x2="445" y2="22" stroke="#1e293b" stroke-dasharray="4 4" />
                <line x1="15" y1="72" x2="445" y2="72" stroke="#1e293b" stroke-dasharray="4 4" />
                <text x="4" y="25" fill="#64748b" font-size="9" font-family="monospace">5V</text>
                <text x="4" y="75" fill="#64748b" font-size="9" font-family="monospace">0V</text>
                <path d="${wavePath}" fill="none" stroke="#22c55e" stroke-width="2.4" stroke-linejoin="round" />
                <text x="20" y="90" fill="#94a3b8" font-size="10" font-family="monospace">T = ${achievedMs.toFixed(3)} ms · N=${chosen.n} · ${regLabel}=${regVal}</text>
              </svg>
            </div>
          </div>

          <div class="card">
            <div class="card-header" style="margin-bottom:8px;">
              <h3 class="card-title">AVR Assembly Code (ATmega324P)</h3>
              <button class="btn btn-sm" id="copy-t-asm" type="button">Copy ASM</button>
            </div>
            <pre class="code-block">${escHtml(asmCode)}</pre>
          </div>

          <div class="card">
            <div class="card-header" style="margin-bottom:8px;">
              <h3 class="card-title">Embedded C Code (avr-gcc)</h3>
              <button class="btn btn-sm" id="copy-t-c" type="button">Copy C</button>
            </div>
            <pre class="code-block">${escHtml(cCode)}</pre>
          </div>
        </div>
      </div>
    `;

    body.querySelector('#t-fcpu').addEventListener('change', e => { tFcpu = Number(e.target.value); renderTimer(body); });
    body.querySelector('#t-unit').addEventListener('change', e => { tUnit = e.target.value; renderTimer(body); });
    body.querySelector('#t-mode').addEventListener('change', e => { tMode = e.target.value; renderTimer(body); });
    body.querySelector('#t-presc').addEventListener('change', e => { tPrescaler = e.target.value; renderTimer(body); });
    body.querySelector('#t-ms')?.addEventListener('change', e => { tTargetMs = Math.max(0.01, Number(e.target.value) || 1); renderTimer(body); });
    body.querySelector('#t-duty')?.addEventListener('input', e => { tDuty = Number(e.target.value); renderTimer(body); });
    body.querySelector('#copy-t-asm').addEventListener('click', () => copyCode(asmCode));
    body.querySelector('#copy-t-c').addEventListener('click', () => copyCode(cCode));
  }

  function renderUsart(body) {
    const div = uDouble ? 8 : 16;
    const ubrr = Math.max(0, Math.round(uFcpu / (div * uBaud) - 1));
    const actualBaud = uFcpu / (div * (ubrr + 1));
    const errPct = ((actualBaud - uBaud) / uBaud) * 100;
    const badErr = Math.abs(errPct) > 2.0;

    // Frame bits
    const dataBits = uFrame.startsWith('7') ? 7 : 8;
    const parity = uFrame[1]; // N, E, O
    const stopBits = Number(uFrame[2]);

    const ucsr0a = uDouble ? 0x02 : 0x00;
    const ucsr0b = 0x18 | (uRxInt ? 0x80 : 0x00); // RXEN0(4) | TXEN0(3) | RXCIE0(7)
    let ucsr0c = (dataBits === 8 ? 0x06 : 0x04);  // UCSZ01:0
    if (parity === 'E') ucsr0c |= 0x20;
    if (parity === 'O') ucsr0c |= 0x30;
    if (stopBits === 2) ucsr0c |= 0x08;

    // Build live Serial Frame bits for uSampleChar (LSB first!)
    const ch = (uSampleChar && uSampleChar.length > 0) ? uSampleChar[0] : 'A';
    const code = ch.charCodeAt(0) & ((1 << dataBits) - 1);
    const frameBits = [{ lbl: 'IDLE', v: 1, col: '#64748b' }, { lbl: 'START', v: 0, col: '#f43f5e' }];
    let ones = 0;
    for (let i = 0; i < dataBits; i++) {
      const bit = (code >> i) & 1;
      ones += bit;
      frameBits.push({ lbl: `D${i}`, v: bit, col: '#38bdf8' });
    }
    if (parity !== 'N') {
      const pBit = parity === 'E' ? (ones % 2) : ((ones + 1) % 2);
      frameBits.push({ lbl: `P(${parity})`, v: pBit, col: '#a78bfa' });
    }
    for (let s = 0; s < stopBits; s++) frameBits.push({ lbl: `STOP${s + 1}`, v: 1, col: '#22c55e' });

    const bw = 38;
    const svgW = frameBits.length * bw + 20;
    let wavePts = '';
    frameBits.forEach((b, idx) => {
      const x1 = 10 + idx * bw;
      const x2 = x1 + bw;
      const y = b.v ? 24 : 68;
      if (idx === 0) wavePts += `M ${x1} ${y} L ${x2} ${y} `;
      else wavePts += `L ${x1} ${y} L ${x2} ${y} `;
    });

    const asmCode = `; ATmega324P USART0 Init (${uBaud} bps, ${uFrame}, U2X0=${uDouble ? 1 : 0})
; NOTE: USART0 registers are in Extended I/O (0xC0–0xC6) -> MUST use LDS/STS!
        LDI R16, ${hex2(ubrr >> 8)}           ; UBRR0H = ${(ubrr >> 8)}
        STS UBRR0H, R16
        LDI R16, ${hex2(ubrr & 0xFF)}           ; UBRR0L = ${ubrr & 0xFF} (UBRR0 = ${ubrr})
        STS UBRR0L, R16
        LDI R16, ${hex2(ucsr0a)}           ; UCSR0A (${uDouble ? 'U2X0=1 Double Speed' : 'Normal Speed'})
        STS UCSR0A, R16
        LDI R16, ${hex2(ucsr0b)}           ; UCSR0B: TXEN0 + RXEN0${uRxInt ? ' + RXCIE0' : ''}
        STS UCSR0B, R16
        LDI R16, ${hex2(ucsr0c)}           ; UCSR0C: Asynchronous ${uFrame}
        STS UCSR0C, R16

; Transmit byte in R17 (Polling UDRE0)
USART_TX:
        LDS R16, UCSR0A
        SBRS R16, 5             ; Skip if UDRE0 (bit 5) == 1
        RJMP USART_TX
        STS UDR0, R17
        RET`;

    const cCode = `// Embedded C (avr-gcc) — ATmega324P USART0 (${uBaud} bps, ${uFrame})
#include <avr/io.h>

void usart0_init(void) {
    UBRR0H = ${hex2(ubrr >> 8)};
    UBRR0L = ${hex2(ubrr & 0xFF)};  // UBRR0 = ${ubrr} (err ${errPct.toFixed(2)}%)
    UCSR0A = ${hex2(ucsr0a)};
    UCSR0B = ${hex2(ucsr0b)};  // RXEN0 | TXEN0${uRxInt ? ' | RXCIE0' : ''}
    UCSR0C = ${hex2(ucsr0c)};  // Async ${uFrame}
}

void usart0_tx(uint8_t data) {
    while (!(UCSR0A & (1 << UDRE0)));
    UDR0 = data;
}`;

    body.innerHTML = `
      <div class="grid-2">
        <div class="stack">
          <div class="card">
            <div class="card-header">
              <h3 class="card-title">USART0 Configuration <span class="vi-term">(Truyền nối tiếp UART)</span></h3>
              <span class="badge ${badErr ? 'badge-red' : 'badge-green'}">Error: ${errPct >= 0 ? '+' : ''}${errPct.toFixed(2)}%</span>
            </div>
            <div class="grid-2" style="gap:12px;">
              <div class="field">
                <label for="u-fcpu">System Clock (F<sub>CPU</sub>)</label>
                <select id="u-fcpu">
                  <option value="1000000" ${uFcpu === 1000000 ? 'selected' : ''}>1 MHz</option>
                  <option value="8000000" ${uFcpu === 8000000 ? 'selected' : ''}>8 MHz (HCMUT Kit)</option>
                  <option value="11059200" ${uFcpu === 11059200 ? 'selected' : ''}>11.0592 MHz (0% Error Crystal)</option>
                  <option value="16000000" ${uFcpu === 16000000 ? 'selected' : ''}>16 MHz</option>
                </select>
              </div>
              <div class="field">
                <label for="u-baud">Target Baud Rate</label>
                <select id="u-baud">
                  ${[2400, 4800, 9600, 19200, 38400, 57600, 115200].map(b =>
                    `<option value="${b}" ${uBaud === b ? 'selected' : ''}>${b} bps</option>`
                  ).join('')}
                </select>
              </div>
              <div class="field">
                <label for="u-frame">Frame Format</label>
                <select id="u-frame">
                  ${['8N1', '8E1', '8O1', '8N2', '7E1'].map(f =>
                    `<option value="${f}" ${uFrame === f ? 'selected' : ''}>${f}</option>`
                  ).join('')}
                </select>
              </div>
              <div class="field">
                <label for="u-char">Sample ASCII Char (for Frame)</label>
                <input id="u-char" class="input mono" maxlength="1" value="${ch}" />
              </div>
            </div>
            <div style="display:flex; gap:16px; margin-top:12px; flex-wrap:wrap;">
              <label style="display:flex; align-items:center; gap:6px; cursor:pointer;">
                <input type="checkbox" id="u-double" ${uDouble ? 'checked' : ''} />
                <span>Double Speed (<code>U2X0 = 1</code>, divisor 8)</span>
              </label>
              <label style="display:flex; align-items:center; gap:6px; cursor:pointer;">
                <input type="checkbox" id="u-rxint" ${uRxInt ? 'checked' : ''} />
                <span>Enable RX Interrupt (<code>RXCIE0 = 1</code>)</span>
              </label>
            </div>
          </div>

          <div class="card">
            <h3 class="card-title" style="margin-bottom:10px;">Baud Rate Formula &amp; Register Values</h3>
            <div class="grid-3" style="gap:10px; margin-bottom:12px;">
              <div class="stat-tile" style="padding:10px;">
                <div class="stat-label">UBRR0 Value</div>
                <div class="stat-value" style="font-size:18px;">${ubrr}</div>
                <div class="stat-hint mono">H:${hex2(ubrr >> 8)} L:${hex2(ubrr & 0xFF)}</div>
              </div>
              <div class="stat-tile" style="padding:10px;">
                <div class="stat-label">Actual Baud</div>
                <div class="stat-value" style="font-size:18px; color:var(--green);">${Math.round(actualBaud)}</div>
                <div class="stat-hint">bps achieved</div>
              </div>
              <div class="stat-tile" style="padding:10px;">
                <div class="stat-label">Baud Error</div>
                <div class="stat-value" style="font-size:18px; color:${badErr ? 'var(--red)' : 'var(--accent)'};">${errPct.toFixed(2)}%</div>
                <div class="stat-hint">${badErr ? 'Exceeds ±2% spec!' : 'Within ±2% safe spec'}</div>
              </div>
            </div>
            <div class="explanation-box mono" style="font-size:12px;">
              UBRR0 = round(F<sub>CPU</sub> / (${div} × Baud) − 1) = round(${uFcpu} / (${div} × ${uBaud}) − 1) = <strong>${ubrr}</strong><br/>
              UCSR0B = ${hex2(ucsr0b)} (${bin8(ucsr0b)}) · UCSR0C = ${hex2(ucsr0c)} (${bin8(ucsr0c)})
            </div>
          </div>
        </div>

        <div class="stack">
          <div class="card">
            <div class="card-header" style="margin-bottom:8px;">
              <h3 class="card-title">Live UART Frame: '${ch}' (${hex2(code)} = ${bin8(code)})</h3>
              <span class="badge badge-blue">LSB Sent First (D0 → D${dataBits - 1})</span>
            </div>
            <div class="scope-box">
              <svg viewBox="0 0 ${svgW} 102" width="100%" height="102" aria-label="UART serial frame waveform">
                ${frameBits.map((b, idx) => {
                  const x = 10 + idx * bw;
                  return `
                    <rect x="${x}" y="12" width="${bw}" height="68" fill="${b.col}" opacity="0.08" stroke="#1e293b" />
                    <text x="${x + bw / 2}" y="94" text-anchor="middle" fill="${b.col}" font-size="9.5" font-weight="700" font-family="monospace">${b.lbl}</text>
                    <text x="${x + bw / 2}" y="${b.v ? 44 : 58}" text-anchor="middle" fill="#e2e8f0" font-size="11" font-weight="700" font-family="monospace">${b.v}</text>
                  `;
                }).join('')}
                <path d="${wavePts}" fill="none" stroke="#38bdf8" stroke-width="2.5" />
              </svg>
            </div>
          </div>

          <div class="card">
            <div class="card-header" style="margin-bottom:8px;">
              <h3 class="card-title">AVR Assembly Code (USART0)</h3>
              <button class="btn btn-sm" id="copy-u-asm" type="button">Copy ASM</button>
            </div>
            <pre class="code-block">${escHtml(asmCode)}</pre>
          </div>

          <div class="card">
            <div class="card-header" style="margin-bottom:8px;">
              <h3 class="card-title">Embedded C Code (USART0)</h3>
              <button class="btn btn-sm" id="copy-u-c" type="button">Copy C</button>
            </div>
            <pre class="code-block">${escHtml(cCode)}</pre>
          </div>
        </div>
      </div>
    `;

    body.querySelector('#u-fcpu').addEventListener('change', e => { uFcpu = Number(e.target.value); renderUsart(body); });
    body.querySelector('#u-baud').addEventListener('change', e => { uBaud = Number(e.target.value); renderUsart(body); });
    body.querySelector('#u-frame').addEventListener('change', e => { uFrame = e.target.value; renderUsart(body); });
    body.querySelector('#u-char').addEventListener('input', e => { uSampleChar = e.target.value || 'A'; renderUsart(body); });
    body.querySelector('#u-double').addEventListener('change', e => { uDouble = e.target.checked; renderUsart(body); });
    body.querySelector('#u-rxint').addEventListener('change', e => { uRxInt = e.target.checked; renderUsart(body); });
    body.querySelector('#copy-u-asm').addEventListener('click', () => copyCode(asmCode));
    body.querySelector('#copy-u-c').addEventListener('click', () => copyCode(cCode));
  }

  function renderAdc(body) {
    const refMap = {
      aref: { refs: 0b00, v: 5.0, name: 'External AREF' },
      avcc: { refs: 0b01, v: 5.0, name: 'AVCC (+5.0V)' },
      int11: { refs: 0b10, v: 1.1, name: 'Internal 1.1V' },
      int256: { refs: 0b11, v: 2.56, name: 'Internal 2.56V' }
    };
    const rInfo = refMap[aRef];
    aRefVolt = rInfo.v;
    if (aVin > aRefVolt) aVin = aRefVolt;

    const adcClkKhz = (aFcpu / aPrescaler) / 1000;
    const clkValid = adcClkKhz >= 50 && adcClkKhz <= 200;

    const adcVal = Math.min(1023, Math.floor((aVin * 1024) / aRefVolt));
    const stepMv = (aRefVolt * 1000) / 1024;

    const adpsMap = { 2: 0b001, 4: 0b010, 8: 0b011, 16: 0b100, 32: 0b101, 64: 0b110, 128: 0b111 };
    const admux = (rInfo.refs << 6) | (aAdlar << 5) | (aChannel & 0x07);
    const adcsra = 0b10000000 | adpsMap[aPrescaler]; // ADEN=1 + ADPS

    const adch = aAdlar ? ((adcVal >> 2) & 0xFF) : ((adcVal >> 8) & 0x03);
    const adcl = aAdlar ? ((adcVal & 0x03) << 6) : (adcVal & 0xFF);

    const asmCode = `; ATmega324P 10-bit ADC (Channel ADC${aChannel}, ${rInfo.name}, ADLAR=${aAdlar})
        LDI R16, ${hex2(admux)}         ; ADMUX = ${bin8(admux)}
        STS ADMUX, R16
        LDI R16, ${hex2(adcsra)}         ; ADCSRA: ADEN=1, Prescaler=${aPrescaler} (${adcClkKhz.toFixed(1)} kHz)
        STS ADCSRA, R16

ADC_READ:
        LDS R16, ADCSRA
        ORI R16, (1<<6)         ; Set ADSC = 1 to start conversion
        STS ADCSRA, R16
WAIT_ADC:
        LDS R16, ADCSRA
        SBRC R16, 6             ; Wait until ADSC clears to 0
        RJMP WAIT_ADC
        LDS R18, ADCL           ; MUST read ADCL FIRST!
        LDS R19, ADCH           ; Read ADCH SECOND!
        RET`;

    const cCode = `// Embedded C (avr-gcc) — ATmega324P 10-bit ADC Read
#include <avr/io.h>

void adc_init(void) {
    ADMUX  = ${hex2(admux)};  // ${rInfo.name}, ADLAR=${aAdlar}, ADC${aChannel}
    ADCSRA = ${hex2(adcsra)};  // ADEN=1, Prescaler=${aPrescaler} (f_ADC=${adcClkKhz.toFixed(1)} kHz)
}

uint16_t adc_read(void) {
    ADCSRA |= (1 << ADSC);              // Start conversion
    while (ADCSRA & (1 << ADSC));       // Wait until done
    return ${aAdlar ? 'ADCH; // 8-bit Left-Adjusted result' : 'ADC; // 10-bit Right-Adjusted (ADCL then ADCH)'}
}`;

    body.innerHTML = `
      <div class="grid-2">
        <div class="stack">
          <div class="card">
            <div class="card-header">
              <h3 class="card-title">10-Bit ADC Configurator <span class="vi-term">(Bộ chuyển đổi tương tự → số)</span></h3>
              <span class="badge ${clkValid ? 'badge-green' : 'badge-red'}">f<sub>ADC</sub> = ${adcClkKhz.toFixed(1)} kHz ${clkValid ? '(Valid 50–200 kHz)' : '(Out of 50–200 kHz spec!)'}</span>
            </div>
            <div class="grid-2" style="gap:12px;">
              <div class="field">
                <label for="a-fcpu">F<sub>CPU</sub></label>
                <select id="a-fcpu">
                  <option value="1000000" ${aFcpu === 1000000 ? 'selected' : ''}>1 MHz</option>
                  <option value="8000000" ${aFcpu === 8000000 ? 'selected' : ''}>8 MHz (HCMUT Kit)</option>
                  <option value="16000000" ${aFcpu === 16000000 ? 'selected' : ''}>16 MHz</option>
                </select>
              </div>
              <div class="field">
                <label for="a-presc">ADC Prescaler (ADPS2:0)</label>
                <select id="a-presc">
                  ${[2, 4, 8, 16, 32, 64, 128].map(p =>
                    `<option value="${p}" ${aPrescaler === p ? 'selected' : ''}>÷${p} (${((aFcpu / p) / 1000).toFixed(1)} kHz)</option>`
                  ).join('')}
                </select>
              </div>
              <div class="field">
                <label for="a-ref">Reference Voltage (REFS1:0)</label>
                <select id="a-ref">
                  <option value="avcc" ${aRef === 'avcc' ? 'selected' : ''}>AVCC (+5.0V) — REFS=01</option>
                  <option value="int256" ${aRef === 'int256' ? 'selected' : ''}>Internal 2.56V — REFS=11</option>
                  <option value="int11" ${aRef === 'int11' ? 'selected' : ''}>Internal 1.1V — REFS=10</option>
                  <option value="aref" ${aRef === 'aref' ? 'selected' : ''}>External AREF (5.0V) — REFS=00</option>
                </select>
              </div>
              <div class="field">
                <label for="a-ch">Analog Channel (Port A)</label>
                <select id="a-ch">
                  ${[0,1,2,3,4,5,6,7].map(c => `<option value="${c}" ${aChannel === c ? 'selected' : ''}>ADC${c} (PA${c})</option>`).join('')}
                </select>
              </div>
              <div class="field" style="grid-column:span 2;">
                <label for="a-adlar">Result Alignment (ADLAR Bit)</label>
                <select id="a-adlar">
                  <option value="0" ${aAdlar === 0 ? 'selected' : ''}>ADLAR = 0 (Right-Adjusted — Full 10-bit: ADCH[1:0] + ADCL[7:0])</option>
                  <option value="1" ${aAdlar === 1 ? 'selected' : ''}>ADLAR = 1 (Left-Adjusted — Fast 8-bit read from ADCH[7:0])</option>
                </select>
              </div>
              <div class="field" style="grid-column:span 2;">
                <label for="a-vin">Simulated Analog Input V<sub>in</sub> on PA${aChannel}: <strong style="color:var(--accent);">${aVin.toFixed(2)} V</strong> (0 → ${aRefVolt}V)</label>
                <input id="a-vin" type="range" min="0" max="${aRefVolt}" step="0.01" value="${aVin}" />
              </div>
            </div>
          </div>

          <div class="card">
            <h3 class="card-title" style="margin-bottom:10px;">Live Conversion Result &amp; Register Layout</h3>
            <div class="grid-3" style="gap:10px; margin-bottom:12px;">
              <div class="stat-tile" style="padding:10px;">
                <div class="stat-label">10-Bit ADC Code</div>
                <div class="stat-value" style="font-size:19px;">${adcVal}</div>
                <div class="stat-hint mono">0x${adcVal.toString(16).toUpperCase().padStart(3, '0')}</div>
              </div>
              <div class="stat-tile" style="padding:10px;">
                <div class="stat-label">ADCH : ADCL</div>
                <div class="stat-value" style="font-size:17px; color:var(--green);">${hex2(adch)} : ${hex2(adcl)}</div>
                <div class="stat-hint">${aAdlar ? 'Left-Adjusted' : 'Right-Adjusted'}</div>
              </div>
              <div class="stat-tile" style="padding:10px;">
                <div class="stat-label">Step Size (1 LSB)</div>
                <div class="stat-value" style="font-size:17px; color:var(--amber);">${stepMv.toFixed(2)} mV</div>
                <div class="stat-hint">V<sub>ref</sub> / 1024</div>
              </div>
            </div>
            <div class="explanation-box mono" style="font-size:12px;">
              ADC = floor(V<sub>in</sub> × 1024 / V<sub>ref</sub>) = floor(${aVin.toFixed(2)} × 1024 / ${aRefVolt}) = <strong>${adcVal}</strong><br/>
              ADCH = ${bin8(adch)} (${hex2(adch)}) &nbsp;|&nbsp; ADCL = ${bin8(adcl)} (${hex2(adcl)})<br/>
              ADMUX = ${hex2(admux)} (${bin8(admux)}) &nbsp;|&nbsp; ADCSRA = ${hex2(adcsra)} (${bin8(adcsra)})
            </div>
          </div>
        </div>

        <div class="stack">
          <div class="card">
            <div class="card-header" style="margin-bottom:8px;">
              <h3 class="card-title">AVR Assembly Code (ADC)</h3>
              <button class="btn btn-sm" id="copy-a-asm" type="button">Copy ASM</button>
            </div>
            <pre class="code-block">${escHtml(asmCode)}</pre>
          </div>
          <div class="card">
            <div class="card-header" style="margin-bottom:8px;">
              <h3 class="card-title">Embedded C Code (ADC)</h3>
              <button class="btn btn-sm" id="copy-a-c" type="button">Copy C</button>
            </div>
            <pre class="code-block">${escHtml(cCode)}</pre>
          </div>
        </div>
      </div>
    `;

    body.querySelector('#a-fcpu').addEventListener('change', e => { aFcpu = Number(e.target.value); renderAdc(body); });
    body.querySelector('#a-presc').addEventListener('change', e => { aPrescaler = Number(e.target.value); renderAdc(body); });
    body.querySelector('#a-ref').addEventListener('change', e => { aRef = e.target.value; renderAdc(body); });
    body.querySelector('#a-ch').addEventListener('change', e => { aChannel = Number(e.target.value); renderAdc(body); });
    body.querySelector('#a-adlar').addEventListener('change', e => { aAdlar = Number(e.target.value); renderAdc(body); });
    body.querySelector('#a-vin').addEventListener('input', e => { aVin = Number(e.target.value); renderAdc(body); });
    body.querySelector('#copy-a-asm').addEventListener('click', () => copyCode(asmCode));
    body.querySelector('#copy-a-c').addEventListener('click', () => copyCode(cCode));
  }

  render();
}
