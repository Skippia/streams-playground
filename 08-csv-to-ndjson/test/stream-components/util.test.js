import { describe, it, expect, afterAll, vi } from 'vitest'
import { log } from '../../src/util.js'
import readline  from 'node:readline'

describe('Log Suite Test', () => {
  readline.cursorTo = vi.fn().mockImplementation()
  process.stdout.write = vi.fn().mockImplementation()

  afterAll(() => vi.clearAllMocks())

  it('writeInput', () => {
    const msg = "test"
    log(msg)
    expect(readline.cursorTo).toBeCalledWith(process.stdout, 0 )
    expect(process.stdout.write).toBeCalledWith(msg)
  })
})