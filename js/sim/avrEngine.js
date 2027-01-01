// Client-side AVR ATmega324P Assembly Assembler & Cycle-Accurate Core Simulator

export const IO_REGS = {
  PINA: 0x00, DDRA: 0x01, PORTA: 0x02,
  PINB: 0x03, DDRB: 0x04, PORTB: 0x05,
  PINC: 0x06, DDRC: 0x07, PORTC: 0x08,
  PIND: 0x09, DDRD: 0x0A, PORTD: 0x0B,
  TIFR0: 0x15, TIFR1: 0x16, TIFR2: 0x17,
  TCCR0A: 0x24, TCCR0B: 0x25, TCNT0: 0x26, OCR0A: 0x27, OCR0B: 0x28,
  SPL: 0x3D, SPH: 0x3E, SREG: 0x3F
};

export const EXT_REGS = {
  TIMSK0: 0x6E, TIMSK1: 0x6F, TIMSK2: 0x70,
  ADCL: 0x78, ADCH: 0x79, ADCSRA: 0x7A, ADCSRB: 0x7B, ADMUX: 0x7C,
  TCCR1A: 0x80, TCCR1B: 0x81, TCNT1L: 0x84, TCNT1H: 0x85, OCR1AL: 0x88, OCR1AH: 0x89,
  UCSR0A: 0xC0, UCSR0B: 0xC1, UCSR0C: 0xC2, UBRR0L: 0xC4, UBRR0H: 0xC5, UDR0: 0xC6
};

