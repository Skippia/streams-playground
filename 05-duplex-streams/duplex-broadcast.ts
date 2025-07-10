import {
  Duplex,
  PassThrough,
  Writable
} from 'node:stream'
import {
  createReadStream,
  createWriteStream
} from 'node:fs'
import fs from 'node:fs/promises'

import {
  randomUUID
} from 'node:crypto'

const clients = [randomUUID(), randomUUID()]
  .map(id => {
    return new Writable({
      async write(chunk, enc, callback) {
        console.log(`[${id}] bytes: ${chunk.length}, received a message at: ${new Date().toISOString()}`)
        
        await fs.appendFile(`./output-${id}.txt`, chunk)
        callback()
      }
    })
  })

const broadcaster = new PassThrough()

broadcaster.on('data', (chunk) => {
  clients.forEach((client, index) => {
    if (client.writableEnded) {
      delete clients[index]
      return;
    }

    client.write(chunk)
  })
})

const duplexStream = Duplex.from({
  readable: createReadStream('./big.file'),
  // writable: createWriteStream('./output2.txt')
})

duplexStream
  .pipe(broadcaster)
  // .pipe(duplexStream)

