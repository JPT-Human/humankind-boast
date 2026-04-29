// Platform module: LinkedIn.
// v1 ships with this module only. v2 adds new platforms by dropping in a
// sibling file with the same shape and registering it in platforms/index.js.

export const linkedin = {
  id: "linkedin",
  name: "LinkedIn",
  hostPattern: "https://*.linkedin.com/*",
  urlFilter: "||linkedin.com/",
  statementsUrl: "/statements.json",
  attributionTagline: "You set this up yourself.",
};
