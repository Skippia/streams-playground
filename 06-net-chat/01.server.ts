import net, { Socket } from 'node:net'
import { randomUUID } from 'node:crypto'
import { Writable } from 'node:stream'

const connectionsMap = new Map<string, Socket>()

const broadcastMessage = (newSocket: Socket) => new Writable({
  write(chunk, encoding, callback) {
    const message = chunk.toString()

      ;[...connectionsMap.values()]
        .filter(socket => socket.id !== newSocket.id)
        .forEach(socket => {
          const data = JSON.stringify({
            message: chunk.toString(),
            id: socket.id.slice(0, 4)
          })

          socket.write(data)
        })
    callback()
  },
})

/**
 * Run each time when new client connects to the server
 */
const server = net.createServer(socket =>
  socket.pipe(broadcastMessage(socket))
)


server.on('connection', socket => {
  socket.id = randomUUID()

  connectionsMap.set(socket.id, socket)

  socket.write(JSON.stringify({
    id: socket.id.slice(0, 4)
  }))

  socket.on('close', () => {
    console.log('disconnected!', socket.id)
    connectionsMap.delete(socket.id)
  })

  console.log(`new connection! ${socket.id}`)
})

server.listen(3000, () => console.log('Server starts on 3000'))
