#!/bin/bash
# Supervises two co-resident processes in one container:
#   1. elementsd  — Liquid full node (RPC on loopback 7041, cookie auth)
#   2. electrs    — Electrum indexer (serves 50001), reads elementsd's cookie
#
# Cookie auth (not rpcuser/rpcpassword): both processes share this filesystem,
# so electrs reads .cookie from elementsd's datadir via --daemon-dir. elementsd
# writes the cookie to <datadir>/<chain>/.cookie; electrs (built --features
# liquid) appends the chain subdir to --daemon-dir itself, so it is given the
# datadir root, not the chain subdir.
#
# Forwards SIGTERM to both children so StartOS "Stop" is clean. If either child
# exits, the other is torn down and the container exits (StartOS restarts it).
set -e

DATADIR="${ELEMENTS_DATADIR:-/data/elements}"
ELECTRS_DB="${ELECTRS_DB_DIR:-/data/electrs}"
NETWORK="${LIQUID_NETWORK:-liquidv1}"        # liquidv1 | liquidv1t | elementsregtest
# Outbound P2P SOCKS proxy (StartOS Tor, set by the StartOS layer). Empty = clearnet.
PROXY="${ELEMENTS_PROXY:-}"
CONF=/usr/local/share/elementsd.conf

# Log level → elementsd debug + electrs verbosity (both default to info).
elements_debug=""
electrs_verbosity=""
case "${LOG_LEVEL:-INFO}" in
  DEBUG) elements_debug="-debug=1"; electrs_verbosity="-v" ;;
  TRACE) elements_debug="-debug=1"; electrs_verbosity="-vv" ;;
esac

# electrs uses a different network string than elementsd's chain name.
case "$NETWORK" in
  liquidv1)        ELECTRS_NETWORK=liquid ;;
  liquidv1t)       ELECTRS_NETWORK=liquidtestnet ;;
  elementsregtest) ELECTRS_NETWORK=liquidregtest ;;
  *) echo "[entrypoint] unknown LIQUID_NETWORK '$NETWORK'"; exit 1 ;;
esac

mkdir -p "$DATADIR" "$ELECTRS_DB"

# elements-cli invocation that resolves the right cookie path and RPC port.
elements_cli() {
  elements-cli -datadir="$DATADIR" -chain="$NETWORK" -conf="$CONF" "$@"
}

elementsd_pid=""
electrs_pid=""

_term() {
  echo "[entrypoint] SIGTERM — stopping children"
  [ -n "$electrs_pid" ] && kill -TERM "$electrs_pid" 2>/dev/null || true
  if [ -n "$elementsd_pid" ]; then
    elements_cli stop 2>/dev/null || kill -TERM "$elementsd_pid" 2>/dev/null || true
  fi
  wait 2>/dev/null || true
  exit 0
}
trap _term TERM INT

# elementsd: chain + datadir + static conf; P2P optionally through the SOCKS proxy.
proxy_arg=""
if [ -n "$PROXY" ]; then proxy_arg="-proxy=$PROXY"; fi
echo "[entrypoint] starting elementsd (chain=$NETWORK, datadir=$DATADIR, proxy=${PROXY:-none})"
elementsd \
  -datadir="$DATADIR" \
  -chain="$NETWORK" \
  -conf="$CONF" \
  $proxy_arg $elements_debug &
elementsd_pid=$!

# Wait for elementsd RPC to answer (cookie written + index replayed) before electrs.
echo "[entrypoint] waiting for elementsd RPC…"
until elements_cli getblockchaininfo >/dev/null 2>&1; do
  kill -0 "$elementsd_pid" 2>/dev/null || { echo "[entrypoint] elementsd exited early"; exit 1; }
  sleep 5
done

echo "[entrypoint] starting electrs (network=$ELECTRS_NETWORK, electrum on 0.0.0.0:50001)"
electrs \
  --network "$ELECTRS_NETWORK" \
  --daemon-rpc-addr 127.0.0.1:7041 \
  --daemon-dir "$DATADIR" \
  --db-dir "$ELECTRS_DB" \
  --electrum-rpc-addr 0.0.0.0:50001 \
  --jsonrpc-import \
  --daemon-parallelism 2 \
  --db-write-buffer-size-mb 64 \
  --cache-index-filter-blocks $electrs_verbosity &
electrs_pid=$!

# If either child exits, tear down the other.
while kill -0 "$elementsd_pid" 2>/dev/null && kill -0 "$electrs_pid" 2>/dev/null; do
  sleep 2
done
echo "[entrypoint] a child exited — shutting down"
_term
