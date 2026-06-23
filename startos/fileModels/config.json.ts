import { FileHelper, z } from '@start9labs/start-sdk'
import { sdk } from '../sdk'

// User-facing operational settings. The chain is fixed to liquidv1 (mainnet) for
// now and is not surfaced here. main.ts reads these and passes them to the
// container's entrypoint as environment variables.
export const configJson = FileHelper.json(
  {
    base: sdk.volumes.main,
    subpath: '/config.json',
  },
  z.object({
    logLevel: z.enum(['ERROR', 'WARN', 'INFO', 'DEBUG', 'TRACE']).catch('INFO'),
    // When true, route the Liquid node's outbound P2P through the StartOS Tor
    // SOCKS proxy so the server's IP is hidden from Liquid peers.
    torP2p: z.boolean().catch(true),
  }),
)
