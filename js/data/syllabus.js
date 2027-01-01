// HCMUT Microprocessor (Vi Xu Ly - EE2005 / EE2039 / EE3413) Curriculum & ATmega324P Hardware Data

export const SYLLABUS_MODULES = [
  {
    id: 'm1',
    code: 'Module 1',
    title: 'Microprocessor Fundamentals',
    vi: 'Tổng quan hệ Vi Xử Lý',
    examTag: 'Midterm',
    color: 'blue',
    topics: [
      { id: 'm1-t1', text: 'CPU architecture: ALU, Control Unit, Registers, Bus system (Address / Data / Control)' },
      { id: 'm1-t2', text: 'Von Neumann vs. Harvard architecture & RISC vs. CISC principles' },
      { id: 'm1-t3', text: 'Number systems: Binary, Hex, Two’s Complement, BCD, ASCII & Endianness' },
      { id: 'm1-t4', text: 'Memory decoding, ROM/RAM/EEPROM hierarchy & Fetch-Decode-Execute pipeline' }
    ]
  },
  {
    id: 'm2',
    code: 'Module 2',
    title: 'AVR ATmega324P Architecture',
    vi: 'Kiến trúc vi điều khiển ATmega324P',
    examTag: 'Midterm',
    color: 'purple',
    topics: [
      { id: 'm2-t1', text: '32 KB Flash (16K × 16-bit), 2 KB Internal SRAM (0x0100–0x08FF), 1 KB EEPROM' },
      { id: 'm2-t2', text: '32 General-Purpose Registers (R0–R31), X/Y/Z 16-bit index pairs, SP & PC' },
      { id: 'm2-t3', text: 'Status Register SREG flags (I, T, H, S, V, N, Z, C) and arithmetic flag behavior' },
      { id: 'm2-t4', text: 'I/O Ports PA–PD: DDRx, PORTx, PINx registers & internal pull-up resistors' }
    ]
  },
  {
    id: 'm3',
    code: 'Module 3',
    title: 'AVR Instruction Set & Assembly / C',
    vi: 'Tập lệnh AVR & Lập trình Hợp ngữ / C',
    examTag: 'Midterm + Final',
    color: 'amber',
    topics: [
      { id: 'm3-t1', text: 'Addressing modes: Immediate, Direct (LDS/STS), I/O (IN/OUT), Indirect (LD/ST with X/Y/Z)' },
      { id: 'm3-t2', text: 'Arithmetic, logic, bit-manipulation (SBI/CBI/SBIS/SBIC), shifts & rotates' },
      { id: 'm3-t3', text: 'Branching, Subroutines (RCALL/CALL/RET), Stack operations (PUSH/POP) & RAMEND init' },
      { id: 'm3-t4', text: 'Exact software delay loop cycle counting & Embedded C (avr-gcc) port idioms' }
    ]
  },
  {
    id: 'm4',
    code: 'Module 4',
    title: 'Interrupts, Timers, UART & ADC',
    vi: 'Ngắt, Bộ định thời, Truyền nối tiếp & ADC',
    examTag: 'Final (High Weight)',
    color: 'green',
    topics: [
      { id: 'm4-t1', text: 'Interrupt vectors, Global Interrupt Enable (SEI/CLI), External INT0/1/2 & Pin Change PCINT' },
      { id: 'm4-t2', text: 'Timer0/2 (8-bit) & Timer1 (16-bit): Normal, CTC, Fast PWM, Phase Correct PWM & Prescalers' },
      { id: 'm4-t3', text: 'USART0/1: Baud rate (UBRR0), UCSR0A/B/C frame format, Polling (UDRE/RXC) vs. ISR' },
      { id: 'm4-t4', text: '10-bit ADC on Port A: ADMUX, ADCSRA, 50–200 kHz ADC clock, ADLAR, Vref & quantization' }
    ]
  },
  {
    id: 'm5',
    code: 'Module 5',
    title: 'Hardware Interfacing & HCMUT Labs',
    vi: 'Giao tiếp ngoại vi & Thí nghiệm Bách Khoa',
    examTag: 'Labs + Final',
    color: 'red',
    topics: [
      { id: 'm5-t1', text: 'LEDs, active-low push-buttons, software debouncing & 4×4 Matrix Keypad scanning' },
      { id: 'm5-t2', text: '7-Segment LED multiplexing (Common Cathode/Anode) & 74HC595 / 74HC573 latches' },
      { id: 'm5-t3', text: '16×2 Character LCD (HD44780) in 4-bit / 8-bit mode (RS, RW, E timing)' },
      { id: 'm5-t4', text: 'SPI, TWI (I2C) bus interfacing (RTC / EEPROM) & DC / Stepper motor PWM control' }
    ]
  }
];

