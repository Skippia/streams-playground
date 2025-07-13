import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { setTimeout } from 'node:timers'

const API_URL = 'http://localhost:3000'

function getController() { return new AbortController() }

async function* consumeAPIGen(signal: AbortSignal) {
  const response = await fetch(API_URL, {
    signal
  })

  const reader = response!.body!.getReader()

  let done = false

  do {
    const res = await reader.read()
    done = res.done

    if (done) break

    const data = Buffer.from(res.value!).toString('utf8').split('\n')

    for (const item of data) {
      if (!item) continue
      yield item
    }
  }
  while (!done)
}

async function* print(stream: AsyncIterable<Buffer>) {
  for await (const chunk of stream) {
    console.log(chunk.toString())
  }
}

async function initialize(signal: AbortSignal) {
  try {
    const readableStream = Readable.from(consumeAPIGen(signal))

    await pipeline(
      readableStream,
      print,
      { signal }
    )
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code !== 'ABORT_ERR') throw error
  }
}

let abortController = getController()

initialize(abortController.signal)


setTimeout(() => {
  console.log('abort operation in 500ms')
  abortController.abort()
}, 500)

setTimeout(() => {
  console.log('continue operation in 1ms')
  abortController = getController()
  initialize(abortController.signal)
}, 1000)

setTimeout(() => {
  console.log('abort operation in 1500ms')
  abortController.abort()
}, 1500)

