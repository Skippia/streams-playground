import { createServer } from 'node:http'
import { setInterval } from 'node:timers/promises'
import { randomUUID } from 'node:crypto'
import { Readable } from 'node:stream'

async function* readableGen() {
  let counter = 0
  for await (const i of setInterval(40)) {
    // node by default controls the backpressure
    const item = JSON.stringify({
      id: randomUUID(),
      name: `Erick-${Date.now()}`
    }).concat('\n')

    yield item

    if (++counter >= 600) break
  }
}


createServer((request, response) => {
  Readable.from(readableGen())
    .pipe(response)
})
  .listen(3000, () => console.log('app running at 3000'))
