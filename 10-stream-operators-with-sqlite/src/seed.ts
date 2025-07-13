import sqlite from 'sqlite3'
import { faker } from '@faker-js/faker'
import { promisify } from 'node:util'

const sqlite3 = sqlite.verbose()

const db = new sqlite3.Database('./data/db')

const runAsync = promisify(db.run.bind(db))

function generateUser() {
  const user = {
    id: faker.datatype.uuid(),
    name: faker.internet.userName(),
    age: faker.datatype.number({ min: 18, max: 110 }),
    company: faker.company.name(),
  }
  return [user.id, user.name, user.age, user.company]
}


db.serialize(async () => {
  console.time('db-insert')

  db.run("CREATE TABLE users (id TEXT, name TEXT, age NUMBER, company TEXT)")

  const promises = []

  for (let i = 0; i < 100; i++) {
    const user = generateUser()
    promises.push(runAsync(
      `INSERT INTO users(id, name, age, company) VALUES(${user.map(_ => '?').join(',')})`,
      user
    ))
  }

  await Promise.all(promises)

  console.log('finished inserting data', promises.length, 'item')

  db.all("SELECT COUNT(rowid) as counter FROM users", (err, row) => {
    if (err) {
      console.error('error', err)
      return;
    }
    console.log(row)
    console.timeEnd('db-insert')
  })

})
