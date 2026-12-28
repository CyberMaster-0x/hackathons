// Actions shared with other agent sites through the bridge frame.
// Public sample data only. Join approval stays a demo store record.
import { SiteActions } from "../site-actions.js";

export class BridgeActions {
  static registerActions(actions) {
    const defs = [];
    SiteActions.registerActions({ register: (d) => defs.push(d) });
    for (const def of defs) {
      actions.register({ ...def, availability: "bridge", callerOrigins: ["*"] });
    }
  }
}
export const registerActions = BridgeActions.registerActions;
