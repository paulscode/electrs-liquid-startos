import { compat, types as T } from "../deps.ts";

// Operational settings only. The chain is fixed to liquidv1 (mainnet) and is not
// surfaced. Keys are read by docker_entrypoint.sh from start9/config.yaml.
export const getConfig: T.ExpectedExports.getConfig = compat.getConfig({
  "log-level": {
    "type": "enum",
    "name": "Log Level",
    "description": "Select the level of log verbosity. Less is usually better.",
    "values": ["ERROR", "WARN", "INFO", "DEBUG", "TRACE"],
    "value-names": {
      "ERROR": "Error",
      "WARN": "Warning",
      "INFO": "Info",
      "DEBUG": "Debug",
      "TRACE": "Trace",
    },
    "default": "INFO",
  },
  "tor-p2p": {
    "type": "boolean",
    "name": "Route P2P over Tor",
    "description":
      "Route the Liquid node's outbound peer-to-peer connections through Tor so peers see a Tor exit, not your server's IP. Disable for faster sync at the cost of exposing your IP to Liquid peers.",
    "default": true,
    "warning":
      "Disabling this exposes your server's IP address to Liquid peers.",
  },
});
