// Generate file
// for i in `seq 1 20`; do node -e "process.stdout.write('hello world'.repeat(1e7))" >> big.file; done

import { createReadStream, read } from 'node:fs'
import fs from 'node:fs/promises'
import path from 'node:path'

const __dirname = import.meta.dirname

const pathToBigFile = path.join(__dirname, 'big.file')

//! throws file size (2530000000) is greater than 2 GiB
try {
  const fileContent = (await fs.readFile(pathToBigFile)).toString()
} catch (err) {
  console.error(err.message)
}

const readableStream = createReadStream(pathToBigFile)

// By default chunk is 65k
readableStream.on('data', chunk => {
  console.log('chunk is', chunk.byteLength)
})
