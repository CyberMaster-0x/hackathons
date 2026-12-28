// Registers Hackathon Finder operations with the agent runtime.
// Only names in agent-manifest.json actions.agentTools become model tools, called website_<name>.
import { App } from "./app.js";

const FILTER_SCHEMA = {
  type: "object", additionalProperties: false,
  properties: {
    query: { type: "string", description: "Theme or name words, for example ai agents." },
    cashOnly: { type: "boolean", description: "True to keep only cash prizes and drop credits." },
    nigeriaOnly: { type: "boolean", description: "True to keep only listings marked Nigeria eligible in sample data." },
    soloOnly: { type: "boolean", description: "True to keep only solo friendly listings." },
    withinDays: { type: "integer", minimum: 0, maximum: 365, description: "Keep listings closing within this many days. Zero means no limit." },
  },
};

export class SiteActions {
  static registerActions(actions) {
    actions.register({
      name: "search_hackathons",
      description: "Search the sample hackathon set by theme, cash only, Nigeria eligibility, solo and days left. Returns soonest first with prizeLabel in US dollars (USD), prize type, deadline in Lagos time and risk notes. Sample data checked 28 December 2026, verify on the official page before joining.",
      effect: "read", inputSchema: FILTER_SCHEMA,
      execute: (args) => App.page.search(args),
    });
    actions.register({
      name: "filter_eligibility",
      description: "Check eligibility flags for matching sample listings: cash versus credits, student gates, required technology and late entry risks, with a plain verdict.",
      effect: "read", inputSchema: FILTER_SCHEMA,
      execute: (args) => App.page.filterEligibility(args),
    });
    actions.register({
      name: "plan_entry",
      description: "Build a dated entry plan for one hackathon id from website_search_hackathons. Includes the human approval rule.",
      effect: "read",
      inputSchema: { type:"object", additionalProperties:false, required:["id"],
        properties:{ id:{ type:"string", enum: App.page.catalogIds(), description:"Hackathon id from search results." } } },
      execute: (args) => App.page.plan(args),
    });
    actions.register({
      name: "request_join_approval",
      description: "Record a request for human approval to join one hackathon id. Demo store only. It never registers anyone, agrees to rules, or submits. The browser asks the visitor to confirm first.",
      effect: "irreversible",
      inputSchema: { type:"object", additionalProperties:false, required:["id"],
        properties:{ id:{ type:"string", enum: App.page.catalogIds(), description:"Hackathon id from search results." } } },
      execute: (args) => App.page.requestJoinApproval(args),
    });
  }
}
export const registerActions = SiteActions.registerActions;