export const SIM_PRESETS = {
  'blink-shift': {
    name: 'Lab 1: Running LED Shift (PORTB)',
    desc: 'Configures PORTB as output and shifts a lit LED across PB0→PB7 using LSL and carry detection.',
    code: `; HCMUT Lab 1 — Running LED on PORTB (ATmega324P)
        LDI R16, 0xFF
        OUT DDRB, R16       ; Set all 8 pins of PORTB as OUTPUT
        LDI R17, 0x01       ; Start with PB0 = 1 (0b00000001)
LOOP:
        OUT PORTB, R17      ; Drive LEDs on PORTB
        LSL R17             ; Shift left: PB0 -> PB1 -> ... -> PB7
        BRNE LOOP           ; If R17 != 0, keep shifting
        LDI R17, 0x01       ; Wrap around back to PB0
        RJMP LOOP`
  },
  'button-led': {
    name: 'Lab 1: Poll Buttons (PINA) → LEDs (PORTB)',
    desc: 'Reads live switches on PINA (toggle the PINA buttons below!) and mirrors/inverts them onto PORTB LEDs.',
    code: `; HCMUT Lab 1 — Read Push-Buttons on PINA, Drive LEDs on PORTB
        LDI R16, 0x00
        OUT DDRA, R16       ; PORTA = Input
        LDI R16, 0xFF
        OUT PORTA, R16      ; Enable internal pull-ups on PORTA
        OUT DDRB, R16       ; PORTB = Output (LEDs)
MAIN:
        IN  R18, PINA       ; Read physical pin states of PORTA
        COM R18             ; Invert (pressed active-low button -> LED ON)
        OUT PORTB, R18      ; Output to PORTB LEDs
        RJMP MAIN`
  },
  'delay-loop': {
    name: 'Midterm Classic: Exact Delay Loop & Cycle Count',
    desc: 'Classic HCMUT exam question: step or run to measure exact total CPU cycles & microseconds at 8 MHz.',
    code: `; HCMUT Midterm Classic — Nested Software Delay Loop
; Watch the Cycle Counter & Time (µs) at 8 MHz!
        LDI R16, 0xFF
        OUT DDRB, R16
        LDI R17, 0x55       ; Alternating LED pattern 0b01010101
START:
        OUT PORTB, R17
        RCALL DELAY_SHORT   ; Call delay subroutine (3 cycles)
        COM R17             ; Toggle LEDs (0x55 <-> 0xAA)
        RJMP START

DELAY_SHORT:                ; Inner loop = 3*N - 1 cycles
        LDI R20, 4          ; Outer count = 4 (1 cycle)
D_OUT:
        LDI R21, 10         ; Inner count = 10 (1 cycle)
D_IN:
        DEC R21             ; 1 cycle
        BRNE D_IN           ; 2 cycles taken, 1 cycle not taken
        DEC R20             ; 1 cycle
        BRNE D_OUT          ; 2 cycles taken, 1 cycle not taken
        RET                 ; 4 cycles`
  },
  'sram-array': {
    name: 'Midterm Classic: Array Sum via X/Y Pointer (SRAM)',
    desc: 'Stores 5 bytes into SRAM starting at 0x0100 using ST X+, then sums them into R18 using LD Y+.',
    code: `; HCMUT Midterm — Indirect Addressing with X & Y Pointers
; Stores [10, 20, 30, 40, 50] at SRAM 0x0100..0x0104, sums into R18 (150 = 0x96)
        LDI R26, 0x00       ; XL = 0x00
        LDI R27, 0x01       ; XH = 0x01 -> X = 0x0100
        LDI R16, 10
        LDI R17, 5          ; Store 5 elements
FILL:
        ST  X+, R16         ; [X] = R16, X++
        LDI R19, 10
        ADD R16, R19        ; Next value += 10
        DEC R17
        BRNE FILL

        ; Now sum 5 bytes using Y pointer (R29:R28)
        LDI R28, 0x00       ; YL = 0x00
        LDI R29, 0x01       ; YH = 0x01 -> Y = 0x0100
        CLR R18             ; R18 = sum = 0
        LDI R17, 5          ; Counter = 5
SUM_LOOP:
        LD  R20, Y+         ; R20 = [Y], Y++
        ADD R18, R20        ; sum += R20
        DEC R17
        BRNE SUM_LOOP

        STS 0x0105, R18     ; Store final sum (0x96 = 150) at SRAM 0x0105
        OUT DDRB, R18
        OUT PORTB, R18      ; Show binary sum on PORTB LEDs
DONE:
        RJMP DONE`
  },
  'seven-seg': {
    name: 'Lab 2: 7-Segment Counter 0–9 (PORTC)',
    desc: 'Loads Common-Cathode 7-segment codes into SRAM and cycles digits 0 through 9 on the live PORTC 7-Segment display!',
    code: `; HCMUT Lab 2 — 7-Segment Display Counter (0 -> 9 on PORTC)
; Common Cathode bit mapping: bit0=a, bit1=b, ..., bit6=g
        LDI R16, 0xFF
        OUT DDRC, R16       ; PORTC drives the 7-Segment Display
        OUT DDRB, R16       ; PORTB shows current digit in BCD

        ; Store 7-seg lookup table at SRAM 0x0100..0x0109
        LDI R30, 0x00       ; ZL
        LDI R31, 0x01       ; ZH (Z = 0x0100)
        LDI R16, 0x3F       ; '0'
        ST  Z+, R16
        LDI R16, 0x06       ; '1'
        ST  Z+, R16
        LDI R16, 0x5B       ; '2'
        ST  Z+, R16
        LDI R16, 0x4F       ; '3'
        ST  Z+, R16
        LDI R16, 0x66       ; '4'
        ST  Z+, R16
        LDI R16, 0x6D       ; '5'
        ST  Z+, R16
        LDI R16, 0x7D       ; '6'
        ST  Z+, R16
        LDI R16, 0x07       ; '7'
        ST  Z+, R16
        LDI R16, 0x7F       ; '8'
        ST  Z+, R16
        LDI R16, 0x6F       ; '9'
        ST  Z+, R16

RESET_CNT:
        LDI R30, 0x00
        LDI R31, 0x01       ; Point Z back to digit '0'
        CLR R17             ; Digit index 0..9
NEXT_DIGIT:
        LD  R18, Z+         ; Fetch 7-seg pattern from SRAM
        OUT PORTC, R18      ; Light up 7-Segment LED!
        OUT PORTB, R17      ; Show BCD count on PORTB LEDs
        INC R17
        CPI R17, 10
        BRNE NEXT_DIGIT
        RJMP RESET_CNT`
  },
  'stack-sub': {
    name: 'Stack & Subroutine Trace (PUSH/POP/RCALL)',
    desc: 'Initializes Stack Pointer (RAMEND = 0x08FF), pushes registers, calls a subroutine, and inspects SP changes.',
    code: `; HCMUT Exam — Stack Pointer (SP) & Subroutine Trace
        LDI R16, HIGH(RAMEND)
        OUT SPH, R16
        LDI R16, LOW(RAMEND)
        OUT SPL, R16        ; SP = 0x08FF

        LDI R16, 0xAA
        LDI R17, 0x15
        PUSH R16            ; [0x08FF] = 0xAA, SP -> 0x08FE
        RCALL ADD_DOUBLE    ; Pushes return PC, SP -> 0x08FC
        POP R19             ; Pops 0xAA into R19, SP -> 0x08FF
        OUT DDRB, R16
        OUT PORTB, R16
HALT:
        RJMP HALT

ADD_DOUBLE:
        ADD R16, R17        ; R16 = 0xAA + 0x15 = 0xBF
        LSL R17             ; R17 = 0x2A
        RET                 ; Pops return PC, SP -> 0x08FE`
  }
};

export class AvrSimulator {
  constructor() {
    this.resetState();
    this.instructions = [];
    this.labels = {};
    this.defs = {};
    this.equs = {};
    this.lineToPc = new Map();
    this.errors = [];
  }

