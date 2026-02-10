import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

// Mock DOM elements
const start = document.createElement('button')
start.id = 'start'
const stop = document.createElement('button')
stop.id = 'stop'
const cards = document.createElement('main')
cards.id = 'cards'
document.body.append(start, stop, cards)

// Re-import after DOM is set up
let consumeAPI, stopConsumeAPI, parseNDJSON, appendToHTML

beforeEach(async () => {
  cards.innerHTML = ''
  const mod = await import('./index.js')
  
  consumeAPI = mod.consumeAPI
  stopConsumeAPI = mod.stopConsumeAPI
  parseNDJSON = mod.parseNDJSON
  appendToHTML = mod.appendToHTML
})

describe('index.js', () => {
  it('parseNDJSON splits and parses NDJSON correctly', async () => {
    const ndjson = '{"a":1}\n{"b":2}\n{"c":3}'
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(ndjson)
        controller.close()
      }
    })
    const results = []

    await stream
      .pipeThrough(new TextDecoderStream())
      .pipeThrough(parseNDJSON())
      .pipeTo(new WritableStream({
        write(obj) { results.push(obj) }
      }))

    expect(results).toEqual([{ a: 1 }, { b: 2 }])
  })

  it('appendToHTML writes cards to DOM', async () => {
    const ws = appendToHTML(cards)
    
    await ws.write({ title: 'T', description: 'desc', url: 'u' })

    expect(cards.innerHTML).toContain('T')
    expect(cards.innerHTML).toContain('desc')
    expect(cards.innerHTML).toContain('u')
  })

  it('consumeAPI fetches and pipes data', async () => {
    const fakeStream = new ReadableStream({
      start(controller) {
        controller.enqueue('{"title":"A","description":"B","url":"C"}\n')
        controller.close()
      }
    })
    globalThis.fetch = vi.fn().mockResolvedValue({ body: fakeStream })
    
    await consumeAPI()
    
    expect(cards.innerHTML).toContain('A')
    expect(cards.innerHTML).toContain('B')
    expect(cards.innerHTML).toContain('C')
  })
}) 
