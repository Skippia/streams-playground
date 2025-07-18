import { createReadStream, read } from 'node:fs'
import { pipeline } from 'node:stream/promises'
import split from 'split'
import { workerData, parentPort } from 'node:worker_threads'

parentPort!.once('message', async (pathToFile: string) => {
  console.log('Run background job: ', pathToFile)


  try {
    const lineStream = createReadStream(pathToFile).pipe(split())

    lineStream.on('data', async (chunk) => {
      if (!chunk.length) return

      const item = JSON.parse(chunk)

      if (!item.email.includes('gmail')) return

      parentPort!.postMessage({
        status: 'success',
        message: item
      })

    })

    await new Promise<void>((resolve, reject) => {
      lineStream.on('end', () => {
        console.log('[2] Filtering stream in worker has been ended')
        resolve()
      })

      lineStream.on('error', reject)
    })

    console.log('[3] Worker has finished its work')

    parentPort!.postMessage({
      status: 'done'
    })

  } catch (error) {
    parentPort!.postMessage({
      status: 'error',
      message: (error as Error).message
    })
  }
})
