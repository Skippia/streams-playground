import fs from 'node:fs/promises'
import path from 'node:path'

const __dirname = import.meta.dirname

const data = (await fs.readFile(path.join(__dirname, './file.txt'))).toString().split('\n')

const LINES_PER_ITERATION = 4
const TOTAL_LOOP_ITERATIONS = data.length / LINES_PER_ITERATION


for (let i = 0; i < TOTAL_LOOP_ITERATIONS; i++) {
  const chunk = data.slice(i * LINES_PER_ITERATION, (i + 1) * LINES_PER_ITERATION).join('\n')

  const buffer = Buffer.from(chunk)
  const bufferData = buffer.toString().split(`\n`)
  const amountOfBytes = buffer.byteLength

  console.log(`processing: ${bufferData}, lines: ${bufferData.length}, bytes: ${amountOfBytes}`)
}
