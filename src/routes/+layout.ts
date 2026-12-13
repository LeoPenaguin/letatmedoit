// The app runs in the browser: receipts live on the device (IndexedDB) and it must open offline. Server rendering
// would only add a window where a form is shown but not yet live, and typed values get lost.
export const ssr = false
