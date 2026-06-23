import { types as T } from "../deps.ts";

// All health checks run in-container (they need loopback RPC and the Electrum
// port), so they are declared as docker/inject checks in manifest.yaml and
// implemented in assets/scripts/health-check.sh. No script-type checks here.
export const health: T.ExpectedExports.health = {};
