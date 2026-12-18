import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-svelte'
import { expect, test, vi } from 'vitest'
import ReceiptDrop from './ReceiptDrop.svelte'

const files = [
  new File(['%PDF'], 'un.pdf', { type: 'application/pdf' }),
  new File(['%PDF'], 'deux.pdf', { type: 'application/pdf' }),
]
const zone = () => page.getByRole('group', { name: 'Dépôt de plusieurs reçus' }).element()

function dragEvent(type: string, dropped: File[] = []) {
  const dataTransfer = new DataTransfer()
  for (const file of dropped) dataTransfer.items.add(file)
  return new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer })
}

test('hands over every file chosen at once', async () => {
  const onfiles = vi.fn()
  await render(ReceiptDrop, { props: { busy: false, onfiles } })
  await userEvent.upload(page.getByLabelText("Plusieurs reçus d'un coup ?"), files)
  expect(onfiles).toHaveBeenCalledWith([
    expect.objectContaining({ name: 'un.pdf' }),
    expect.objectContaining({ name: 'deux.pdf' }),
  ])
})

test('hands over every file dropped, and highlights the zone while dragging', async () => {
  const onfiles = vi.fn()
  await render(ReceiptDrop, { props: { busy: false, onfiles } })
  zone().dispatchEvent(dragEvent('dragover'))
  await vi.waitFor(() => expect(zone()).toHaveClass('border-primary'))
  zone().dispatchEvent(dragEvent('dragleave'))
  await vi.waitFor(() => expect(zone()).not.toHaveClass('border-primary'))
  zone().dispatchEvent(dragEvent('drop', files))
  expect(onfiles).toHaveBeenCalledWith(files)
})

test('ignores a drop without file, or while files are being read', async () => {
  const onfiles = vi.fn()
  const { rerender } = await render(ReceiptDrop, { props: { busy: false, onfiles } })
  const empty = dragEvent('drop')
  zone().dispatchEvent(empty)
  expect(empty.defaultPrevented).toBe(true)
  await rerender({ busy: true, onfiles })
  await expect.element(page.getByLabelText("Plusieurs reçus d'un coup ?")).toBeDisabled()
  zone().dispatchEvent(dragEvent('drop', files))
  expect(onfiles).not.toHaveBeenCalled()
})