  resetState() {
    // 2304 bytes of unified Data Space: 0x0000..0x08FF
    // 0x00..0x1F: R0..R31
    // 0x20..0x5F: Standard I/O (mapped from IO addr 0x00..0x3F)
    // 0x60..0xFF: Extended I/O
    // 0x0100..0x08FF: 2 KB SRAM
    this.mem = new Uint8Array(0x0900);
    // Default SP = RAMEND (0x08FF) like modern AVR hardware reset
    this.mem[0x20 + IO_REGS.SPL] = 0xFF;
    this.mem[0x20 + IO_REGS.SPH] = 0x08;
    // External button inputs (bit=1 means external button pressed to GND)
    this.extButtonsA = 0x00;
    this.pc = 0;
    this.cycles = 0;
    this.steps = 0;
    this.halted = false;
    this.lastChangedRegs = new Set();
    this.lastSregChanged = new Set();
    this.lastEvent = 'Ready — click Step or Run.';
  }

  getReg(r) { return this.mem[r & 31]; }
  setReg(r, val) {
    const idx = r & 31;
    const v = val & 0xFF;
    if (this.mem[idx] !== v) this.lastChangedRegs.add(idx);
    this.mem[idx] = v;
  }

  getSreg() { return this.mem[0x20 + IO_REGS.SREG]; }
  setSreg(val) {
    const prev = this.getSreg();
    const next = val & 0xFF;
    for (let b = 0; b < 8; b++) {
      if (((prev >> b) & 1) !== ((next >> b) & 1)) this.lastSregChanged.add(b);
    }
    this.mem[0x20 + IO_REGS.SREG] = next;
  }
  getFlag(bit) { return (this.getSreg() >> bit) & 1; }
  setFlag(bit, val) {
    let s = this.getSreg();
    if (val) s |= (1 << bit);
    else s &= ~(1 << bit);
    this.setSreg(s);
  }

  getSP() {
    return (this.mem[0x20 + IO_REGS.SPH] << 8) | this.mem[0x20 + IO_REGS.SPL];
  }
  setSP(sp) {
    const v = sp & 0x0FFF;
    this.mem[0x20 + IO_REGS.SPL] = v & 0xFF;
    this.mem[0x20 + IO_REGS.SPH] = (v >> 8) & 0xFF;
  }

  // Compute live PINx for Port A/B/C/D
  readIO(ioAddr) {
    const a = ioAddr & 0x3F;
    if (a === IO_REGS.PINA) {
      const ddra = this.mem[0x20 + IO_REGS.DDRA];
      const porta = this.mem[0x20 + IO_REGS.PORTA];
      let pina = 0;
      for (let b = 0; b < 8; b++) {
        const isOut = (ddra >> b) & 1;
        if (isOut) {
          if ((porta >> b) & 1) pina |= (1 << b);
        } else {
          const pressed = (this.extButtonsA >> b) & 1;
          const pullup = (porta >> b) & 1;
          const level = pressed ? 0 : (pullup ? 1 : 0);
          if (level) pina |= (1 << b);
        }
      }
      return pina;
    }
    if (a === IO_REGS.PINB) return this.mem[0x20 + IO_REGS.PORTB] & this.mem[0x20 + IO_REGS.DDRB];
    if (a === IO_REGS.PINC) return this.mem[0x20 + IO_REGS.PORTC] & this.mem[0x20 + IO_REGS.DDRC];
    if (a === IO_REGS.PIND) return this.mem[0x20 + IO_REGS.PORTD] & this.mem[0x20 + IO_REGS.DDRD];
    return this.mem[0x20 + a];
  }

  writeIO(ioAddr, val) {
    const a = ioAddr & 0x3F;
    const v = val & 0xFF;
    // Writing 1 to PINx toggles PORTx on ATmega324P!
    if (a === IO_REGS.PINA) { this.mem[0x20 + IO_REGS.PORTA] ^= v; return; }
    if (a === IO_REGS.PINB) { this.mem[0x20 + IO_REGS.PORTB] ^= v; return; }
    if (a === IO_REGS.PINC) { this.mem[0x20 + IO_REGS.PORTC] ^= v; return; }
    if (a === IO_REGS.PIND) { this.mem[0x20 + IO_REGS.PORTD] ^= v; return; }
    if (a === IO_REGS.SREG) { this.setSreg(v); return; }
    this.mem[0x20 + a] = v;
  }

  readData(addr) {
    const a = addr & 0x0FFF;
    if (a >= 0x20 && a <= 0x5F) return this.readIO(a - 0x20);
    if (a < this.mem.length) return this.mem[a];
    return 0;
  }

  writeData(addr, val) {
    const a = addr & 0x0FFF;
    if (a >= 0x20 && a <= 0x5F) { this.writeIO(a - 0x20, val); return; }
    if (a < this.mem.length) this.mem[a] = val & 0xFF;
  }

