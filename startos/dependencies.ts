import { T } from '@start9labs/start-sdk'
import { configJson } from './fileModels/config.json'
import { sdk } from './sdk'

// The Liquid chain backend (elementsd) is bundled in-image, so the only
// dependency is Tor — and only when "Route P2P over Tor" is enabled, in which
// case the optional dependency becomes required so the SOCKS proxy is available.
export const setDependencies = sdk.setupDependencies(async ({ effects }) => {
  const torP2p = await configJson.read((c) => c.torP2p).const(effects)

  const deps: T.CurrentDependenciesResult<any> = {}
  if (torP2p) {
    deps.tor = {
      kind: 'running',
      versionRange: '>=0.4.9.5:0',
      healthChecks: ['tor'],
    }
  }
  return deps
})