export const HCMUT_LABS = [
  {
    num: 'Lab 1',
    title: 'GPIO, Buttons & LEDs',
    vi: 'Cổng xuất nhập cơ bản',
    skills: 'DDRx/PORTx/PINx, bit-masking, debouncing, Assembly & C',
    simPreset: 'button-led'
  },
  {
    num: 'Lab 2',
    title: '7-Segment & Timers / PWM',
    vi: 'LED 7 đoạn & Timer/PWM',
    skills: '7-seg lookup table, Timer0/1 CTC delays, Fast PWM waveform',
    simPreset: 'seven-seg'
  },
  {
    num: 'Lab 3',
    title: 'USART Serial & Interrupts',
    vi: 'Giao tiếp UART & Ngắt',
    skills: 'UBRR0 baud setup, RXC/UDRE polling & ISR, terminal echo',
    viewTarget: 'peripherals'
  },
  {
    num: 'Lab 4',
    title: '10-bit ADC, LCD & Motors',
    vi: 'ADC, LCD 16×2 & Động cơ',
    skills: 'ADC0 sensor read, scaling mV, LCD display, PWM speed control',
    viewTarget: 'peripherals'
  }
];

// Accurate 40-pin PDIP ATmega324P Pinout (Pins 1–20 left top-to-bottom, Pins 40–21 right top-to-bottom)
export const ATMEGA324P_PINS = [
  // Left side (1..20)
  { num: 1, name: 'PB0', alt: 'XCK0 / T0 / PCINT8', groups: ['gpio', 'timer', 'usart', 'int'], port: 'PORTB', bit: 0, desc: 'Port B Bit 0 · USART0 external clock (XCK0), Timer0 external counter input (T0), Pin Change Interrupt 8.' },
  { num: 2, name: 'PB1', alt: 'T1 / CLKO / PCINT9', groups: ['gpio', 'timer', 'int'], port: 'PORTB', bit: 1, desc: 'Port B Bit 1 · Timer1 external counter input (T1), System Clock Output (CLKO), PCINT9.' },
  { num: 3, name: 'PB2', alt: 'INT2 / AIN0 / PCINT10', groups: ['gpio', 'int'], port: 'PORTB', bit: 2, desc: 'Port B Bit 2 · External Interrupt 2 (INT2), Analog Comparator Positive Input (AIN0), PCINT10.' },
  { num: 4, name: 'PB3', alt: 'OC0A / AIN1 / PCINT11', groups: ['gpio', 'timer', 'int'], port: 'PORTB', bit: 3, desc: 'Port B Bit 3 · Timer0 Output Compare Match A (OC0A / PWM), Analog Comparator Negative Input (AIN1).' },
  { num: 5, name: 'PB4', alt: 'SS / OC0B / PCINT12', groups: ['gpio', 'spi', 'timer', 'int'], port: 'PORTB', bit: 4, desc: 'Port B Bit 4 · SPI Slave Select (SS), Timer0 Output Compare Match B (OC0B / PWM), PCINT12.' },
  { num: 6, name: 'PB5', alt: 'MOSI / PCINT13', groups: ['gpio', 'spi', 'int'], port: 'PORTB', bit: 5, desc: 'Port B Bit 5 · SPI Master Out Slave In (MOSI) & In-System Programming (ISP) data line.' },
  { num: 7, name: 'PB6', alt: 'MISO / PCINT14', groups: ['gpio', 'spi', 'int'], port: 'PORTB', bit: 6, desc: 'Port B Bit 6 · SPI Master In Slave Out (MISO) & ISP programming line.' },
  { num: 8, name: 'PB7', alt: 'SCK / PCINT15', groups: ['gpio', 'spi', 'int'], port: 'PORTB', bit: 7, desc: 'Port B Bit 7 · SPI Serial Clock (SCK) & ISP clock line.' },
  { num: 9, name: 'RESET', alt: 'Active-Low Reset', groups: ['power'], port: null, bit: null, desc: 'Active-low external Reset input. Typically pulled up to VCC with a 10 kΩ resistor + reset pushbutton to GND.' },
  { num: 10, name: 'VCC', alt: '+5V Digital Supply', groups: ['power'], port: null, bit: null, desc: 'Digital Supply Voltage (+2.7V to +5.5V; HCMUT Trainer Kit runs at +5V).' },
  { num: 11, name: 'GND', alt: 'Ground (0V)', groups: ['power'], port: null, bit: null, desc: 'Digital Ground reference (0V).' },
  { num: 12, name: 'XTAL2', alt: 'Crystal Oscillator Out', groups: ['power'], port: null, bit: null, desc: 'Output from inverting Oscillator amplifier. Connects to 8 MHz crystal + 22 pF load capacitor on HCMUT kit.' },
  { num: 13, name: 'XTAL1', alt: 'Crystal Oscillator In', groups: ['power'], port: null, bit: null, desc: 'Input to inverting Oscillator amplifier and internal clock operating circuit.' },
  { num: 14, name: 'PD0', alt: 'RXD0 / PCINT24', groups: ['gpio', 'usart', 'int'], port: 'PORTD', bit: 0, desc: 'Port D Bit 0 · USART0 Receive Data (RXD0). Primary serial RX used in HCMUT Lab 3.' },
  { num: 15, name: 'PD1', alt: 'TXD0 / PCINT25', groups: ['gpio', 'usart', 'int'], port: 'PORTD', bit: 1, desc: 'Port D Bit 1 · USART0 Transmit Data (TXD0). Primary serial TX connected to USB-UART bridge.' },
  { num: 16, name: 'PD2', alt: 'RXD1 / INT0 / PCINT26', groups: ['gpio', 'usart', 'int'], port: 'PORTD', bit: 2, desc: 'Port D Bit 2 · External Interrupt 0 (INT0 — highest priority external IRQ) & USART1 RXD1.' },
  { num: 17, name: 'PD3', alt: 'TXD1 / INT1 / PCINT27', groups: ['gpio', 'usart', 'int'], port: 'PORTD', bit: 3, desc: 'Port D Bit 3 · External Interrupt 1 (INT1) & USART1 TXD1.' },
  { num: 18, name: 'PD4', alt: 'XCK1 / OC1B / PCINT28', groups: ['gpio', 'timer', 'usart', 'int'], port: 'PORTD', bit: 4, desc: 'Port D Bit 4 · Timer1 Output Compare B (OC1B / 16-bit PWM) & USART1 XCK1.' },
  { num: 19, name: 'PD5', alt: 'OC1A / PCINT29', groups: ['gpio', 'timer', 'int'], port: 'PORTD', bit: 5, desc: 'Port D Bit 5 · Timer1 Output Compare A (OC1A / 16-bit PWM output for servos & DC motors).' },
  { num: 20, name: 'PD6', alt: 'OC2B / ICP1 / PCINT30', groups: ['gpio', 'timer', 'int'], port: 'PORTD', bit: 6, desc: 'Port D Bit 6 · Timer1 Input Capture Pin (ICP1) & Timer2 Output Compare B (OC2B).' },

  // Right side (40 down to 21, stored in pin number order 21..40)
  { num: 21, name: 'PD7', alt: 'OC2A / PCINT31', groups: ['gpio', 'timer', 'int'], port: 'PORTD', bit: 7, desc: 'Port D Bit 7 · Timer2 Output Compare A (OC2A / 8-bit PWM output), PCINT31.' },
  { num: 22, name: 'PC0', alt: 'SCL / PCINT16', groups: ['gpio', 'i2c', 'int'], port: 'PORTC', bit: 0, desc: 'Port C Bit 0 · Two-Wire Interface (I2C) Serial Clock (SCL). Needs external pull-up (4.7 kΩ).' },
  { num: 23, name: 'PC1', alt: 'SDA / PCINT17', groups: ['gpio', 'i2c', 'int'], port: 'PORTC', bit: 1, desc: 'Port C Bit 1 · Two-Wire Interface (I2C) Serial Data (SDA). Used with DS1307 RTC / 24Cxx EEPROM.' },
  { num: 24, name: 'PC2', alt: 'TCK / PCINT18', groups: ['gpio', 'int'], port: 'PORTC', bit: 2, desc: 'Port C Bit 2 · JTAG Test Clock (TCK). Note: Disable JTAG fuse/JTD bit in MCUCR if using PC2–PC5 as GPIO!' },
  { num: 25, name: 'PC3', alt: 'TMS / PCINT19', groups: ['gpio', 'int'], port: 'PORTC', bit: 3, desc: 'Port C Bit 3 · JTAG Test Mode Select (TMS). Common HCMUT lab trap: JTAGEN fuse is enabled by default!' },
  { num: 26, name: 'PC4', alt: 'TDO / PCINT20', groups: ['gpio', 'int'], port: 'PORTC', bit: 4, desc: 'Port C Bit 4 · JTAG Test Data Out (TDO). Must write JTD=1 twice within 4 cycles if JTAGEN is set.' },
  { num: 27, name: 'PC5', alt: 'TDI / PCINT21', groups: ['gpio', 'int'], port: 'PORTC', bit: 5, desc: 'Port C Bit 5 · JTAG Test Data In (TDI) & PCINT21.' },
  { num: 28, name: 'PC6', alt: 'TOSC1 / PCINT22', groups: ['gpio', 'timer', 'int'], port: 'PORTC', bit: 6, desc: 'Port C Bit 6 · Timer2 Asynchronous Oscillator Pin 1 (32.768 kHz watch crystal for RTC).' },
  { num: 29, name: 'PC7', alt: 'TOSC2 / PCINT23', groups: ['gpio', 'timer', 'int'], port: 'PORTC', bit: 7, desc: 'Port C Bit 7 · Timer2 Asynchronous Oscillator Pin 2.' },
  { num: 30, name: 'AVCC', alt: 'Analog Supply (+5V)', groups: ['power', 'adc'], port: null, bit: null, desc: 'Supply voltage pin for Port A and the 10-bit ADC. Must be externally connected to VCC (ideally via LC low-pass filter).' },
  { num: 31, name: 'GND', alt: 'Analog Ground (0V)', groups: ['power', 'adc'], port: null, bit: null, desc: 'Ground reference for Port A & ADC.' },
  { num: 32, name: 'AREF', alt: 'Analog Reference', groups: ['power', 'adc'], port: null, bit: null, desc: 'External Analog Reference pin for ADC. Decouple with a 100 nF capacitor to GND when using AVCC or internal Vref.' },
  { num: 33, name: 'PA7', alt: 'ADC7 / PCINT7', groups: ['gpio', 'adc', 'int'], port: 'PORTA', bit: 7, desc: 'Port A Bit 7 · 10-bit ADC Channel 7 input & PCINT7.' },
  { num: 34, name: 'PA6', alt: 'ADC6 / PCINT6', groups: ['gpio', 'adc', 'int'], port: 'PORTA', bit: 6, desc: 'Port A Bit 6 · 10-bit ADC Channel 6 input & PCINT6.' },
  { num: 35, name: 'PA5', alt: 'ADC5 / PCINT5', groups: ['gpio', 'adc', 'int'], port: 'PORTA', bit: 5, desc: 'Port A Bit 5 · 10-bit ADC Channel 5 input & PCINT5.' },
  { num: 36, name: 'PA4', alt: 'ADC4 / PCINT4', groups: ['gpio', 'adc', 'int'], port: 'PORTA', bit: 4, desc: 'Port A Bit 4 · 10-bit ADC Channel 4 input & PCINT4.' },
  { num: 37, name: 'PA3', alt: 'ADC3 / PCINT3', groups: ['gpio', 'adc', 'int'], port: 'PORTA', bit: 3, desc: 'Port A Bit 3 · 10-bit ADC Channel 3 input & PCINT3.' },
  { num: 38, name: 'PA2', alt: 'ADC2 / PCINT2', groups: ['gpio', 'adc', 'int'], port: 'PORTA', bit: 2, desc: 'Port A Bit 2 · 10-bit ADC Channel 2 input & PCINT2.' },
  { num: 39, name: 'PA1', alt: 'ADC1 / PCINT1', groups: ['gpio', 'adc', 'int'], port: 'PORTA', bit: 1, desc: 'Port A Bit 1 · 10-bit ADC Channel 1 input & PCINT1.' },
  { num: 40, name: 'PA0', alt: 'ADC0 / PCINT0', groups: ['gpio', 'adc', 'int'], port: 'PORTA', bit: 0, desc: 'Port A Bit 0 · 10-bit ADC Channel 0 (default LM35 / potentiometer channel in HCMUT Lab 4).' }
];

