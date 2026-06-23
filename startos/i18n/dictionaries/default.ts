export const DEFAULT_LANG = 'en_US'

const dict = {
  'Electrum Server': 0,
  'Electrum server is ready and accepting connections': 1,
  'Electrum server is starting': 2,
  'Liquid Node Sync': 3,
  'Liquid node is starting': 4,
  'Liquid node is fully synced': 5,
  'Liquid node is downloading and verifying the blockchain. This can take many hours on first run.': 6,
  'Electrum Index Sync': 7,
  'Fully synced': 8,
  'The Electrum index is building. This can take several hours after the node finishes syncing.': 9,
  'Sync Complete': 10,
  'The Liquid Electrum index is ready and the Electrum server is accepting connections.': 11,
  Error: 12,
  Warning: 13,
  Info: 14,
  Debug: 15,
  Trace: 16,
  Main: 17,
  'The main interface for the Liquid Electrum server': 18,
  'Log Level': 19,
  'Select the level of log verbosity. Less is usually better.': 20,
  'Route P2P over Tor': 21,
  "Route the Liquid node's outbound peer-to-peer connections through Tor so peers see a Tor exit, not your server's IP. Disable for faster sync at the cost of exposing your IP to Liquid peers.": 22,
  "Disabling this exposes your server's IP address to Liquid peers.": 23,
  Configure: 24,
  'Customize your Liquid Electrum server': 25,
  'Electrum Endpoint': 26,
  'Show the Electrum endpoint for connecting wallets and services': 27,
  'Use this to connect a wallet or service to the Liquid Electrum server.': 28,
  'Internal hostname (same server)': 29,
  'For other packages on this server (plaintext TCP). The wallet uses this automatically.': 30,
  'External access': 31,
  'On your LAN, use the SSL endpoint on port 50002; over Tor, use the .onion address. Both are shown on the Interfaces page.': 32,
  'See the Interfaces page': 33,
} as const

export type I18nKey = keyof typeof dict
export type LangDict = Record<(typeof dict)[I18nKey], string>
export default dict
