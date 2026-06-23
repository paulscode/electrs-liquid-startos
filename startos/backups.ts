import { sdk } from './sdk'

// The Liquid chain (elements/) and the Electrum index (electrs/) are large and
// fully reconstructible by re-syncing and re-indexing, so they are excluded from
// backups. Only the tiny, non-derivable settings files are backed up.
export const { createBackup, restoreInit } = sdk.setupBackups(
  async ({ effects }) =>
    sdk.Backups.ofVolumes('main').setOptions({
      exclude: ['/elements', '/electrs'],
    }),
)
