import net from 'node:net'
import { randomUUID } from 'node:crypto'
import { Writable } from 'node:stream'

const users = new Map()

const notifySubscribers = (socketId: string, data: string) => {
  ;[...users.values()]
    .filter(userSocket => userSocket.id !== socketId)
    .forEach(userSocket => userSocket.write(data))

}

const streamBroadcaster = (socket: net.Socket) => {
  return new Writable({
    write(chunk, enc, callback) {
      const data = JSON.stringify({
        message: chunk.toString(),
        id: socket.id.slice(0, 4)
      })

      notifySubscribers(socket.id, data)

      callback(null)
    }
  })
}

const server = net
  .createServer((socket) => {
    socket.pipe(streamBroadcaster(socket))
  })

server.on('connection', socket => {
  socket.id = randomUUID()
  console.log('new connection!', socket.id)

  users.set(socket.id, socket)

  socket.write(JSON.stringify({
    id: socket.id.slice(0, 4)
  }))

  socket.on('close', () => {
    console.log('disconnected!', socket.id)
    users.delete(socket.id)
  })
})


server.listen(3000, () => console.log('server is running at 3000'))


