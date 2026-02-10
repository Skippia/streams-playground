import { createReadStream } from 'node:fs'
import { pipeline } from 'node:stream/promises'
import split from 'split'
import process from 'node:process'

process.once('message', async (pathToFile: string) => {
  try {
    /**
     * 1. Read the file
     * 2. Split the file into lines
     * 3. Process each line (filter only gmail emails)
     */
    await pipeline(
      createReadStream(pathToFile),
      split(),
      async function* (source) {
        for await (const chunk of source) {
          if (!chunk.length) continue

          const item = JSON.parse(chunk)

          if (!item.email.includes('gmail')) continue

          process.send!({
            status: 'success',
            message: item
          })
        }
      }
    )

  } catch (error) {
    process.send!({
      status: 'error',
      message: (error as Error).message
    })
  }
})
