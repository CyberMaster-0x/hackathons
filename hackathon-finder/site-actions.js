// Registers Hackathon Finder operations with the agent runtime.
// Only names in agent-manifest.json actions.agentTools become model tools, called website_<name>.
import { App } from "./app.js";

const FILTER_SCHEMA = {
  type: "object", additionalProperties: false,
  properties: {
    query: { type: "string", description: "Theme or name words, for example ai agents." },
    cashOnly: { type: "boolean", description: "True to keep only cash prizes and drop credits." },
    country: { type: "string", description: "Visitor country, for example India or United Kingdom. Omit or use Any country for no country filter. Listings known to exclude that country, and in person events in another country, are dropped. Unknown eligibility stays and is flagged to confirm in the official rules." },
    soloOnly: { type: "boolean", description: "True to keep only solo friendly listings." },
    withinDays: { type: "integer", minimum: 0, maximum: 365, description: "Keep listings closing within this many days. Zero means no limit." },
  },
};

export class SiteActions {
  static registerActions(actions) {
    actions.register({
      name: "search_hackathons",
      description: "Search live hackathons merged and deduplicated from Devpost, DoraHacks and Unstop public APIs plus MLH, ETHGlobal and HackerEarth snapshot listings by theme, cash only, visitor country, solo and days left. Falls back to an hourly Devpost snapshot, then labelled sample data, and says which source it used. Returns soonest first with prizeLabel in US dollars (USD), prize type, closing date, official URL and risk notes. Country eligibility is often not in listing data, so unknown listings are flagged to confirm in the official rules.",
      effect: "read", inputSchema: FILTER_SCHEMA,
      execute: (args) => App.page.search(args),
    });
    actions.register({
      name: "filter_eligibility",
      description: "Check eligibility flags for matching live multi source listings: cash versus non cash headline prizes, invite only gates, known exclusions for the selected country, unknown country eligibility, student gates and team size, with a plain verdict.",
      effect: "read", inputSchema: FILTER_SCHEMA,
      execute: (args) => App.page.filterEligibility(args),
    });
    actions.register({
      name: "plan_entry",
      description: "Build a dated entry plan for one hackathon id from website_search_hackathons. Includes the human approval rule.",
      effect: "read",
      inputSchema: { type:"object", additionalProperties:false, required:["id"],
        properties:{ id:{ type:"string", description:"Hackathon id exactly as returned by website_search_hackathons." } } },
      execute: (args) => App.page.plan(args),
    });
    actions.register({
      name: "request_join_approval",
      description: "Record human approval to join one hackathon id and return its official page URL. Demo store only. It never registers anyone, agrees to rules, or submits. The browser asks the visitor to confirm first, then the visitor registers on the official page.",
      effect: "irreversible",
      inputSchema: { type:"object", additionalProperties:false, required:["id"],
        properties:{ id:{ type:"string", description:"Hackathon id exactly as returned by website_search_hackathons." } } },
      execute: (args) => App.page.requestJoinApproval(args),
    });
  }
}
export const registerActions = SiteActions.registerActions;
