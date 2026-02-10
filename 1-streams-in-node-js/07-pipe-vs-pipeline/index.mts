// node -e "process.stdout.write('hello world'.repeat(1e7))" > big.file

import {
  createServer,
  get,
  IncomingMessage
} from 'node:http'
import {
  createReadStream
} from 'node:fs'
import {
  setTimeout
} from 'node:timers/promises'

import { pipeline } from 'node:stream/promises'
import { PassThrough } from 'node:stream'
import { mock } from 'node:test'
import { deepStrictEqual, strictEqual } from 'node:assert'

const fileStream1 = createReadStream('./big.file')
const fileStream2 = createReadStream('./big.file')

createServer((request, response) => {
  console.log('connection received from API 01')
  // can consume partially stream
  fileStream1.pipe(response)
}).listen(3000, () => console.log('running at 3000'))

createServer(async (request, response) => {
  console.log('connection received from API 02')
  // ERR_STREAM_PREMATURE_CLOSE if you don't consume the whole stream!
  await pipeline(
    fileStream2,
    response
  )
}).listen(3001, () => console.log('running at 3001'))

// -------------

await setTimeout(500)

const getHttpStream = (url: string): Promise<IncomingMessage> => new Promise(resolve => {
  get(url, response => resolve(response))
})

const pass = () => new PassThrough()
const streamPipe = await getHttpStream('http://localhost:3000')
streamPipe.pipe(pass())

const streamPipeline = await getHttpStream('http://localhost:3001')
streamPipeline.pipe(pass())

streamPipe.destroy()
streamPipeline.destroy()

const fn = mock.fn((msg: { message: string }) => {
  console.log("stream.pipeline rejects if you don't fully consume it");
  deepStrictEqual(msg.message, 'Premature close');
  process.exit(1);
});

process.on('uncaughtException', fn)

await setTimeout(10)
strictEqual(fn.mock.callCount(), 1, 'expected handler to be called exactly once');
