// Curated ATmega324P ISA Reference, Interrupt Vector Table, Flashcards, and HCMUT Exam Bank

export const AVR_ISA = [
  // Data Transfer
  { mnem: 'LDI', ops: 'Rd, K', cat: 'Transfer', cyc: '1', flags: 'None', desc: 'Load 8-bit immediate K into Rd (ONLY R16–R31!)' },
  { mnem: 'MOV', ops: 'Rd, Rr', cat: 'Transfer', cyc: '1', flags: 'None', desc: 'Copy register Rr into Rd (R0–R31)' },
  { mnem: 'IN', ops: 'Rd, A', cat: 'Transfer', cyc: '1', flags: 'None', desc: 'Read Standard I/O register (0x00–0x3F) into Rd' },
  { mnem: 'OUT', ops: 'A, Rr', cat: 'Transfer', cyc: '1', flags: 'None', desc: 'Write Rr to Standard I/O register (0x00–0x3F)' },
  { mnem: 'LDS', ops: 'Rd, k', cat: 'Transfer', cyc: '2', flags: 'None', desc: 'Load direct from Data Space (0x0000–0x08FF, incl. Extended I/O)' },
  { mnem: 'STS', ops: 'k, Rr', cat: 'Transfer', cyc: '2', flags: 'None', desc: 'Store direct to Data Space (required for USART/ADC/Timer1 regs!)' },
  { mnem: 'LD', ops: 'Rd, X/Y/Z (+/-)', cat: 'Transfer', cyc: '2', flags: 'None', desc: 'Load indirect from SRAM using X, Y, or Z pointer (pre-dec / post-inc)' },
  { mnem: 'ST', ops: 'X/Y/Z (+/-), Rr', cat: 'Transfer', cyc: '2', flags: 'None', desc: 'Store indirect to SRAM using X, Y, or Z pointer' },
  { mnem: 'LPM', ops: 'Rd, Z(+)', cat: 'Transfer', cyc: '3', flags: 'None', desc: 'Load Program Memory (Flash) byte pointed to by Z (byte address = label<<1)' },
  { mnem: 'PUSH', ops: 'Rr', cat: 'Transfer', cyc: '2', flags: 'None', desc: 'Store Rr at [SP], then post-decrement SP (SP ← SP − 1)' },
  { mnem: 'POP', ops: 'Rd', cat: 'Transfer', cyc: '2', flags: 'None', desc: 'Pre-increment SP (SP ← SP + 1), then load Rd from [SP]' },

  // Arithmetic
  { mnem: 'ADD', ops: 'Rd, Rr', cat: 'Arithmetic', cyc: '1', flags: 'H S V N Z C', desc: 'Rd ← Rd + Rr (without carry)' },
  { mnem: 'ADC', ops: 'Rd, Rr', cat: 'Arithmetic', cyc: '1', flags: 'H S V N Z C', desc: 'Rd ← Rd + Rr + C (multi-byte addition)' },
  { mnem: 'SUB', ops: 'Rd, Rr', cat: 'Arithmetic', cyc: '1', flags: 'H S V N Z C', desc: 'Rd ← Rd − Rr' },
  { mnem: 'SUBI', ops: 'Rd, K', cat: 'Arithmetic', cyc: '1', flags: 'H S V N Z C', desc: 'Rd ← Rd − K (R16–R31 only)' },
  { mnem: 'INC', ops: 'Rd', cat: 'Arithmetic', cyc: '1', flags: 'S V N Z', desc: 'Rd ← Rd + 1 (does NOT affect Carry C!)' },
  { mnem: 'DEC', ops: 'Rd', cat: 'Arithmetic', cyc: '1', flags: 'S V N Z', desc: 'Rd ← Rd − 1 (does NOT affect Carry C!)' },
  { mnem: 'MUL', ops: 'Rd, Rr', cat: 'Arithmetic', cyc: '2', flags: 'Z C', desc: 'Unsigned 8×8 multiply; 16-bit product stored in R1:R0' },
  { mnem: 'NEG', ops: 'Rd', cat: 'Arithmetic', cyc: '1', flags: 'H S V N Z C', desc: 'Two’s complement negation: Rd ← 0x00 − Rd' },

  // Logic & Bit
  { mnem: 'AND / ANDI', ops: 'Rd, Rr / K', cat: 'Logic/Bit', cyc: '1', flags: 'S V=0 N Z', desc: 'Bitwise AND (mask/clear bits). ANDI requires R16–R31' },
  { mnem: 'OR / ORI', ops: 'Rd, Rr / K', cat: 'Logic/Bit', cyc: '1', flags: 'S V=0 N Z', desc: 'Bitwise OR (set bits). ORI requires R16–R31' },
  { mnem: 'EOR', ops: 'Rd, Rr', cat: 'Logic/Bit', cyc: '1', flags: 'S V=0 N Z', desc: 'Bitwise XOR (toggle bits; EOR Rd, Rd clears Rd)' },
  { mnem: 'COM', ops: 'Rd', cat: 'Logic/Bit', cyc: '1', flags: 'S V=0 N Z C=1', desc: 'One’s complement (invert all bits; sets C=1)' },
  { mnem: 'LSL / LSR', ops: 'Rd', cat: 'Logic/Bit', cyc: '1', flags: 'S V N Z C', desc: 'Logical shift left/right by 1 bit into Carry C (0 shifted in)' },
  { mnem: 'ROL / ROR', ops: 'Rd', cat: 'Logic/Bit', cyc: '1', flags: 'S V N Z C', desc: 'Rotate left/right through Carry C (9-bit rotate)' },
  { mnem: 'SWAP', ops: 'Rd', cat: 'Logic/Bit', cyc: '1', flags: 'None', desc: 'Swap high nibble (bits 7:4) and low nibble (bits 3:0)' },
  { mnem: 'SBI / CBI', ops: 'A, b', cat: 'Logic/Bit', cyc: '2', flags: 'None', desc: 'Set/Clear single bit b in lower I/O register A (ONLY 0x00–0x1F!)' },
  { mnem: 'SEI / CLI', ops: '—', cat: 'Logic/Bit', cyc: '1', flags: 'I', desc: 'Enable (I=1) or Disable (I=0) Global Interrupts in SREG' },

  // Branch & Control
  { mnem: 'CP / CPI', ops: 'Rd, Rr / K', cat: 'Branch', cyc: '1', flags: 'H S V N Z C', desc: 'Compare (Rd − Rr/K) updating flags without modifying Rd' },
  { mnem: 'BREQ / BRNE', ops: 'k', cat: 'Branch', cyc: '1 / 2', flags: 'None', desc: 'Branch if Equal (Z=1) or Not Equal (Z=0). 2 cycles if taken, 1 if not' },
  { mnem: 'BRCS / BRCC', ops: 'k', cat: 'Branch', cyc: '1 / 2', flags: 'None', desc: 'Branch if Carry Set (C=1, alias BRLO) or Clear (C=0, alias BRSH)' },
  { mnem: 'SBIC / SBIS', ops: 'A, b', cat: 'Branch', cyc: '1/2/3', flags: 'None', desc: 'Skip next instruction if bit b in I/O reg A (0x00–0x1F) is Clear/Set' },
  { mnem: 'SBRC / SBRS', ops: 'Rr, b', cat: 'Branch', cyc: '1/2/3', flags: 'None', desc: 'Skip next instruction if bit b in register Rr is Clear/Set' },
  { mnem: 'RJMP / JMP', ops: 'k', cat: 'Branch', cyc: '2 / 3', flags: 'None', desc: 'Relative jump (±2K words, 2 cyc) or Absolute jump (3 cyc)' },
  { mnem: 'RCALL / CALL', ops: 'k', cat: 'Branch', cyc: '3 / 4', flags: 'None', desc: 'Push return PC (2 bytes) onto Stack, jump to subroutine' },
  { mnem: 'RET / RETI', ops: '—', cat: 'Branch', cyc: '4', flags: 'None / I=1', desc: 'Pop return PC from Stack. RETI also re-enables Global Interrupt I=1' }
];

