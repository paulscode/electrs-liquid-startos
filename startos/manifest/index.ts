import { setupManifest } from '@start9labs/start-sdk'

const short = 'A Liquid full node and Electrum indexer'

const long =
  'Runs a Liquid (liquidv1) full node and an Electrum indexer that serves the Electrum protocol for the Liquid network. Other wallets and services on your server can use the Electrum endpoint to query Liquid balances and transaction history and to broadcast transactions, all without relying on external Liquid Electrum servers. This is a heavyweight, advanced package: it stores the full Liquid chain and its address index (roughly 115 GB of disk). The package itself uses around 14 GiB of RAM during the initial sync (dominated by the Liquid full node), but it is meant to run alongside other Bitcoin/Lightning services (Bitcoin Core, electrs, Mempool, LND, ...), so at least 32 GB of total system RAM is recommended. A 16 GB machine also running those services will run out of memory.'

export const manifest = setupManifest({
  id: 'elements-electrs',
  title: 'Liquid Electrum Server',
  license: 'MIT',
  packageRepo: 'https://github.com/paulscode/electrs-liquid-startos',
  upstreamRepo: 'https://github.com/Blockstream/electrs',
  marketingUrl: 'https://github.com/paulscode/electrs-liquid-startos',
  donationUrl: null,
  description: { short, long },
  volumes: ['main'],
  images: {
    main: {
      source: {
        dockerBuild: {
          dockerfile: 'Dockerfile',
          workdir: '.',
        },
      },
      arch: ['x86_64', 'aarch64'],
    },
  },
  // The Liquid chain backend (elementsd) is bundled in-image. The only dependency
  // is optional Tor, used to route the node's P2P egress (becomes required when
  // "Route P2P over Tor" is enabled — see dependencies.ts).
  dependencies: {
    tor: {
      description:
        "Routes the Liquid node's peer-to-peer traffic through Tor so peers see a Tor exit, not your server's IP.",
      optional: true,
      metadata: {
        title: 'Tor',
        icon: 'https://raw.githubusercontent.com/Start9Labs/tor-startos/65faea17febc739d910e8c26ff4e61f6333487a8/icon.svg',
      },
    },
  },
  // The package itself peaks around 14 GiB during the initial sync (dominated by
  // the Liquid full node; the Electrum indexer stays ~2-4 GiB). But it is meant to
  // run alongside other heavy services (Bitcoin Core, electrs, Mempool, LND, ...),
  // so the gate is set well above the standalone figure to keep it off boxes that
  // would OOM in a real multi-service setup. 16 GB is not enough in practice.
  // (Value in MB.)
  hardwareRequirements: {
    ram: 24000,
  },
  alerts: {
    install:
      'This package runs a full Liquid node and its Electrum indexer, and needs roughly 115 GB of disk. The package itself uses around 14 GiB of RAM during the initial sync, but it is meant to run alongside other Bitcoin/Lightning services (Bitcoin Core, electrs, Mempool, LND, ...) — together they need much more, so at least 32 GB of total system RAM is recommended. A 16 GB machine also running those services will run out of memory. The first sync can take many hours.',
  },
})
