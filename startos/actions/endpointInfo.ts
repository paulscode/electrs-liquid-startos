import { T } from '@start9labs/start-sdk'
import { i18n } from '../i18n'
import { sdk } from '../sdk'

// Surfaces the Electrum endpoint so a user can copy it for other wallets/services.
// External (LAN SSL / Tor) addresses are shown on the Interfaces page; the
// internal hostname is the piece not otherwise surfaced.
export const endpointInfo = sdk.Action.withoutInput(
  'endpoint-info',

  async ({ effects }) => ({
    name: i18n('Electrum Endpoint'),
    description: i18n(
      'Show the Electrum endpoint for connecting wallets and services',
    ),
    warning: null,
    allowedStatuses: 'any',
    group: null,
    visibility: 'enabled',
  }),

  async ({ effects }): Promise<T.ActionResult & { version: '1' }> => ({
    version: '1' as const,
    title: i18n('Electrum Endpoint'),
    message: i18n(
      'Use this to connect a wallet or service to the Liquid Electrum server.',
    ),
    result: {
      type: 'group' as const,
      value: [
        {
          name: i18n('Internal hostname (same server)'),
          description: i18n(
            'For other packages on this server (plaintext TCP). The wallet uses this automatically.',
          ),
          type: 'single' as const,
          value: 'elements-electrs.startos:50001',
          copyable: true,
          qr: false,
          masked: false,
        },
        {
          name: i18n('External access'),
          description: i18n(
            'On your LAN, use the SSL endpoint on port 50002; over Tor, use the .onion address. Both are shown on the Interfaces page.',
          ),
          type: 'single' as const,
          value: i18n('See the Interfaces page'),
          copyable: false,
          qr: false,
          masked: false,
        },
      ],
    },
  }),
)