export const ATMEGA324P_VECTORS = [
  { vec: 1, addr: '0x0000', source: 'RESET', desc: 'External Pin, Power-on, Brown-out, Watchdog Reset (Highest Priority)' },
  { vec: 2, addr: '0x0002', source: 'INT0', desc: 'External Interrupt Request 0 (PD2)' },
  { vec: 3, addr: '0x0004', source: 'INT1', desc: 'External Interrupt Request 1 (PD3)' },
  { vec: 4, addr: '0x0006', source: 'INT2', desc: 'External Interrupt Request 2 (PB2)' },
  { vec: 5, addr: '0x0008', source: 'PCINT0', desc: 'Pin Change Interrupt Request 0 (Port A)' },
  { vec: 10, addr: '0x0012', source: 'TIMER2_COMPA', desc: 'Timer/Counter2 Compare Match A' },
  { vec: 12, addr: '0x0016', source: 'TIMER2_OVF', desc: 'Timer/Counter2 Overflow' },
  { vec: 13, addr: '0x0018', source: 'TIMER1_CAPT', desc: 'Timer/Counter1 Capture Event (ICP1 / PD6)' },
  { vec: 14, addr: '0x001A', source: 'TIMER1_COMPA', desc: 'Timer/Counter1 Compare Match A' },
  { vec: 16, addr: '0x001E', source: 'TIMER1_OVF', desc: 'Timer/Counter1 Overflow' },
  { vec: 17, addr: '0x0020', source: 'TIMER0_COMPA', desc: 'Timer/Counter0 Compare Match A' },
  { vec: 19, addr: '0x0024', source: 'TIMER0_OVF', desc: 'Timer/Counter0 Overflow' },
  { vec: 20, addr: '0x0026', source: 'SPI_STC', desc: 'SPI Serial Transfer Complete' },
  { vec: 21, addr: '0x0028', source: 'USART0_RX', desc: 'USART0 Receive Complete (RXC0)' },
  { vec: 22, addr: '0x002A', source: 'USART0_UDRE', desc: 'USART0 Data Register Empty (UDRE0)' },
  { vec: 23, addr: '0x002C', source: 'USART0_TX', desc: 'USART0 Transmit Complete (TXC0)' },
  { vec: 25, addr: '0x0030', source: 'ADC', desc: 'ADC Conversion Complete' },
  { vec: 27, addr: '0x0034', source: 'TWI', desc: 'Two-wire Serial Interface (I2C)' },
  { vec: 29, addr: '0x0038', source: 'USART1_RX', desc: 'USART1 Receive Complete' }
];

