import { compat, types as T } from "../deps.ts";

// Surfaces the standard properties (including the interface addresses, so users
// can copy the Electrum endpoint).
export const properties: T.ExpectedExports.properties = compat.properties;
