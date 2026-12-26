import type { Declaration } from '@letatmedoit/core/tax/declaration.ts'
import type { Disk } from './disk.ts'

// <folder>/declarations.json: every year marked as declared, as it was declared.
const NAME = 'declarations.json'
const SCHEMA_VERSION = 1

const encoder = new TextEncoder()
const decoder = new TextDecoder()

export function createDeclarationStore(disk: Disk, prefix = '') {
  const PATH = `${prefix}${NAME}`

  // An unreadable file is never overwritten: the error stops every save, and the person is told.
  async function all(): Promise<Map<number, Declaration>> {
    const bytes = await disk.read(PATH)
    if (!bytes) return new Map()
    const value = JSON.parse(decoder.decode(bytes)) as { schemaVersion?: unknown; declarations?: unknown }
    if (value.schemaVersion !== SCHEMA_VERSION || !Array.isArray(value.declarations)) {
      throw new Error(`${NAME} n'est pas dans un format connu`)
    }
    return new Map((value.declarations as Declaration[]).map((declaration) => [declaration.taxYear, declaration]))
  }

  async function write(declarations: Map<number, Declaration>) {
    const content = { schemaVersion: SCHEMA_VERSION, declarations: [...declarations.values()] }
    await disk.write(`${PATH}.tmp`, encoder.encode(JSON.stringify(content, null, 2)))
    await disk.rename(`${PATH}.tmp`, PATH)
  }

  return {
    all,
    async save(declaration: Declaration) {
      const declarations = await all()
      declarations.set(declaration.taxYear, declaration)
      await write(declarations)
    },
    async remove(taxYear: number) {
      const declarations = await all()
      declarations.delete(taxYear)
      await write(declarations)
    },
    async clear() {
      await disk.remove(PATH)
    },
  }
}

export type DeclarationStore = ReturnType<typeof createDeclarationStore>
