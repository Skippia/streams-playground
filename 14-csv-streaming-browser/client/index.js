const API_URL = 'http://localhost:3000'

let counter = 0
let buffer = ''
let currentAbortController = new AbortController()

const [start, stop, cards] = ['#start', '#stop', '#cards'].map(selector => document.querySelector(selector))

start.addEventListener('click', consumeAPI)
stop.addEventListener('click', stopConsumeAPI)


async function consumeAPI() {
  const response = await fetch(API_URL, {
    signal: currentAbortController.signal
  })

  const reader = response.body

  try {
    await reader
      .pipeThrough(new TextDecoderStream())
      .pipeThrough(parseNDJSON())
      .pipeTo(appendToHTML(cards))
  } catch (err) {
    if (!err.message.includes('abort')) throw err
  }
}

function stopConsumeAPI() {
  currentAbortController.abort()
  currentAbortController = new AbortController()
  console.log('Abort current operation')
}

function parseNDJSON() {
  return new TransformStream({
    transform(chunk, controller) {
      buffer += chunk
      const items = buffer.split('\n')

      items.slice(0, -1).forEach(item => {
        controller.enqueue(JSON.parse(item))
      })

      const maybeBrokenLastEl = items[items.length - 1]
      // The beginning and ending of every chunk can be partial JSON => we must accurately join them
      buffer = maybeBrokenLastEl
    },
  })
}

function appendToHTML(element) {
  return new WritableStream({
    write({ title, description, url }) {
      const card = `
        <article>
          <div class="text">
            <h3>[${++counter}]${title}</h3>
            <p>${description.slice(0, 100)}</p>
            <a href="${url}"> Here's why</a>
          </div>
        </article>`

      element.innerHTML += card
    },
    abort(reason) {
    }
  })
}
