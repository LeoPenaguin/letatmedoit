// What the stores need from a disk. Paths are relative to its folder, with « / ».
export type Disk = {
  read: (path: string) => Promise<Uint8Array | undefined> // undefined when the file does not exist
  write: (path: string, bytes: Uint8Array) => Promise<void> // creates the missing folders
  rename: (from: string, to: string) => Promise<void> // a file or a folder, replacing a file already there
  exists: (path: string) => Promise<boolean>
  remove: (path: string) => Promise<void> // a file, or a folder with what it holds; nothing when it is not there
  folders: (path: string) => Promise<string[]> // the names of the folders inside, none when it does not exist
}

// For the tests and for developing in a browser: nothing outlives the page.
export function memoryDisk(): Disk {
  const files = new Map<string, Uint8Array>()
  return {
    read: async (path) => Promise.resolve(files.get(path)),
    write: async (path, bytes) => {
      files.set(path, bytes)
      return Promise.resolve()
    },
    rename: async (from, to) => {
      for (const [path, bytes] of [...files]) {
        if (path !== from && !path.startsWith(`${from}/`)) continue
        files.delete(path)
        files.set(to + path.slice(from.length), bytes)
      }
      return Promise.resolve()
    },
    exists: async (path) =>
      Promise.resolve([...files.keys()].some((file) => file === path || file.startsWith(`${path}/`))),
    remove: async (path) => {
      for (const file of [...files.keys()]) if (file === path || file.startsWith(`${path}/`)) files.delete(file)
      return Promise.resolve()
    },
    folders: async (path) => {
      const names = [...files.keys()]
        .filter((file) => file.startsWith(`${path}/`) && file.slice(path.length + 1).includes('/'))
        .map((file) => file.slice(path.length + 1).split('/')[0] ?? '')
      return Promise.resolve([...new Set(names)].sort())
    },
  }
}