export const FLASHCARDS = [
  { id: 'fc1', cat: 'Architecture', q: 'Why does AVR ATmega324P achieve ~1 MIPS/MHz compared to classic 8051?', a: 'AVR uses a Modified Harvard Architecture (separate Flash & SRAM buses) with a 2-stage Fetch/Execute pipeline and RISC single-cycle register-to-register ALU instructions.' },
  { id: 'fc2', cat: 'Architecture', q: 'What are the exact sizes of Flash, SRAM, and EEPROM on the ATmega324P?', a: 'Flash = 32 KB (16K × 16-bit words, 0x0000–0x3FFF), Internal SRAM = 2 KB (0x0100–0x08FF), EEPROM = 1 KB (0x0000–0x03FF).' },
  { id: 'fc3', cat: 'Architecture', q: 'Which GPRs make up the 16-bit index pointers X, Y, and Z?', a: 'X = R27:R26 (XH:XL), Y = R29:R28 (YH:YL), Z = R31:R30 (ZH:ZL). Only Z can access Flash Program Memory via LPM.' },
  { id: 'fc4', cat: 'Architecture', q: 'Why do PC2–PC5 sometimes fail to work as normal GPIO on a fresh ATmega324P?', a: 'The JTAGEN fuse is enabled by default! Either unprogram JTAGEN or write MCUCR |= (1<<JTD) twice within 4 clock cycles.' },
  { id: 'fc5', cat: 'Assembly', q: 'Which AVR registers are valid operands for LDI, CPI, ANDI, ORI, and SUBI?', a: 'ONLY the upper 16 registers: R16–R31! Using R0–R15 with LDI causes an assembler error because only 4 bits encode the destination register in the 16-bit opcode.' },
  { id: 'fc6', cat: 'Assembly', q: 'When MUST you use LDS/STS instead of IN/OUT on ATmega324P?', a: 'IN/OUT only reach Standard I/O addresses 0x00–0x3F (data 0x20–0x5F). Extended I/O registers at 0x60–0xFF (TIMSK0/1/2, Timer1/2, USART0/1, ADC) MUST use LDS/STS!' },
  { id: 'fc7', cat: 'Assembly', q: 'What is the address range limitation of SBI, CBI, SBIS, and SBIC?', a: 'They ONLY operate on the first 32 Standard I/O registers: I/O addresses 0x00–0x1F (such as PINA..PORTD and TIFR0..2).' },
  { id: 'fc8', cat: 'Assembly', q: 'Does DEC R16 or INC R16 modify the Carry flag (C) in SREG?', a: 'NO! INC and DEC update S, V, N, and Z, but intentionally preserve the Carry flag (C) so multi-byte addition/subtraction loops do not clobber C.' },
  { id: 'fc9', cat: 'Assembly', q: 'How does the Hardware Stack grow on ATmega324P during PUSH and RCALL?', a: 'Downward from RAMEND (0x08FF) toward 0x0100. PUSH writes to [SP] then decrements SP by 1. RCALL pushes a 2-byte return PC and decrements SP by 2.' },
  { id: 'fc10', cat: 'GPIO', q: 'How do you configure PB4 as an Input with Internal Pull-up Resistor enabled?', a: 'Clear DDRB bit 4 (CBI DDRB, 4) and Set PORTB bit 4 (SBI PORTB, 4). Make sure PUD in MCUCR is 0. Read the pin via PINB!' },
  { id: 'fc11', cat: 'GPIO', q: 'What happens on ATmega324P when you write a logic 1 to a bit in PINx (e.g., SBI PINB, 0)?', a: 'It atomically TOGGLES the corresponding bit in PORTB in a single instruction (hardware pin-toggle feature introduced in newer AVRs including ATmega324P).' },
  { id: 'fc12', cat: 'Interrupts', q: 'What is the exact difference between RET and RETI at the end of an ISR?', a: 'Both pop the 2-byte return address from the stack into PC (4 cycles), but RETI ALSO sets the Global Interrupt Enable flag (I=1 in SREG) which hardware cleared upon entering the ISR.' },
  { id: 'fc13', cat: 'Interrupts', q: 'How are interrupt flags (like TOV0, OCF0A, INTF0) cleared in software when polling (without ISR)?', a: 'By writing a logic ONE ("1") to the flag bit! (e.g., TIFR0 = (1<<TOV0);). When an ISR runs, hardware clears the flag automatically.' },
  { id: 'fc14', cat: 'Interrupts', q: 'Which has higher interrupt priority on ATmega324P: INT0 (0x0002) or TIMER0_OVF (0x0024)?', a: 'INT0 — lower vector address always equals higher hardware priority if multiple interrupts are pending simultaneously.' },
  { id: 'fc15', cat: 'Timers', q: 'What is the CTC Mode formula for OCRnA given F_CPU, Prescaler N, and target period T?', a: 'OCRnA = (T × F_CPU / N) − 1. Don’t forget the "− 1" because the timer counts from 0 up to OCRnA (inclusive), which is (OCRnA + 1) ticks!' },
  { id: 'fc16', cat: 'Timers', q: 'When writing a 16-bit register like TCNT1 or OCR1A in Assembly, which byte MUST be written first?', a: 'Write the HIGH byte FIRST (e.g., STS OCR1AH, R17), then the LOW byte (STS OCR1AL, R16). When READING 16-bit registers, read LOW byte first!' },
  { id: 'fc17', cat: 'Timers', q: 'What is the Fast PWM output frequency formula for an 8-bit Timer (Timer0 / Timer2)?', a: 'f_PWM = F_CPU / (N × 256). For Phase-Correct PWM, f_PWM = F_CPU / (N × 510) because the counter counts both up and down.' },
  { id: 'fc18', cat: 'UART', q: 'What is the UBRR0 formula for Asynchronous Normal Mode (U2X0=0) vs Double Speed (U2X0=1)?', a: 'Normal (U2X0=0): UBRR0 = F_CPU / (16 × Baud) − 1. Double Speed (U2X0=1): UBRR0 = F_CPU / (8 × Baud) − 1. Keep baud error within ±2%.' },
  { id: 'fc19', cat: 'UART', q: 'Which bit in UCSR0A must you poll before writing a new byte into UDR0 for transmission?', a: 'UDRE0 (Bit 5 — USART Data Register Empty). Wait until UDRE0 == 1, then write the byte to UDR0. For receiving, poll RXC0 (Bit 7).' },
  { id: 'fc20', cat: 'UART', q: 'In a UART 8N1 frame sending ASCII "A" (0x41 = 0b01000001), which data bit is transmitted first?', a: 'LSB first! Sequence on TXD line: Start(0) → 1,0,0,0,0,0,1,0 → Stop(1). Total = 10 bits per byte.' },
  { id: 'fc21', cat: 'ADC', q: 'What is the required ADC clock frequency range for full 10-bit accuracy on ATmega324P?', a: '50 kHz to 200 kHz. With F_CPU = 8 MHz (HCMUT Kit), valid prescalers are ÷64 (125 kHz) or ÷128 (62.5 kHz).' },
  { id: 'fc22', cat: 'ADC', q: 'When reading a 10-bit ADC result in Assembly (ADLAR=0), why MUST you read ADCL before ADCH?', a: 'Reading ADCL locks the ADC data register pair until ADCH is read, guaranteeing atomic 10-bit data. Reading ADCH first skips locking or unlocks prematurely.' },
  { id: 'fc23', cat: 'Interfacing', q: 'In a 16×2 HD44780 LCD interface, what do the RS, RW, and E control pins do?', a: 'RS=0 selects Command register, RS=1 selects Data (character) register; RW=0 Write / RW=1 Read; E (Enable) latches data on the HIGH-to-LOW falling edge.' },
  { id: 'fc24', cat: 'Interfacing', q: 'What is the Common-Cathode 7-segment hex code for displaying digit "5" (bit0=a .. bit6=g)?', a: '0x6D (0b01101101) — segments a, c, d, f, g are ON (1); segments b and e are OFF (0).' }
];

