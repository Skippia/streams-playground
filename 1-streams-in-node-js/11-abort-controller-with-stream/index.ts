import { pipeline } from 'node:stream/promises'
import { setInterval } from 'node:timers/promises'
import { Readable } from 'node:stream'

async function* myCustomReadableGen() {
  for await (const interval of setInterval(200)) {
    yield Buffer.from(`tick: ${new Date().toISOString()}`)
  }
}

async function* myCustomWritableIterator(stream: AsyncIterable<Buffer>) {
  for await (const chunk of stream) {
    console.log(chunk.toString())
  }
}

const abortController = new AbortController()

abortController.signal.onabort = () => {
  console.log('onabort - hey I was triggered')
}

setTimeout(() => { abortController.abort(); }, 500)

try {

  await pipeline(
    Readable.from(myCustomReadableGen()),
    myCustomWritableIterator,
    { signal: abortController.signal }
  )

} catch (error) {
  if (error instanceof Error && 'code' in error && error.code !== 'ABORT_ERR') throw error
}
