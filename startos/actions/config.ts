import { configJson } from '../fileModels/config.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'
import { logFilters } from '../utils'

const { InputSpec, Value } = sdk

export const inputSpec = InputSpec.of({
  logLevel: Value.select({
    name: i18n('Log Level'),
    description: i18n(
      'Select the level of log verbosity. Less is usually better.',
    ),
    values: logFilters,
    default: 'INFO',
  }),
  torP2p: Value.toggle({
    name: i18n('Route P2P over Tor'),
    description: i18n(
      "Route the Liquid node's outbound peer-to-peer connections through Tor so peers see a Tor exit, not your server's IP. Disable for faster sync at the cost of exposing your IP to Liquid peers.",
    ),
    warning: i18n(
      "Disabling this exposes your server's IP address to Liquid peers.",
    ),
    default: true,
  }),
})

export const config = sdk.Action.withInput(
  // id
  'config',

  // metadata
  async ({ effects }) => ({
    name: i18n('Configure'),
    description: i18n('Customize your Liquid Electrum server'),
    warning: null,
    allowedStatuses: 'any',
    group: null,
    visibility: 'enabled',
  }),

  // form input specification
  inputSpec,

  // optionally pre-fill the input form
  async ({ effects }) => configJson.read().once(),

  // the execution function
  async ({ effects, input }) => configJson.merge(effects, input),
)