export const EXAM_QUESTIONS = [
  {
    id: 'q1',
    topic: 'Architecture',
    tag: 'Midterm',
    q: 'On the AVR ATmega324P, what is the bit-width of the Program Counter (PC) and the address range of Internal SRAM?',
    options: [
      'PC is 14-bit (0x0000–0x3FFF words); Internal SRAM is 0x0100–0x08FF (2 KB)',
      'PC is 15-bit (0x0000–0x7FFF bytes); Internal SRAM is 0x0060–0x085F (2 KB)',
      'PC is 16-bit (0x0000–0xFFFF words); Internal SRAM is 0x0100–0x04FF (1 KB)',
      'PC is 12-bit (0x0000–0x0FFF words); Internal SRAM is 0x0000–0x07FF (2 KB)'
    ],
    answer: 0,
    exp: 'ATmega324P has 32 KB Flash = 16,384 (16K) 16-bit words → 2^14 = 16,384, so PC is 14 bits (0x0000–0x3FFF). Because Extended I/O occupies 0x0060–0x00FF, 2 KB Internal SRAM begins at 0x0100 and ends at RAMEND = 0x08FF.'
  },
  {
    id: 'q2',
    topic: 'Assembly',
    tag: 'Midterm',
    q: 'Which of the following AVR Assembly instructions is ILLEGAL on ATmega324P?',
    options: [
      'LDI R16, 0xFF',
      'LDI R15, 0x10',
      'MOV R15, R16',
      'STS UDR0, R15'
    ],
    answer: 1,
    exp: 'LDI (Load Immediate) ONLY accepts destination registers R16–R31. R15 is in the lower register half (R0–R15), so "LDI R15, 0x10" fails to assemble.'
  },
  {
    id: 'q3',
    topic: 'Assembly',
    tag: 'Midterm',
    q: 'After executing:\n  LDI R16, 0x7F\n  LDI R17, 0x01\n  ADD R16, R17\nWhat are the SREG flags (C, Z, N, V, S)?',
    options: [
      'C=0, Z=0, N=1, V=1, S=0',
      'C=1, Z=0, N=1, V=0, S=1',
      'C=0, Z=0, N=1, V=0, S=1',
      'C=0, Z=1, N=0, V=1, S=1'
    ],
    answer: 0,
    exp: '0x7F (+127) + 0x01 (+1) = 0x80 (-128 signed, 128 unsigned). No unsigned carry-out (C=0), non-zero (Z=0), MSB is 1 (N=1). Adding two positives gave a negative result → signed overflow V=1! Finally S = N ⊕ V = 1 ⊕ 1 = 0 (true sign is positive +128).'
  },
  {
    id: 'q4',
    topic: 'Assembly',
    tag: 'Midterm',
    q: 'Given F_CPU = 8 MHz, how many clock cycles and microseconds does this exact loop take (including LDI)?\n  LDI R20, 100\nLOOP:\n  DEC R20\n  BRNE LOOP',
    options: [
      '300 cycles (37.5 µs)',
      '299 cycles (37.375 µs)',
      '301 cycles (37.625 µs)',
      '200 cycles (25.0 µs)'
    ],
    answer: 0,
    exp: 'LDI = 1 cycle. The loop runs 100 times: DEC = 1 cycle (100 total). BRNE is taken 99 times (99 × 2 = 198 cycles) and not taken on the 100th iteration (1 cycle). Total = 1 + 100 + 198 + 1 = 300 cycles! At 8 MHz (0.125 µs/cycle), 300 × 0.125 = 37.5 µs.'
  },
  {
    id: 'q5',
    topic: 'Assembly',
    tag: 'Midterm',
    q: 'Suppose SP = 0x08FF. The CPU executes:\n  PUSH R16\n  RCALL SUB1\nInside SUB1 (before RET), what is the value of SP?',
    options: [
      '0x08FD',
      '0x08FC',
      '0x08FE',
      '0x0902'
    ],
    answer: 1,
    exp: 'Stack grows downward: PUSH R16 stores 1 byte at 0x08FF and sets SP = 0x08FE. RCALL pushes the 2-byte return PC at 0x08FE and 0x08FD, leaving SP = 0x08FC.'
  },
  {
    id: 'q6',
    topic: 'GPIO',
    tag: 'Midterm',
    q: 'A push-button is wired between PD2 and GND (active-low), with NO external pull-up resistor. Which C setup correctly configures PD2 and tests if the button is PRESSED?',
    options: [
      'DDRD &= ~(1<<2); PORTD |= (1<<2);  if (!(PIND & (1<<2)))',
      'DDRD |= (1<<2);  PORTD |= (1<<2);  if (!(PORTD & (1<<2)))',
      'DDRD &= ~(1<<2); PORTD &= ~(1<<2); if (PIND & (1<<2))',
      'DDRD &= ~(1<<2); PORTD |= (1<<2);  if (!(PORTD & (1<<2)))'
    ],
    answer: 0,
    exp: 'Input with internal pull-up requires DDRD bit 2 = 0 and PORTD bit 2 = 1. You MUST read external pin state from PIND (not PORTD). When pressed to GND, bit 2 reads 0, so !(PIND & (1<<2)) is true.'
  },
  {
    id: 'q7',
    topic: 'GPIO',
    tag: 'Midterm',
    q: 'On ATmega324P, why does "OUT UCSR0B, R16" produce an assembler error?',
    options: [
      'UCSR0B is read-only',
      'UCSR0B is in Extended I/O (address 0xC1 > 0x3F) and requires STS instead of OUT',
      'OUT only accepts R0–R15',
      'UCSR0B must be accessed using SBI'
    ],
    answer: 1,
    exp: 'OUT only addresses Standard I/O 0x00–0x3F. USART0 registers live in Extended I/O (0xC0–0xC6), so you MUST use STS UCSR0B, R16 (and LDS to read).'
  },
  {
    id: 'q8',
    topic: 'Timers',
    tag: 'Final',
    q: 'With F_CPU = 8 MHz, you want Timer0 in CTC mode to generate a compare match interrupt every exact 1.0 ms using Prescaler N = 64. What value must be loaded into OCR0A?',
    options: [
      '125',
      '124',
      '131',
      '249'
    ],
    answer: 1,
    exp: 'Timer tick frequency = 8,000,000 / 64 = 125,000 Hz (1 tick = 8 µs). For 1.0 ms = 1000 µs, we need 1000 / 8 = 125 ticks. In CTC mode, OCR0A = Ticks − 1 = 125 − 1 = 124 (counts 0..124 inclusive).'
  },
  {
    id: 'q9',
    topic: 'Timers',
    tag: 'Final',
    q: 'With F_CPU = 8 MHz and Timer0 in Normal Mode (overflow at 256) with Prescaler N = 256, what preload value in TCNT0 gives an overflow delay of 4.0 ms?',
    options: [
      '125',
      '131',
      '130',
      '124'
    ],
    answer: 1,
    exp: 'f_tick = 8,000,000 / 256 = 31,250 Hz (1 tick = 32 µs). Ticks needed = 4000 µs / 32 µs = 125 ticks. Normal overflow preload: TCNT0 = 256 − 125 = 131 (0x83).'
  },
  {
    id: 'q10',
    topic: 'Timers',
    tag: 'Final',
    q: 'With F_CPU = 8 MHz, Timer1 (16-bit) in CTC mode with Prescaler N = 256 is used to generate an exact 1.000-second interrupt. What value must be loaded into OCR1A?',
    options: [
      '31250',
      '31249',
      '15624',
      '7812'
    ],
    answer: 1,
    exp: 'f_tick = 8,000,000 / 256 = 31,250 Hz (exact!). For 1.000 second we need 31,250 ticks. In CTC mode, OCR1A = Ticks − 1 = 31,250 − 1 = 31,249 (0x7A11) with 0.00% timing error.'
  },
  {
    id: 'q11',
    topic: 'Timers',
    tag: 'Final',
    q: 'Timer0 runs in 8-bit Fast PWM (non-inverting, TOP=255) at F_CPU = 8 MHz with Prescaler N = 64 and OCR0A = 63. What are the PWM frequency and approximate duty cycle?',
    options: [
      '488.28 Hz, 25% duty cycle',
      '976.56 Hz, 25% duty cycle',
      '488.28 Hz, 50% duty cycle',
      '244.14 Hz, 75% duty cycle'
    ],
    answer: 0,
    exp: 'f_PWM = F_CPU / (N × 256) = 8,000,000 / (64 × 256) = 488.28 Hz. Duty cycle = (OCR0A + 1) / 256 = 64 / 256 = 25%.'
  },
  {
    id: 'q12',
    topic: 'Interrupts',
    tag: 'Final',
    q: 'What happens if a student accidentally ends an AVR Interrupt Service Routine (ISR) with RET instead of RETI?',
    options: [
      'The stack pointer overflows immediately',
      'The CPU returns to main code, but the I-bit in SREG remains 0 so NO further interrupts can fire',
      'The CPU jumps back to vector 0x0000 (Reset)',
      'Nothing — RET and RETI are identical aliases'
    ],
    answer: 1,
    exp: 'Entering an ISR automatically clears SREG bit 7 (I=0) to prevent unwanted nested interrupts. Only RETI restores I=1 upon return. Using RET leaves global interrupts permanently disabled!'
  },
  {
    id: 'q13',
    topic: 'UART',
    tag: 'Final',
    q: 'Configure USART0 on ATmega324P for 9600 bps, Asynchronous Normal Speed (U2X0 = 0), at F_CPU = 8 MHz. What is the integer value of UBRR0?',
    options: [
      '51',
      '52',
      '103',
      '25'
    ],
    answer: 0,
    exp: 'UBRR0 = round(8,000,000 / (16 × 9600) − 1) = round(52.083 − 1) = round(51.083) = 51 (0x0033). Actual baud = 9615.4 bps (+0.16% error — well within ±2%). Note: 103 is for 16 MHz or U2X0=1!'
  },
  {
    id: 'q14',
    topic: 'UART',
    tag: 'Final',
    q: 'Why does 115200 bps at F_CPU = 8 MHz with U2X0 = 0 fail reliably in HCMUT Lab 3, and how do you fix it?',
    options: [
      'UBRR0 overflows 12 bits; fix by lowering F_CPU',
      'UBRR0 = 3 gives +8.5% baud error (> ±2% tolerance); fix by setting U2X0 = 1 (UBRR0 = 8, −3.5%) or using an 11.0592 MHz crystal (0.0% error)',
      'ATmega324P USART0 max baud rate is 38400 bps',
      'You must enable 2 stop bits in UCSR0C'
    ],
    answer: 1,
    exp: 'At 8 MHz, U2X0=0: UBRR0 = 8e6/(16×115200) − 1 = 3.34 → 3, yielding 125,000 bps (+8.5% error, causing framing errors!). Enabling U2X0=1 cuts error significantly, and an 11.0592 MHz crystal divides evenly into standard baud rates with 0.0% error.'
  },
  {
    id: 'q15',
    topic: 'ADC',
    tag: 'Final',
    q: 'With F_CPU = 8 MHz, which ADC prescaler values keep the ATmega324P ADC clock inside the recommended 50 kHz – 200 kHz range?',
    options: [
      '÷16 and ÷32',
      '÷64 (125 kHz) and ÷128 (62.5 kHz)',
      '÷8 (1 MHz) and ÷16 (500 kHz)',
      'Only ÷128'
    ],
    answer: 1,
    exp: '8 MHz / 64 = 125 kHz (inside 50–200 kHz) and 8 MHz / 128 = 62.5 kHz (inside 50–200 kHz). ÷32 gives 250 kHz (too fast for 10-bit accuracy).'
  },
  {
    id: 'q16',
    topic: 'ADC',
    tag: 'Final',
    q: 'An LM35 temperature sensor outputs 10 mV/°C. At 35°C (V_in = 0.35 V), it connects to ADC0 with Internal V_ref = 2.56 V (10-bit, ADLAR = 0). What is the digital ADC output?',
    options: [
      '140',
      '71',
      '350',
      '280'
    ],
    answer: 0,
    exp: 'Step size = 2.56 V / 1024 = 2.5 mV/LSB! So ADC = 350 mV / 2.5 mV = 140 (0x08C). Notice why HCMUT labs love Internal 2.56V with LM35: every 4 ADC counts equals exactly 1°C (10 mV / 2.5 mV = 4)!'
  },
  {
    id: 'q17',
    topic: 'ADC',
    tag: 'Final',
    q: 'If ADMUX = 0x63 (0b01100011) on ATmega324P, what is configured?',
    options: [
      'Vref = AVCC (5V), ADLAR = 1 (Left-Adjusted), Channel = ADC3 (PA3)',
      'Vref = Internal 2.56V, ADLAR = 0 (Right-Adjusted), Channel = ADC3 (PA3)',
      'Vref = AVCC (5V), ADLAR = 0 (Right-Adjusted), Channel = ADC3 (PA3)',
      'Vref = External AREF, ADLAR = 1 (Left-Adjusted), Channel = ADC6 (PA6)'
    ],
    answer: 0,
    exp: 'ADMUX = 0b01_1_00011 → REFS1:0 = 01 (AVCC with external cap at AREF), ADLAR = 1 (Left-Adjusted), MUX4:0 = 00011 (Single-ended Channel ADC3 on PA3).'
  },
  {
    id: 'q18',
    topic: 'Interfacing',
    tag: 'Final',
    q: 'When scanning a 4×4 Matrix Keypad connected to PORTC (rows PC0–PC3 outputs, cols PC4–PC7 inputs with pull-ups), how do you detect which key in Row 0 is pressed?',
    options: [
      'Drive PC0 = HIGH, PC1–PC3 = LOW, then check which column bit in PINC is HIGH',
      'Drive PC0 = LOW, PC1–PC3 = HIGH, then check which column bit in PINC reads LOW (0)',
      'Set all 8 pins of DDRC as inputs and read PORTC',
      'Toggle DDRC with 0xFF and read PINC'
    ],
    answer: 1,
    exp: 'With column pull-ups enabled, idle columns read HIGH (1). Pulling one row LOW (PC0=0, others 1) pulls the pressed key’s column LOW through the closed switch, so checking which bit of PINC[7:4] is 0 identifies the exact column.'
  }
];
