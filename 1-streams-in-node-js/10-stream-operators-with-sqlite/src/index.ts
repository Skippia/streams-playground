import sqlite3 from 'sqlite3'
import {
  Readable
} from 'node:stream'
import {
  pipeline
} from 'node:stream/promises'
import {
  promisify
} from 'node:util'
import { createWriteStream } from 'node:fs'

const connection = sqlite3.verbose()
const db = new connection.Database('./data/db')

const findAllAsync = promisify(db.all.bind(db))
console.time('sql-to-ndjson')


async function* selectAsStream() {
  const defaultLimit = 100;
  let skip = 0;

  while (true) {
    const data: any = await findAllAsync(
      `SELECT * FROM users LIMIT ${defaultLimit} OFFSET ${skip}`
    )

    skip += defaultLimit

    if (!data.length) break;

    for (const item of data) yield item
  }
}

db.serialize(async () => {
  let processed = 0

  const stream = Readable.from(selectAsStream())
    .map(async (item) => {
      const name = await Promise.resolve(item.name.toUpperCase())
      return {
        ...item,
        name,
        at: new Date().toISOString()
      }
    })
    .map(item => {
      processed++
      return JSON.stringify(item).concat("\n")
    })

  try {
    await pipeline(
      stream,
      createWriteStream('./data/output.ndjson')
    )
  }
  catch (err) {
    console.log('err', err)
  }

  console.log(`\nprocess has finished with  ${processed} items...`)
  console.timeEnd('sql-to-ndjson')

})
