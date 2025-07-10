import { createWriteStream } from 'node:fs'
import { Duplex, Transform } from 'node:stream'

const duplexServer = Duplex({
  objectMode: true,
  write(chunk, enc, callback) {
    console.log(`[writable] saving`, chunk)
    callback()
  },
  read() {
    const everySecond = (intervalContext) => {
      this.counter = this.counter ?? 0

      if (this.counter++ <= 5) {
        this.push(`My name is Andrew[${this.counter}]\n`)
        return;
      }

      clearInterval(intervalContext)
      this.push(null)
    }

    setInterval(function () { everySecond(this) })
  }
})

// triggers only writable channel in duplex stream
duplexServer.write('\t[duplex] hey this is a writable\n')

// triggers only readable channel in duplex stream
duplexServer.push(`\t[duplex] hey this is also a readable\n`)

const transformToUpperCase = Transform({
  objectMode: true,
  transform(chunk, enc, callback) {
    callback(null, chunk.toUpperCase())
  }
})

const outputStream = createWriteStream('./output.txt')
// transformToUpperCase.write(`[transform] hello from writer`)
// // the push method will ignore what you have in the transform function
// transformToUpperCase.push(`[transform] hello from reader`)

// get data from readable channel
duplexServer
  .pipe(transformToUpperCase)
  // it'll redirect all data to the duplex's writable channel
  .pipe(duplexServer)
  .pipe(outputStream)
