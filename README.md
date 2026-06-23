# elements-electrs (Liquid Electrum Server) — StartOS package

A StartOS service that runs a **Liquid (`liquidv1`) full node (`elementsd`)** and an **Electrum indexer (`electrs`, built `--features liquid`)** together in one package, exposing a single Electrum endpoint for the Liquid network.

Other wallets and services on your server can use the endpoint to query Liquid balances and transaction history and to broadcast transactions, without relying on external Liquid Electrum servers.

> ⚠️ **Heavyweight.** This stores the full Liquid chain plus its address index (~**115 GB** of disk). The package itself uses ~**14 GiB** of RAM during the initial sync (dominated by the Liquid full node; the Electrum indexer stays ~2–4 GiB), but it's meant to run **alongside** other Bitcoin/Lightning services (Bitcoin Core, electrs, Mempool, LND, …) — so **≥32 GB of total system RAM is recommended**. A 16 GB machine also running those services will run out of memory. The first sync can take many hours.

## Supported StartOS versions

Builds two packages from one source tree:

- `elements-electrs-0351.s9pk` — StartOS **0.3.5.x**
- `elements-electrs-040.s9pk` — StartOS **0.4.x**

Each release artifact is multi-arch (`x86_64` + `aarch64`); single-arch variants are available for faster iteration.

## The Electrum endpoint

`electrs` serves the Electrum protocol on `50001`.

- **On the same server (other packages):** connect over the internal hostname — `elements-electrs.embassy:50001` (0.3.x) / `elements-electrs.startos:50001` (0.4.x).
- **Externally:** reachable over Tor; on 0.4.x, StartOS also fronts it with TLS on `50002` for LAN clients.

## Configuration

- **Log Level** — verbosity of the node and indexer.
- **Route P2P over Tor** (default on) — routes the Liquid node's outbound peer-to-peer connections through Tor so peers see a Tor exit, not your server's IP. Disabling it speeds up the initial sync at the cost of exposing your IP to Liquid peers. (Liquid's transaction privacy comes from Confidential Transactions regardless of this setting.)

The Liquid network is fixed to mainnet (`liquidv1`).

## Building

Requires `start-cli`, `start-sdk`, `docker buildx`, Node.js/`npm`, `deno`, `yq`, and `jq`.

| Command | Result |
|---------|--------|
| `make` / `make 040` | 0.4.x universal `.s9pk` |
| `make 040-x86_64` | 0.4.x, single arch (fast iteration) |
| `make 0351` / `make 0351-x86_64` | 0.3.5.x package |
| `make release` | both universal packages into `builds/<version>/` + `SHA256SUMS` |
| `make install-040` / `make install-0351` | install the matching build to your server |
| `make clean` | remove build artifacts |

## License

MIT — see [LICENSE](LICENSE).
