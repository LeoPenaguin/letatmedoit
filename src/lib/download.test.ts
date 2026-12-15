import { expect, test, vi } from 'vitest'
import { downloadFile } from './download.ts'

test('saves the content as a file of the given name, then lets go of it', async () => {
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    expect(this.download).toBe('rappels.ics')
    expect(this.href).toMatch(/^blob:/u)
  })
  const revoke = vi.spyOn(URL, 'revokeObjectURL')
  downloadFile('rappels.ics', 'text/calendar', 'BEGIN:VCALENDAR')
  expect(click).toHaveBeenCalledOnce()
  expect(revoke).toHaveBeenCalledOnce()
  click.mockRestore()
  await Promise.resolve()
})
