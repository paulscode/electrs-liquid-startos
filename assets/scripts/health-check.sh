#!/bin/bash
# In-container health checks for the 0.3.5.x package. Injected into the running
# main container, so loopback RPC (7041) and the Electrum port (50001) are
# reachable. Reads the elapsed duration (ms) from stdin and exits with EmbassyOS
# health codes: 0 success | 60 starting (grace) | 61 loading | other failed.
DATADIR=/data/elements
NETWORK=liquidv1
CONF=/usr/local/share/elementsd.conf
PORT=50001

DURATION=$(</dev/stdin)

elements_cli() {
  elements-cli -datadir="$DATADIR" -chain="$NETWORK" -conf="$CONF" "$@"
}

case "$1" in
  electrum)
    if nc -z 127.0.0.1 "$PORT" 2>/dev/null; then exit 0; fi
    echo "The Electrum server is starting. It binds the port only after the index is built." >&2
    exit 61
    ;;
  node-sync)
    INFO=$(elements_cli getblockchaininfo 2>/dev/null) || {
      echo "The Liquid node is starting." >&2
      exit 61
    }
    SYNCED=$(echo "$INFO" | jq -r 'if (.initialblockdownload==false and .verificationprogress>=0.999) then "yes" else "no" end' 2>/dev/null)
    if [ "$SYNCED" = "yes" ]; then exit 0; fi
    PCT=$(echo "$INFO" | jq -r '((.verificationprogress*10000|round)/100)' 2>/dev/null)
    echo "The Liquid node is downloading and verifying the blockchain (${PCT}%). This can take many hours on first run." >&2
    exit 61
    ;;
  index-sync)
    # Positive sync check: only a real server.banner result counts as synced.
    if exec 3<>"/dev/tcp/127.0.0.1/$PORT" 2>/dev/null; then
      printf '%s\n' '{"jsonrpc":"2.0","id":1,"method":"server.banner","params":[]}' >&3
      IFS= read -t 10 -r line <&3
      exec 3<&- 2>/dev/null
      case "$line" in *'"result"'*) exit 0 ;; esac
    fi
    # Still building — read the index build percentage from electrs's Prometheus
    # endpoint (initial_sync_progress_pct = indexed height / chain tip).
    PCT=$(printf 'GET / HTTP/1.0\r\n\r\n' | nc -w 5 127.0.0.1 34224 2>/dev/null \
      | awk '/^initial_sync_progress_pct /{printf "%.0f", $2; exit}')
    if [ -n "$PCT" ]; then
      echo "Building the Electrum address index — ${PCT}%. This can take several hours after the node finishes syncing." >&2
    else
      echo "The Electrum index is building. This can take several hours after the node finishes syncing." >&2
    fi
    exit 61
    ;;
  *)
    echo "Usage: $0 [electrum|node-sync|index-sync]" >&2
    exit 1
    ;;
esac
