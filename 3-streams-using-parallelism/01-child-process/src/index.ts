import { readdir } from 'node:fs/promises'
import { createWriteStream } from 'node:fs'
import { ChildProcess, fork } from 'node:child_process'
import { Readable, PassThrough } from 'node:stream'
import { pipeline } from 'node:stream/promises'

const output = createWriteStream('./database/output-gmail.ndjson')

console.time('child-processes')

function merge(readableStreams: Readable[]) {
  let passThrough = new PassThrough()
  let waiting = readableStreams.length

  for (const readableStream of readableStreams) {
    readableStream
      .pipe(passThrough, { end: false })

    readableStream.once('end', () => {
      waiting--

      if (waiting === 0) passThrough.emit('end')
    })
  }

  return passThrough
}

function setupChildProcessAsStream(cp: ChildProcess, pathToFile: string) {
  const stream = new Readable({
    read() { }
  })

  // Listen answer from child process and push it to stream
  cp.on('message', ({ status, message }: { status: string, message: Object }) => {
    if (status === 'error') {
      console.log({
        msg: 'got an error!',
        file: pathToFile,
        pid: cp.pid,
        message
      })

      // this will make our stream for this file stop
      stream.push(null)
      return
    }

    stream.push(JSON.stringify({
      ...message,
      file: pathToFile,
      pid: cp.pid,
    }).concat("\n"))
  })

  // Send "job" to the child process (run it)
  cp.send(pathToFile)

  return stream
}

const initializeChildProcessStreams = async () => {
  const backgroundJobPath = './src/background.job.ts'

  const files = (await readdir('./database'))
    .filter(item => !item.includes('output'))

  const counters = {} as Record<string, { counter: number }>
  const childProcessesStreams = []

  for (const file of files) {
    const cp = fork(backgroundJobPath, [], {
      silent: false
    })

    counters[cp.pid!] = { counter: 1 }

    // Initialize and run child process
    const stream = setupChildProcessAsStream(cp, `./database/${file}`)

    childProcessesStreams.push(stream)
  }

  return { childProcessesStreams, counters }
}

const { childProcessesStreams, counters } = await initializeChildProcessStreams()
const allStreams = merge(childProcessesStreams)

await pipeline(
  allStreams,
  async function* (source) {
    for await (const chunk of source) {
      for (const line of chunk.toString().trim().split('\n')) {
        const { file, ...data } = JSON.parse(line)
        const counter = counters[data.pid].counter++
        console.log(`${file} found ${counter} so far...`)
        yield JSON.stringify(data).concat('\n')
      }
    }
  },
  output
)

console.timeEnd('child-processes')
