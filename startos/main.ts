import { configJson } from './fileModels/config.json'
import { storeJson } from './fileModels/store.json'
import { i18n } from './i18n'
import { sdk } from './sdk'
import { port } from './utils'

// elementsd's RPC is reachable on loopback inside the container; elements-cli
// needs the datadir/chain/conf to resolve the cookie and RPC port.
const ELEMENTS_CLI = [
  'elements-cli',
  '-datadir=/data/elements',
  '-chain=liquidv1',
  '-conf=/usr/local/share/elementsd.conf',
]

export const main = sdk.setupMain(async ({ effects }) => {
  /**
   * ======================== Setup ========================
   */
  console.info('Starting the Liquid Electrum server')

  let syncNotified =
    (await storeJson.read((s) => s.syncNotified).once()) ?? false

  // .const (not .once) so changing the Tor toggle or Log Level re-runs main and
  // restarts the daemon with the new environment, rather than silently waiting
  // for a manual restart.
  const config = (await configJson.read().const(effects)) ?? {
    logLevel: 'INFO' as const,
    torP2p: true,
  }

  // When Tor egress is enabled, route the node's P2P through the StartOS Tor
  // package's SOCKS proxy (the optional `tor` dependency, required-when-on).
  let torSocks = ''
  if (config.torP2p) {
    const torIp = await sdk
      .getContainerIp(effects, { packageId: 'tor' })
      .const()
    torSocks = torIp ? `${torIp}:9050` : ''
  }

  const container = await sdk.SubContainer.of(
    effects,
    { imageId: 'main' },
    sdk.Mounts.of().mountVolume({
      volumeId: 'main',
      subpath: null,
      mountpoint: '/data',
      readonly: false,
    }),
    'elements-electrs',
  )

  /**
   * ======================== Daemons ========================
   */
  return sdk.Daemons.of(effects)
    .addDaemon('main', {
      subcontainer: container,
      exec: {
        command: ['/usr/local/bin/docker_entrypoint_040.sh'],
        env: {
          LIQUID_NETWORK: 'liquidv1',
          ELEMENTS_PROXY: torSocks,
          LOG_LEVEL: config.logLevel,
        },
        // Run the supervisor as PID 1 so it reaps elementsd/electrs and receives
        // SIGTERM directly. Give elementsd ample time to flush on stop.
        runAsInit: true,
        sigtermTimeout: 300_000,
      },
      ready: {
        display: i18n('Electrum Server'),
        fn: async () => {
          // The Electrum port binds only after electrs finishes its initial
          // index, so "not listening" means still starting, not failed.
          const result = await sdk.healthCheck.checkPortListening(
            effects,
            port,
            {
              successMessage: i18n(
                'Electrum server is ready and accepting connections',
              ),
              errorMessage: i18n('Electrum server is starting'),
            },
          )
          return result.result === 'success'
            ? result
            : {
                result: 'starting',
                message: i18n('Electrum server is starting'),
              }
        },
      },
      requires: [],
    })
    .addHealthCheck('node-sync', {
      ready: {
        display: i18n('Liquid Node Sync'),
        fn: async () => {
          // Reads elementsd's own cookie from the shared datadir (cookie auth).
          const res = await container.exec(
            [...ELEMENTS_CLI, 'getblockchaininfo'],
            {},
          )
          if (res.exitCode !== 0) {
            return {
              result: 'loading',
              message: i18n('Liquid node is starting'),
            }
          }
          try {
            const info = JSON.parse(res.stdout.toString())
            if (
              info.initialblockdownload === false &&
              info.verificationprogress >= 0.999
            ) {
              return {
                result: 'success',
                message: i18n('Liquid node is fully synced'),
              }
            }
            // Surface the verification progress so users can see it advancing.
            const pct = (Number(info.verificationprogress) * 100).toFixed(2)
            return {
              result: 'loading',
              message: `Downloading and verifying the Liquid blockchain — ${pct}% (this can take many hours on first run).`,
            }
          } catch {
            return {
              result: 'loading',
              message: i18n(
                'Liquid node is downloading and verifying the blockchain. This can take many hours on first run.',
              ),
            }
          }
        },
      },
      // Runs immediately (not gated on the Electrum port, which binds only after
      // the whole index is built) so node sync progress is visible during IBD.
      requires: [],
    })
    .addHealthCheck('index-sync', {
      ready: {
        display: i18n('Electrum Index Sync'),
        fn: async () => {
          // Confirm sync POSITIVELY via server.banner (only a real JSON-RPC
          // `result` counts). While still building, read the index build
          // percentage from electrs's Prometheus endpoint (initial_sync_progress_pct
          // = indexed height / chain tip) so the UI shows forward progress.
          const probe = `if exec 3<>/dev/tcp/127.0.0.1/${port} 2>/dev/null; then
  printf '%s\\n' '{"jsonrpc":"2.0","id":1,"method":"server.banner","params":[]}' >&3
  IFS= read -t 10 -r line <&3
  exec 3<&- 2>/dev/null
  case "$line" in *'"result"'*) echo SYNCED; exit 0 ;; esac
fi
pct=$(printf 'GET / HTTP/1.0\\r\\n\\r\\n' | nc -w 5 127.0.0.1 34224 2>/dev/null | awk '/^initial_sync_progress_pct /{print $2; exit}')
[ -n "$pct" ] && echo "PCT $pct" || echo BUILDING`

          const res = await container.exec(['bash', '-c', probe], {})
          const out = res.stdout.toString()

          if (out.includes('SYNCED')) {
            return { result: 'success', message: i18n('Fully synced') }
          }
          const m = out.match(/PCT ([0-9.]+)/)
          if (m) {
            const pct = Math.min(100, Math.floor(Number(m[1])))
            return {
              result: 'loading',
              message: `Building the Electrum address index — ${pct}% (runs after the node finishes syncing).`,
            }
          }
          return {
            result: 'loading',
            message: i18n(
              'The Electrum index is building. This can take several hours after the node finishes syncing.',
            ),
          }
        },
      },
      // Not gated on the Electrum port either; shows "building" throughout.
      requires: [],
    })
    .addOneshot('synced-true', {
      subcontainer: null,
      exec: {
        fn: async () => {
          if (syncNotified) return null
          await sdk.notification.create(effects, {
            level: 'success',
            title: i18n('Sync Complete'),
            message: i18n(
              'The Liquid Electrum index is ready and the Electrum server is accepting connections.',
            ),
          })
          await storeJson.merge(effects, { syncNotified: true })
          syncNotified = true
          return null
        },
      },
      requires: ['index-sync'],
    })
})
