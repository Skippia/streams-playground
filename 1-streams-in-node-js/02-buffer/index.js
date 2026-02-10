import { Buffer } from 'buffer'

// #1
const buffer = Buffer.alloc(3)
const anotherBuffer = Buffer.alloc(6)

buffer.fill('hello')
anotherBuffer.fill('guy')

buffer.toString() // 'hel'

anotherBuffer.set(buffer, 1) // insert buffer at index 1 of anotherBuffer

anotherBuffer.toString() // gheluy

// #2

const msg = "Hello there"
const buffer2 = Buffer.from(msg) // equivalent to Buffer.alloc(msg.length).fill(msg)

// #3
const charCodes = []
const bytes = []

for (const letter in msg) {
  const code = msg.charCodeAt(letter)
  const byte = '0x' + Math.abs(code).toString(16)

  // Decimal representation
  charCodes.push(code)
  // Hexadecimal representation
  bytes.push(byte)
}

console.log({
  charCodes,
  bytes,
  charCodesRes: Buffer.from(charCodes).toString(), // the same
  bytesRes: Buffer.from(bytes).toString() // the same
})