  evalExpr(raw) {
    let s = raw.trim();
    if (!s) throw new Error('Empty expression');
    const upper = s.toUpperCase();

    // LOW(x) and HIGH(x)
    const lowMatch = upper.match(/^LOW\((.+)\)$/);
    if (lowMatch) return this.evalExpr(lowMatch[1]) & 0xFF;
    const highMatch = upper.match(/^HIGH\((.+)\)$/);
    if (highMatch) return (this.evalExpr(highMatch[1]) >> 8) & 0xFF;

    // Built-in constants & EQU/Labels
    if (upper === 'RAMEND') return 0x08FF;
    if (upper in this.equs) return this.equs[upper];
    if (upper in IO_REGS) return IO_REGS[upper];
    if (upper in EXT_REGS) return EXT_REGS[upper];
    if (upper in this.labels) return this.labels[upper];

    // Hex / Binary / Char / Decimal
    if (/^0X[0-9A-F]+$/.test(upper)) return parseInt(upper.slice(2), 16);
    if (/^\$[0-9A-F]+$/.test(upper)) return parseInt(upper.slice(1), 16);
    if (/^0B[01_]+$/.test(upper)) return parseInt(upper.slice(2).replace(/_/g, ''), 2);
    if (/^'(.)'$/.test(s)) return s.charCodeAt(1);
    if (/^-?\d+$/.test(upper)) return parseInt(upper, 10);

    // Simple binary operators (+, -, <<, >>, |, &)
    const binOp = s.match(/^(.+?)\s*(\+|-|<<|>>|\||&)\s*(.+)$/);
    if (binOp) {
      const a = this.evalExpr(binOp[1]);
      const b = this.evalExpr(binOp[3]);
      switch (binOp[2]) {
        case '+': return a + b;
        case '-': return a - b;
        case '<<': return a << b;
        case '>>': return a >> b;
        case '|': return a | b;
        case '&': return a & b;
      }
    }
    throw new Error(`Unknown symbol or expression: "${raw}"`);
  }

  parseReg(token) {
    let t = token.trim().toUpperCase();
    if (t in this.defs) t = this.defs[t];
    if (t === 'XL') return 26;
    if (t === 'XH') return 27;
    if (t === 'YL') return 28;
    if (t === 'YH') return 29;
    if (t === 'ZL') return 30;
    if (t === 'ZH') return 31;
    const m = t.match(/^R(\d+)$/);
    if (!m) throw new Error(`Expected register (R0–R31), got "${token}"`);
    const n = parseInt(m[1], 10);
    if (n < 0 || n > 31) throw new Error(`Register out of range: R${n}`);
    return n;
  }

  assemble(source) {
    this.resetState();
    this.instructions = [];
    this.labels = {};
    this.defs = {};
    this.equs = {};
    this.errors = [];
    this.lineToPc = new Map();

    const lines = source.split(/\r?\n/);

    // Pass 1: Collect directives, labels, and raw instruction lines
    const rawInsts = [];
    for (let i = 0; i < lines.length; i++) {
      const lineNo = i + 1;
      const clean = lines[i].replace(/;.*$/, '').trim();
      if (!clean) continue;

      // .EQU NAME = VAL
      const equM = clean.match(/^\.EQU\s+([A-Za-z_]\w*)\s*=\s*(.+)$/i);
      if (equM) {
        try { this.equs[equM[1].toUpperCase()] = this.evalExpr(equM[2]); }
        catch (e) { this.errors.push(`Line ${lineNo}: ${e.message}`); }
        continue;
      }
      // .DEF ALIAS = R16
      const defM = clean.match(/^\.DEF\s+([A-Za-z_]\w*)\s*=\s*([A-Za-z0-9_]+)$/i);
      if (defM) {
        this.defs[defM[1].toUpperCase()] = defM[2].toUpperCase();
        continue;
      }
      // Ignore .INCLUDE / .ORG / .CSEG for simple linear simulation
      if (/^\.(INCLUDE|ORG|CSEG|DSEG|DEVICE)\b/i.test(clean)) continue;

      let rest = clean;
      const lblM = rest.match(/^([A-Za-z_]\w*):\s*(.*)$/);
      if (lblM) {
        this.labels[lblM[1].toUpperCase()] = rawInsts.length;
        rest = lblM[2].trim();
        if (!rest) continue;
      }

      const parts = rest.match(/^([A-Za-z]+)(?:\s+(.*))?$/);
      if (!parts) {
        this.errors.push(`Line ${lineNo}: Cannot parse "${clean}"`);
        continue;
      }
      const op = parts[1].toUpperCase();
      const argsStr = parts[2] ? parts[2].trim() : '';
      const args = argsStr ? argsStr.split(',').map(s => s.trim()) : [];
      this.lineToPc.set(lineNo, rawInsts.length);
      rawInsts.push({ op, args, lineNo, text: clean });
    }

    this.instructions = rawInsts;
    return this.errors.length === 0;
  }

