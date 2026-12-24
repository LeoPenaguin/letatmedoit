<script lang="ts">
  // ponytail: a proof page for issue #39, to be replaced by the real screens (#43). It checks, in the built app,
  // what may break in Safari's engine, and keeps its results in the app's data folder to be read without the app.
  import { resolve } from '$app/paths'
  import { onMount } from 'svelte'
  import { tauriDisk } from '#lib/platform/files.ts'
  import { createReceiptStore } from '#lib/storage/receiptStore.ts'
  import { pdfText, recognizeText } from '#lib/reader/extractText.ts'

  type Check = { name: string; status: 'en cours' | 'réussi' | 'échoué'; detail: string }

  let checks: Check[] = $state([])
  const encoder = new TextEncoder()
  const decoder = new TextDecoder()

  // One write at a time: two at once would both use the same temporary file.
  let saving = Promise.resolve()
  function save() {
    const report = { userAgent: navigator.userAgent, checks: $state.snapshot(checks) }
    saving = saving
      .then(() => tauriDisk.write('proof-results.json', encoder.encode(JSON.stringify(report, null, 2))))
      .catch((error: unknown) => {
        checks.push({ name: 'Enregistrer les résultats', status: 'échoué', detail: String(error) })
      })
  }

  async function run(name: string, step: () => Promise<string>) {
    const check: Check = { name, status: 'en cours', detail: '' }
    checks.push(check)
    const index = checks.length - 1
    const started = performance.now()
    try {
      const detail = await step()
      checks[index] = {
        name,
        status: 'réussi',
        detail: `${detail} (${String(Math.round(performance.now() - started))} ms)`,
      }
    } catch (error) {
      checks[index] = { name, status: 'échoué', detail: String(error) }
    }
    save()
  }

  const bytesOf = async (url: string) => (await fetch(url)).arrayBuffer()
  const excerpt = (text: string) => text.replace(/\s+/gu, ' ').trim().slice(0, 120)

  function expectText(text: string, expected: string) {
    if (!text.includes(expected)) throw new Error(`« ${expected} » introuvable dans : ${excerpt(text)}`)
    return excerpt(text)
  }

  async function readDropped(name: string, bytes: ArrayBuffer) {
    const isPdf = decoder.decode(bytes.slice(0, 5)) === '%PDF-'
    const text = isPdf ? await pdfText(bytes) : await recognizeText([new Blob([bytes])])
    return `${name}, ${String(bytes.byteLength)} octets, ${isPdf ? 'PDF' : 'image'} : ${excerpt(text)}`
  }

  // Without it, the web view would open the dropped file instead of handing it over.
  const ondragover = (event: DragEvent) => {
    event.preventDefault()
  }

  function ondrop(event: DragEvent) {
    event.preventDefault()
    for (const file of event.dataTransfer?.files ?? []) {
      void run('Fichier glissé depuis le Finder', async () => readDropped(file.name, await file.arrayBuffer()))
    }
  }

  onMount(() => {
    void (async () => {
      await run('Fichier relu après redémarrage', async () => {
        const previous = await tauriDisk.read('proof-launch.txt')
        await tauriDisk.write('proof-launch.txt', encoder.encode(new Date().toISOString()))
        return previous ? `lancement précédent : ${decoder.decode(previous)}` : 'premier lancement, fichier écrit'
      })
      await run('Reçu gardé par le stockage', async () => {
        const store = createReceiptStore(tauriDisk)
        const { receipts, unreadable } = await store.list('receipts')
        if (receipts.length === 0) {
          const proof = {
            id: 'proof',
            fields: { organization: 'Chorale du Vieux Port', amountCents: 4000 },
            originalExtension: 'pdf',
          }
          await store.save('receipts', proof, new Uint8Array(await bytesOf('/proof/receipt.pdf')))
          return 'premier lancement, reçu enregistré'
        }
        return `${String(receipts.length)} reçu relu, ${String(unreadable.length)} illisible`
      })
      await run('PDF lu par pdf.js', async () =>
        expectText(await pdfText(await bytesOf('/proof/receipt.pdf')), 'Square'),
      )
      await run('Photo lue par Tesseract.js', async () =>
        expectText(await recognizeText([new Blob([await bytesOf('/proof/photo.jpg')])]), 'Chorale du Vieux Port'),
      )
    })()
  })
</script>

<svelte:head>
  <title>L'État me doit</title>
</svelte:head>

<svelte:window {ondragover} {ondrop} />

<main>
  <h1>Preuve technique</h1>
  <p><a href={resolve('/demo')}>Voir la démonstration du thème</a></p>
  <p>Glisse un reçu depuis le Finder n'importe où dans la fenêtre.</p>
  <ul aria-live="polite">
    {#each checks as check, index (index)}
      <li>{`${check.name} : ${check.status}. ${check.detail}`}</li>
    {/each}
  </ul>
</main>
