import { pipeline } from 'node:stream/promises'
import { setTimeout } from 'node:timers/promises'

async function* myCustomReadable() {
  yield Buffer.from('This is my')
  await setTimeout(100)
  yield Buffer.from('custom readable!')
}

async function* myCustomTransform(stream: AsyncIterable<Buffer>) {
  for await (const chunk of stream) {
    yield chunk.toString().replace(/\s/g, "_")
  }
}

async function* myCustomDuplex(stream: AsyncIterable<string>) {
  let bytesRead = 0;
  const wholeString = []
  for await (const chunk of stream) {
    console.log('[duplex]', chunk)
    bytesRead += chunk.length
    wholeString.push(chunk)
  }

  yield `wholeString: ${wholeString.join()}`
  yield `bytesRead: ${bytesRead}`
}

async function* myCustomWritable(stream: AsyncIterable<string>) {
  for await (const chunk of stream) {
    console.log('[writable]', chunk)
  }
}

await pipeline(
  myCustomReadable,
  myCustomTransform,
  myCustomDuplex,
  myCustomWritable
)
