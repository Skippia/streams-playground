import { describe, it, expect, afterAll, vi } from 'vitest'
import Reporter from '../../src/stream-components/reporter.js'

describe('Reporter test suite', () => {
  it('it should print progress status correctly', () => {
    const loggerMock = vi.fn()
    const reporter = new Reporter({
      logger: loggerMock
    })
    reporter.LINE_LENGTH_AFTER_TURNED_INTO_JSON = 0
    const multiple = 10
    const progress = reporter.progress(multiple)

    for(let i =1; i < multiple; i++) {
      progress.write('1')
    }
    progress.emit('end')
    expect(loggerMock.mock.calls.length).toEqual(10)

    for(const index in loggerMock.mock.calls) {
      const [ call ] = loggerMock.mock.calls[index]
      const expected = (Number(index) + 1) * multiple
      expect(call).toStrictEqual(`processed ${expected}.00%`)
    }
  })
})
