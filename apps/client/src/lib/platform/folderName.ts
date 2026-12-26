const CLOUD = ['Library', 'Mobile Documents', 'com~apple~CloudDocs'].join('/')

// « /Users/x/Documents/Reçus » → « Documents › Reçus », as the Finder would say it.
export const folderName = (path: string) =>
  path
    .replace(/^\/Users\/[^/]+\//u, '')
    .replace(CLOUD, 'iCloud Drive')
    .split('/')
    .filter(Boolean)
    .join(' › ')
