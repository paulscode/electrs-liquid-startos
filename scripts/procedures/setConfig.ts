import { compat, types as T } from "../deps.ts";

// No dependencies to wire (the chain backend is bundled in-image), so this just
// persists the submitted config.
export const setConfig: T.ExpectedExports.setConfig = async (
  effects: T.Effects,
  newConfig: T.Config,
) => {
  return compat.setConfig(effects, newConfig, {});
};