export const MEMORY_REGIONS = [
  { name: '32 General Purpose Registers (R0–R31)', range: '0x0000 – 0x001F', size: '32 Bytes', color: 'blue', note: 'Direct ALU access. R16–R31 support immediate ops (LDI, CPI, ANDI). X=R27:26, Y=R29:28, Z=R31:30.' },
  { name: 'Standard I/O Registers', range: '0x0020 – 0x005F', size: '64 Bytes', color: 'green', note: 'Accessible via IN/OUT (I/O addr 0x00–0x3F). First 32 I/O regs (0x00–0x1F) support SBI/CBI/SBIS/SBIC!' },
  { name: 'Extended I/O Registers', range: '0x0060 – 0x00FF', size: '160 Bytes', color: 'amber', note: 'USART0/1 (UCSR0A/B/C, UDR0), ADC (ADMUX, ADCSRA), Timer1/2 control regs. Must use LDS/STS in Assembly!' },
  { name: 'Internal SRAM (Data & Stack)', range: '0x0100 – 0x08FF', size: '2048 Bytes (2 KB)', color: 'purple', note: 'Variables grow upward from 0x0100; Hardware Stack grows DOWNWARD from RAMEND = 0x08FF.' }
];

export const SREG_BITS = [
  { bit: 7, name: 'I', full: 'Global Interrupt Enable', desc: 'Must be 1 (via SEI) for any maskable interrupt to execute. Automatically cleared on ISR entry, restored by RETI.' },
  { bit: 6, name: 'T', full: 'Bit Copy Storage', desc: 'Temporary 1-bit storage used by BLD (load bit from T) and BST (store bit to T).' },
  { bit: 5, name: 'H', full: 'Half Carry Flag', desc: 'Carry out of bit 3 (lower nibble). Used for BCD arithmetic.' },
  { bit: 4, name: 'S', full: 'Sign Flag (N ⊕ V)', desc: 'Always equals N XOR V. Reflects the true sign of signed 2’s complement results even on overflow.' },
  { bit: 3, name: 'V', full: 'Two’s Complement Overflow', desc: 'Set when a signed arithmetic operation overflows the -128..+127 range.' },
  { bit: 2, name: 'N', full: 'Negative Flag', desc: 'Copy of bit 7 (MSB) of the result.' },
  { bit: 1, name: 'Z', full: 'Zero Flag', desc: 'Set to 1 when the ALU result equals 0x00. Tested by BREQ / BRNE.' },
  { bit: 0, name: 'C', full: 'Carry Flag', desc: 'Unsigned carry-out or borrow. Tested by BRCS/BRLO and BRCC/BRSH; shifts through ROL/ROR.' }
];

export const SEVEN_SEG_TABLE = [
  { digit: '0', cc: '0x3F', ca: '0xC0', segs: 'a b c d e f' },
  { digit: '1', cc: '0x06', ca: '0xF9', segs: 'b c' },
  { digit: '2', cc: '0x5B', ca: '0xA4', segs: 'a b d e g' },
  { digit: '3', cc: '0x4F', ca: '0xB0', segs: 'a b c d g' },
  { digit: '4', cc: '0x66', ca: '0x99', segs: 'b c f g' },
  { digit: '5', cc: '0x6D', ca: '0x92', segs: 'a c d f g' },
  { digit: '6', cc: '0x7D', ca: '0x82', segs: 'a c d e f g' },
  { digit: '7', cc: '0x07', ca: '0xF8', segs: 'a b c' },
  { digit: '8', cc: '0x7F', ca: '0x80', segs: 'a b c d e f g' },
  { digit: '9', cc: '0x6F', ca: '0x90', segs: 'a b c d f g' }
];
