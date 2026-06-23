import { sdk } from '../sdk'
import { config } from './config'
import { endpointInfo } from './endpointInfo'

export const actions = sdk.Actions.of().addAction(config).addAction(endpointInfo)
