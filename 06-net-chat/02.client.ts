import net from 'node:net'
import { Writable, PassThrough } from 'node:stream'

import readline from 'node:readline'

function log(message: string) {
  readline.cursorTo(process.stdout, 0)
  process.stdout.write(message)
}

const resetChatAfterSent = new PassThrough()

resetChatAfterSent.on('data', _ => {
  log('type: ')
})


const socket = net.connect({ port: 3000 })

const inputStream = process.stdin
const outputStream = new Writable({
  write(chunk, enc, callback) {
    const {
      id, message
    } = JSON.parse(chunk)

    if (message) log(`reply from ${id}: ${message}`)
    else log(`my username: ${id}\n`)

    log(`type: `)

    callback()
  }
})

inputStream
  .pipe(resetChatAfterSent)
  .pipe(socket)
  .pipe(outputStream)
