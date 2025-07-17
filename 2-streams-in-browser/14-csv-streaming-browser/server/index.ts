import { createReadStream, read } from 'node:fs'
import { createServer } from 'node:http'
import path from 'node:path'
import { Readable, Transform } from 'node:stream'
import { TransformStream, WritableStream } from 'node:stream/web'
import csvtojson from 'csvtojson'
import { setTimeout } from 'node:timers/promises'
import { buffer } from 'node:stream/consumers'

const __dirname = import.meta.dirname

const corsHeaders = {
  'Access-Control-Allow-Origin': "*",
  'Access-Control-Allow-Methods': "*"
}

const server = createServer(async (req, res) => {
  let counter = 0

  if (req.method === 'OPTIONS') {
    res.writeHead(204, corsHeaders)
    res.end()
    return
  }

  const abortController = new AbortController()

  req.once('close', () => {
    console.log('Abort signal')
    console.log(`connection was closed! ${counter} processed...`)
    abortController.abort()
  })

  if (['GET'].includes(req.method!)) {
    res.writeHead(200, corsHeaders)

    const readable = createReadStream(path.join(__dirname, './animeflv.csv'))

    try {
      await Readable.toWeb(readable)
        .pipeThrough(Transform.toWeb(csvtojson()))
        .pipeThrough(new TransformStream({
          transform: async (chunk, controller) => {
            // Convert Uint8Array into Buffer<string>
            const buffer = Buffer.from(chunk)

            const parsedData = JSON.parse(buffer.toString())

            console.log({
              chunk,
              buffer,
            })

            await setTimeout(100000)

            controller.enqueue(JSON.stringify({
              title: parsedData.title,
              description: parsedData.description,
              url: parsedData.url_anime
            }).concat('\n'))
          },
        }))
        .pipeTo(new WritableStream({
          write(chunk) {
            counter++
            res.write(chunk)
          },
          close() {
            res.end()
          },
          abort(reason) {
          }
        }), {
          signal: abortController.signal
        })
    } catch (err) {
      if (!(err as Error).message.includes('abort')) throw err
    }
  }
})

server.listen(3000, () => console.log(`Server start on 3000`))
