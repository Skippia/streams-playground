import net, { Socket } from 'node:net'
import { randomUUID } from 'node:crypto'
import { Writable } from 'node:stream'

const connectionsMap = new Map<string, Socket>()

const broadcastMessage = (currentSocketId: string) => new Writable({
  write(chunk, encoding, callback) {
    /**
     * Get message which client typed in terminal
     */
    const message = chunk.toString();

    [...connectionsMap.values()]
      .filter(socket => socket.id !== currentSocketId)
      .forEach(socket => {
        const data = JSON.stringify({
          message,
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
  /**
   * We get client's socket (duplex stream).
   * Then we pipe this socket to writable stream which 
   * just broadcast each following message into each another socket
   */
  socket.pipe(broadcastMessage(socket.id))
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