  getPair(ptr) {
    const p = ptr.toUpperCase();
    if (p === 'X') return (this.getReg(27) << 8) | this.getReg(26);
    if (p === 'Y') return (this.getReg(29) << 8) | this.getReg(28);
    if (p === 'Z') return (this.getReg(31) << 8) | this.getReg(30);
    throw new Error(`Invalid pointer: ${ptr}`);
  }
  setPair(ptr, val) {
    const p = ptr.toUpperCase();
    const v = val & 0xFFFF;
    if (p === 'X') { this.setReg(26, v & 0xFF); this.setReg(27, (v >> 8) & 0xFF); }
    else if (p === 'Y') { this.setReg(28, v & 0xFF); this.setReg(29, (v >> 8) & 0xFF); }
    else if (p === 'Z') { this.setReg(30, v & 0xFF); this.setReg(31, (v >> 8) & 0xFF); }
  }

  updateLogicFlags(res) {
    const r = res & 0xFF;
    const N = (r >> 7) & 1;
    const Z = r === 0 ? 1 : 0;
    const V = 0;
    const S = N ^ V;
    this.setFlag(2, N);
    this.setFlag(1, Z);
    this.setFlag(3, V);
    this.setFlag(4, S);
  }

  updateAddFlags(a, b, res) {
    const r = res & 0xFF;
    const C = res > 0xFF ? 1 : 0;
    const H = ((a & 0x0F) + (b & 0x0F) + (res - a - b)) > 0x0F ? 1 : 0;
    const N = (r >> 7) & 1;
    const Z = r === 0 ? 1 : 0;
    const V = (((a & 0x80) === (b & 0x80)) && ((a & 0x80) !== (r & 0x80))) ? 1 : 0;
    const S = N ^ V;
    this.setFlag(0, C);
    this.setFlag(1, Z);
    this.setFlag(2, N);
    this.setFlag(3, V);
    this.setFlag(4, S);
    this.setFlag(5, H);
  }

  updateSubFlags(a, b, carryIn = 0) {
    const diff = a - b - carryIn;
    const r = diff & 0xFF;
    const C = diff < 0 ? 1 : 0;
    const H = ((a & 0x0F) - (b & 0x0F) - carryIn) < 0 ? 1 : 0;
    const N = (r >> 7) & 1;
    const Z = r === 0 ? 1 : 0;
    const V = (((a & 0x80) !== (b & 0x80)) && ((a & 0x80) !== (r & 0x80))) ? 1 : 0;
    const S = N ^ V;
    this.setFlag(0, C);
    this.setFlag(1, Z);
    this.setFlag(2, N);
    this.setFlag(3, V);
    this.setFlag(4, S);
    this.setFlag(5, H);
    return r;
  }

