#!/bin/bash
# StartOS 0.3.5.x entrypoint. Reads the rendered config from the main volume,
# maps it to the environment the shared supervisor expects, then hands off to it.
# (0.4.x sets that environment directly and runs docker_entrypoint_040.sh.)
set -ea

CONFIG=/data/start9/config.yaml

# Flat scalar config (log-level, tor-p2p) — parse without depending on yq in the
# image. Defaults match the config spec if the file is missing.
read_cfg() { awk -F': *' -v k="$1" '$1==k {gsub(/"/,"",$2); print $2; exit}' "$CONFIG" 2>/dev/null; }

LOG_LEVEL="$(read_cfg log-level)"; [ -n "$LOG_LEVEL" ] || LOG_LEVEL=INFO
TOR_P2P="$(read_cfg tor-p2p)"; [ -n "$TOR_P2P" ] || TOR_P2P=true

export LIQUID_NETWORK=liquidv1
export LOG_LEVEL

# On StartOS 0.3.x the host's Tor SOCKS proxy is reachable from the container at
# embassy:9050 (the `embassy` host is added to every package container).
if [ "$TOR_P2P" = "true" ]; then
  export ELEMENTS_PROXY="embassy:9050"
else
  export ELEMENTS_PROXY=""
fi

exec /usr/local/bin/docker_entrypoint_040.sh
