# Liquid Electrum Server

This package runs a **Liquid (liquidv1) full node** and an **Electrum indexer** in
one service. It exposes a single Electrum endpoint that other wallets and services
on your server can use to query Liquid balances and transaction history and to
broadcast Liquid transactions — without relying on external Liquid Electrum
servers.

## Before you install — resource requirements

This is a heavyweight, advanced package:

- **Disk:** roughly **115 GB** (the full Liquid chain plus its address index).
- **RAM:** the package itself uses around **14 GiB** during the **initial sync**
  (dominated by the Liquid full node's in-memory block index; the Electrum indexer
  stays ~2–4 GiB). But this package is meant to run **alongside** your other
  Bitcoin/Lightning services (Bitcoin Core, electrs, Mempool, LND, …), which
  together need much more — **≥32 GB of total system RAM is recommended**. A 16 GB
  machine also running those services will run out of memory.
- **Time:** the first sync can take **many hours**.

Only install this on a machine with enough total RAM for this package *plus*
everything else you run.

## Using the Electrum endpoint

Once both the **Liquid Node Sync** and **Electrum Index Sync** health checks
report success, the Electrum server accepts connections:

- **On your server (other packages):** connect over the internal hostname on the
  plaintext port — `elements-electrs.embassy:50001` (StartOS 0.3.x) or
  `elements-electrs.startos:50001` (StartOS 0.4.x).
- **From other devices on your LAN / over Tor:** use the SSL endpoint on port
  **50002** (the certificate comes from your server's StartOS root CA). The
  endpoint address is shown on the service's Properties page.

## Configuration

- **Log Level** — verbosity of the node and indexer logs.
- **Route P2P over Tor** — when enabled, the Liquid node's outbound peer-to-peer
  connections are routed so peers see a Tor exit rather than your server's IP.
  Disabling it speeds up sync but exposes your server's IP to Liquid peers.

The Liquid network is fixed to mainnet (`liquidv1`).