  step() {
    this.lastChangedRegs.clear();
    this.lastSregChanged.clear();

    if (this.pc < 0 || this.pc >= this.instructions.length) {
      this.halted = true;
      this.lastEvent = 'Program reached end of Flash.';
      return false;
    }

    const inst = this.instructions[this.pc];
    const { op, args, lineNo } = inst;
    let nextPc = this.pc + 1;
    let cyc = 1;

    try {
      switch (op) {
        case 'NOP': break;

        case 'LDI': {
          const rd = this.parseReg(args[0]);
          if (rd < 16) throw new Error(`LDI only works on R16–R31 (tried R${rd})!`);
          const k = this.evalExpr(args[1]) & 0xFF;
          this.setReg(rd, k);
          break;
        }
        case 'MOV': {
          const rd = this.parseReg(args[0]);
          const rr = this.parseReg(args[1]);
          this.setReg(rd, this.getReg(rr));
          break;
        }
        case 'CLR': {
          const rd = this.parseReg(args[0]);
          this.setReg(rd, 0);
          this.updateLogicFlags(0);
          break;
        }
        case 'SER': {
          const rd = this.parseReg(args[0]);
          if (rd < 16) throw new Error(`SER only works on R16–R31!`);
          this.setReg(rd, 0xFF);
          break;
        }
        case 'IN': {
          const rd = this.parseReg(args[0]);
          const io = this.evalExpr(args[1]);
          if (io > 0x3F) throw new Error(`IN address 0x${io.toString(16)} out of Standard I/O range (0x00–0x3F). Use LDS!`);
          this.setReg(rd, this.readIO(io));
          break;
        }
        case 'OUT': {
          const io = this.evalExpr(args[0]);
          if (io > 0x3F) throw new Error(`OUT address 0x${io.toString(16)} out of Standard I/O range (0x00–0x3F). Use STS!`);
          const rr = this.parseReg(args[1]);
          this.writeIO(io, this.getReg(rr));
          break;
        }
        case 'LDS': {
          const rd = this.parseReg(args[0]);
          const addr = this.evalExpr(args[1]);
          this.setReg(rd, this.readData(addr));
          cyc = 2;
          break;
        }
        case 'STS': {
          const addr = this.evalExpr(args[0]);
          const rr = this.parseReg(args[1]);
          this.writeData(addr, this.getReg(rr));
          cyc = 2;
          break;
        }
        case 'LD': {
          const rd = this.parseReg(args[0]);
          const spec = args[1].toUpperCase();
          const m = spec.match(/^(-)?([XYZ])(\+)?$/);
          if (!m) throw new Error(`Invalid LD operand: ${args[1]}`);
          let addr = this.getPair(m[2]);
          if (m[1]) { addr = (addr - 1) & 0xFFFF; this.setPair(m[2], addr); }
          this.setReg(rd, this.readData(addr));
          if (m[3]) { this.setPair(m[2], (addr + 1) & 0xFFFF); }
          cyc = 2;
          break;
        }
        case 'ST': {
          const spec = args[0].toUpperCase();
          const rr = this.parseReg(args[1]);
          const m = spec.match(/^(-)?([XYZ])(\+)?$/);
          if (!m) throw new Error(`Invalid ST operand: ${args[0]}`);
          let addr = this.getPair(m[2]);
          if (m[1]) { addr = (addr - 1) & 0xFFFF; this.setPair(m[2], addr); }
          this.writeData(addr, this.getReg(rr));
          if (m[3]) { this.setPair(m[2], (addr + 1) & 0xFFFF); }
          cyc = 2;
          break;
        }
        case 'PUSH': {
          const rr = this.parseReg(args[0]);
          const sp = this.getSP();
          this.writeData(sp, this.getReg(rr));
          this.setSP(sp - 1);
          cyc = 2;
          break;
        }
        case 'POP': {
          const rd = this.parseReg(args[0]);
          const sp = this.getSP() + 1;
          this.setSP(sp);
          this.setReg(rd, this.readData(sp));
          cyc = 2;
          break;
        }

        // Arithmetic & Logic
        case 'ADD': {
          const rd = this.parseReg(args[0]);
          const rr = this.parseReg(args[1]);
          const a = this.getReg(rd), b = this.getReg(rr);
          const res = a + b;
          this.setReg(rd, res);
          this.updateAddFlags(a, b, res);
          break;
        }
        case 'ADC': {
          const rd = this.parseReg(args[0]);
          const rr = this.parseReg(args[1]);
          const a = this.getReg(rd), b = this.getReg(rr), c = this.getFlag(0);
          const res = a + b + c;
          this.setReg(rd, res);
          this.updateAddFlags(a, b, res);
          break;
        }
        case 'SUB': {
          const rd = this.parseReg(args[0]);
          const rr = this.parseReg(args[1]);
          const r = this.updateSubFlags(this.getReg(rd), this.getReg(rr), 0);
          this.setReg(rd, r);
          break;
        }
        case 'SUBI': {
          const rd = this.parseReg(args[0]);
          if (rd < 16) throw new Error('SUBI requires R16–R31');
          const k = this.evalExpr(args[1]) & 0xFF;
          const r = this.updateSubFlags(this.getReg(rd), k, 0);
          this.setReg(rd, r);
          break;
        }
        case 'INC': {
          const rd = this.parseReg(args[0]);
          const a = this.getReg(rd);
          const r = (a + 1) & 0xFF;
          this.setReg(rd, r);
          const V = a === 0x7F ? 1 : 0;
          const N = (r >> 7) & 1;
          this.setFlag(1, r === 0 ? 1 : 0);
          this.setFlag(2, N);
          this.setFlag(3, V);
          this.setFlag(4, N ^ V);
          break;
        }
        case 'DEC': {
          const rd = this.parseReg(args[0]);
          const a = this.getReg(rd);
          const r = (a - 1) & 0xFF;
          this.setReg(rd, r);
          const V = a === 0x80 ? 1 : 0;
          const N = (r >> 7) & 1;
          this.setFlag(1, r === 0 ? 1 : 0);
          this.setFlag(2, N);
          this.setFlag(3, V);
          this.setFlag(4, N ^ V);
          break;
        }
        case 'AND': {
          const rd = this.parseReg(args[0]), rr = this.parseReg(args[1]);
          const r = this.getReg(rd) & this.getReg(rr);
          this.setReg(rd, r); this.updateLogicFlags(r); break;
        }
        case 'ANDI': {
          const rd = this.parseReg(args[0]);
          if (rd < 16) throw new Error('ANDI requires R16–R31');
          const r = this.getReg(rd) & (this.evalExpr(args[1]) & 0xFF);
          this.setReg(rd, r); this.updateLogicFlags(r); break;
        }
        case 'OR': {
          const rd = this.parseReg(args[0]), rr = this.parseReg(args[1]);
          const r = this.getReg(rd) | this.getReg(rr);
          this.setReg(rd, r); this.updateLogicFlags(r); break;
        }
        case 'ORI': case 'SBR': {
          const rd = this.parseReg(args[0]);
          if (rd < 16) throw new Error(`${op} requires R16–R31`);
          const r = this.getReg(rd) | (this.evalExpr(args[1]) & 0xFF);
          this.setReg(rd, r); this.updateLogicFlags(r); break;
        }
        case 'CBR': {
          const rd = this.parseReg(args[0]);
          if (rd < 16) throw new Error('CBR requires R16–R31');
          const r = this.getReg(rd) & (~this.evalExpr(args[1]) & 0xFF);
          this.setReg(rd, r); this.updateLogicFlags(r); break;
        }
        case 'EOR': {
          const rd = this.parseReg(args[0]), rr = this.parseReg(args[1]);
          const r = this.getReg(rd) ^ this.getReg(rr);
          this.setReg(rd, r); this.updateLogicFlags(r); break;
        }
        case 'COM': {
          const rd = this.parseReg(args[0]);
          const r = (~this.getReg(rd)) & 0xFF;
          this.setReg(rd, r); this.updateLogicFlags(r); this.setFlag(0, 1); break;
        }
        case 'NEG': {
          const rd = this.parseReg(args[0]);
          const a = this.getReg(rd);
          const r = (-a) & 0xFF;
          this.setReg(rd, r);
          this.setFlag(0, r !== 0 ? 1 : 0);
          this.setFlag(1, r === 0 ? 1 : 0);
          const N = (r >> 7) & 1, V = r === 0x80 ? 1 : 0;
          this.setFlag(2, N); this.setFlag(3, V); this.setFlag(4, N ^ V);
          break;
        }
        case 'MUL': {
          const rd = this.parseReg(args[0]), rr = this.parseReg(args[1]);
          const prod = this.getReg(rd) * this.getReg(rr);
          this.setReg(0, prod & 0xFF);
          this.setReg(1, (prod >> 8) & 0xFF);
          this.setFlag(0, (prod >> 15) & 1);
          this.setFlag(1, prod === 0 ? 1 : 0);
          cyc = 2;
          break;
        }

        // Shifts & Bit Ops
        case 'LSL': {
          const rd = this.parseReg(args[0]);
          const a = this.getReg(rd);
          const c = (a >> 7) & 1;
          const r = (a << 1) & 0xFF;
          this.setReg(rd, r);
          const N = (r >> 7) & 1, V = N ^ c;
          this.setFlag(0, c); this.setFlag(1, r === 0 ? 1 : 0);
          this.setFlag(2, N); this.setFlag(3, V); this.setFlag(4, N ^ V);
          break;
        }
        case 'LSR': {
          const rd = this.parseReg(args[0]);
          const a = this.getReg(rd);
          const c = a & 1;
          const r = a >> 1;
          this.setReg(rd, r);
          this.setFlag(0, c); this.setFlag(1, r === 0 ? 1 : 0);
          this.setFlag(2, 0); this.setFlag(3, c); this.setFlag(4, c);
          break;
        }
        case 'ROL': {
          const rd = this.parseReg(args[0]);
          const a = this.getReg(rd), oldC = this.getFlag(0);
          const c = (a >> 7) & 1;
          const r = ((a << 1) | oldC) & 0xFF;
          this.setReg(rd, r);
          const N = (r >> 7) & 1, V = N ^ c;
          this.setFlag(0, c); this.setFlag(1, r === 0 ? 1 : 0);
          this.setFlag(2, N); this.setFlag(3, V); this.setFlag(4, N ^ V);
          break;
        }
        case 'ROR': {
          const rd = this.parseReg(args[0]);
          const a = this.getReg(rd), oldC = this.getFlag(0);
          const c = a & 1;
          const r = (a >> 1) | (oldC << 7);
          this.setReg(rd, r);
          const N = (r >> 7) & 1, V = N ^ c;
          this.setFlag(0, c); this.setFlag(1, r === 0 ? 1 : 0);
          this.setFlag(2, N); this.setFlag(3, V); this.setFlag(4, N ^ V);
          break;
        }
        case 'ASR': {
          const rd = this.parseReg(args[0]);
          const a = this.getReg(rd);
          const c = a & 1;
          const r = (a >> 1) | (a & 0x80);
          this.setReg(rd, r);
          const N = (r >> 7) & 1, V = N ^ c;
          this.setFlag(0, c); this.setFlag(1, r === 0 ? 1 : 0);
          this.setFlag(2, N); this.setFlag(3, V); this.setFlag(4, N ^ V);
          break;
        }
        case 'SWAP': {
          const rd = this.parseReg(args[0]);
          const a = this.getReg(rd);
          this.setReg(rd, ((a & 0x0F) << 4) | ((a & 0xF0) >> 4));
          break;
        }
        case 'SBI': {
          const io = this.evalExpr(args[0]), bit = this.evalExpr(args[1]) & 7;
          if (io > 0x1F) throw new Error(`SBI only supports I/O 0x00–0x1F!`);
          this.writeIO(io, this.mem[0x20 + io] | (1 << bit));
          cyc = 2; break;
        }
        case 'CBI': {
          const io = this.evalExpr(args[0]), bit = this.evalExpr(args[1]) & 7;
          if (io > 0x1F) throw new Error(`CBI only supports I/O 0x00–0x1F!`);
          this.writeIO(io, this.mem[0x20 + io] & ~(1 << bit));
          cyc = 2; break;
        }
        case 'CLC': this.setFlag(0, 0); break;
        case 'SEC': this.setFlag(0, 1); break;
        case 'CLI': this.setFlag(7, 0); break;
        case 'SEI': this.setFlag(7, 1); break;

        // Compare & Branch
        case 'CP': {
          const rd = this.parseReg(args[0]), rr = this.parseReg(args[1]);
          this.updateSubFlags(this.getReg(rd), this.getReg(rr), 0);
          break;
        }
        case 'CPI': {
          const rd = this.parseReg(args[0]);
          if (rd < 16) throw new Error('CPI requires R16–R31');
          this.updateSubFlags(this.getReg(rd), this.evalExpr(args[1]) & 0xFF, 0);
          break;
        }
        case 'TST': {
          const rd = this.parseReg(args[0]);
          this.updateLogicFlags(this.getReg(rd));
          break;
        }
        case 'RJMP': case 'JMP': {
          nextPc = this.evalExpr(args[0]);
          cyc = op === 'JMP' ? 3 : 2;
          break;
        }
        case 'RCALL': case 'CALL': {
          const retAddr = this.pc + 1;
          const sp = this.getSP();
          this.writeData(sp, retAddr & 0xFF);
          this.writeData(sp - 1, (retAddr >> 8) & 0xFF);
          this.setSP(sp - 2);
          nextPc = this.evalExpr(args[0]);
          cyc = op === 'CALL' ? 4 : 3;
          break;
        }
        case 'RET': case 'RETI': {
          const sp = this.getSP();
          const hi = this.readData(sp + 1);
          const lo = this.readData(sp + 2);
          this.setSP(sp + 2);
          nextPc = (hi << 8) | lo;
          if (op === 'RETI') this.setFlag(7, 1);
          cyc = 4;
          break;
        }

        // Conditional Branches
        case 'BREQ': case 'BRNE': case 'BRCS': case 'BRLO': case 'BRCC': case 'BRSH':
        case 'BRMI': case 'BRPL': case 'BRGE': case 'BRLT': {
          let take = false;
          if (op === 'BREQ') take = this.getFlag(1) === 1;
          else if (op === 'BRNE') take = this.getFlag(1) === 0;
          else if (op === 'BRCS' || op === 'BRLO') take = this.getFlag(0) === 1;
          else if (op === 'BRCC' || op === 'BRSH') take = this.getFlag(0) === 0;
          else if (op === 'BRMI') take = this.getFlag(2) === 1;
          else if (op === 'BRPL') take = this.getFlag(2) === 0;
          else if (op === 'BRGE') take = this.getFlag(4) === 0;
          else if (op === 'BRLT') take = this.getFlag(4) === 1;
          if (take) {
            nextPc = this.evalExpr(args[0]);
            cyc = 2;
          } else {
            cyc = 1;
          }
          break;
        }

        // Skip instructions
        case 'SBIC': case 'SBIS': {
          const io = this.evalExpr(args[0]), bit = this.evalExpr(args[1]) & 7;
          const v = (this.readIO(io) >> bit) & 1;
          const skip = op === 'SBIC' ? v === 0 : v === 1;
          if (skip) { nextPc = this.pc + 2; cyc = 2; }
          break;
        }
        case 'SBRC': case 'SBRS': {
          const rr = this.parseReg(args[0]), bit = this.evalExpr(args[1]) & 7;
          const v = (this.getReg(rr) >> bit) & 1;
          const skip = op === 'SBRC' ? v === 0 : v === 1;
          if (skip) { nextPc = this.pc + 2; cyc = 2; }
          break;
        }

        default:
          throw new Error(`Unsupported instruction: "${op}"`);
      }

      this.pc = nextPc;
      this.cycles += cyc;
      this.steps += 1;
      this.lastEvent = `Line ${lineNo}: ${inst.text} (+${cyc} cyc)`;
      return true;
    } catch (e) {
      this.halted = true;
      this.lastEvent = `Runtime Error (Line ${lineNo}): ${e.message}`;
      return false;
    }
  }
}
