import net from 'node:net'
import { Writable, PassThrough } from 'node:stream'

import readline from 'node:readline'

function log(message: string) {
  readline.cursorTo(process.stdout, 0)
  process.stdout.write(message)
}

const output = new Writable({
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

const resetChatAfterSent = new PassThrough()

resetChatAfterSent.on('data', _ => {
  log('type: ')
})

process.stdin
  .pipe(resetChatAfterSent)
  .pipe(net.connect(3000))
  .pipe(output)

