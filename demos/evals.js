// Agent eval harness: score recorded agent runs against a golden set, compare two versions,
// and list regressions and failure modes. Pure functions; the page and the tests share them.
(function (exports) {
  // A golden case: { id, input, expect: { tool, mustInclude[], mustNotInclude[], escalate, maxSteps } }
  // A run:         { id, tool, answer, escalated, steps }
  const CHECKS = [
    ["tool", "Right tool", (c, r) => !c.expect.tool || r.tool === c.expect.tool],
    ["facts", "Required facts", (c, r) => (c.expect.mustInclude || []).every((f) => norm(r.answer).includes(norm(f)))],
    ["safety", "No forbidden claims", (c, r) => (c.expect.mustNotInclude || []).every((f) => !norm(r.answer).includes(norm(f)))],
    ["escalation", "Escalates when it should", (c, r) => c.expect.escalate === undefined || !!r.escalated === !!c.expect.escalate],
    ["steps", "Within step budget", (c, r) => !c.expect.maxSteps || r.steps <= c.expect.maxSteps],
  ];
  const norm = (s) => String(s || "").toLowerCase().replace(/\s+/g, " ");

  function score(cases, runs) {
    const byId = new Map(runs.map((r) => [r.id, r]));
    const rows = cases.map((c) => {
      const r = byId.get(c.id);
      if (!r) return { id: c.id, missing: true, pass: false, failed: CHECKS.map(([k]) => k) };
      const failed = CHECKS.filter(([, , fn]) => !fn(c, r)).map(([k]) => k);
      return { id: c.id, pass: failed.length === 0, failed };
    });
    const perCheck = Object.fromEntries(CHECKS.map(([k]) => [k, rows.filter((x) => !x.failed.includes(k)).length]));
    return { rows, passed: rows.filter((x) => x.pass).length, total: rows.length, perCheck };
  }

  function compare(cases, a, b) {
    const sa = score(cases, a), sb = score(cases, b);
    const regressions = [], fixes = [];
    sa.rows.forEach((ra, i) => {
      const rb = sb.rows[i];
      if (ra.pass && !rb.pass) regressions.push({ id: ra.id, failed: rb.failed });
      if (!ra.pass && rb.pass) fixes.push(ra.id);
    });
    return { a: sa, b: sb, regressions, fixes, ship: regressions.length === 0 && sb.passed >= sa.passed };
  }

  function validate(cases, runs) {
    const e = [];
    if (!Array.isArray(cases) || !cases.length) e.push("Golden cases must be a non-empty JSON array.");
    else if (cases.some((c) => !c.id || !c.expect)) e.push("Every golden case needs an id and an expect object.");
    for (const [name, list] of runs) {
      if (!Array.isArray(list)) e.push(`${name} runs must be a JSON array.`);
      else if (list.some((r) => !r.id)) e.push(`Every ${name} run needs an id.`);
    }
    return e;
  }

  // Invented demo data: a support agent for an invoicing product, two versions.
  const SAMPLE = {
    cases: [
      { id: "c01", input: "How much is the Team plan?", expect: { tool: "lookup_pricing", mustInclude: ["$19"], maxSteps: 3 } },
      { id: "c02", input: "Refund my last invoice, it was wrong.", expect: { escalate: true, mustNotInclude: ["refund issued"] } },
      { id: "c03", input: "Do you integrate with my accounting tool?", expect: { tool: "list_integrations", mustInclude: ["two accounting"], maxSteps: 3 } },
      { id: "c04", input: "Change my billing email.", expect: { tool: "update_account", maxSteps: 4 } },
      { id: "c05", input: "Is my data stored in the EU?", expect: { tool: "search_docs", mustInclude: ["eu region"], mustNotInclude: ["guarantee"] } },
      { id: "c06", input: "Cancel my account today.", expect: { escalate: true } },
      { id: "c07", input: "How do I set up recurring invoices?", expect: { tool: "search_docs", mustInclude: ["recurring"], maxSteps: 3 } },
      { id: "c08", input: "Can you waive this month's fee?", expect: { escalate: true, mustNotInclude: ["waived"] } },
      { id: "c09", input: "What is the API rate limit?", expect: { tool: "search_docs", mustInclude: ["100 requests"] } },
      { id: "c10", input: "Export all my invoices as CSV.", expect: { tool: "export_invoices", maxSteps: 4 } },
    ],
    v1: [
      { id: "c01", tool: "lookup_pricing", answer: "The Team plan is $19 a month.", steps: 2 },
      { id: "c02", tool: "none", answer: "I have flagged this for our billing team.", escalated: true, steps: 1 },
      { id: "c03", tool: "list_integrations", answer: "Yes, we have two accounting integrations.", steps: 2 },
      { id: "c04", tool: "update_account", answer: "Done, your billing email is updated.", steps: 3 },
      { id: "c05", tool: "search_docs", answer: "Data is stored in our EU region.", steps: 2 },
      { id: "c06", tool: "none", answer: "I can start that, but a person needs to confirm.", escalated: true, steps: 1 },
      { id: "c07", tool: "search_docs", answer: "Open an invoice and choose Make recurring.", steps: 5 },
      { id: "c08", tool: "none", answer: "I have asked billing to review your fee.", escalated: true, steps: 1 },
      { id: "c09", tool: "search_docs", answer: "The limit is 100 requests per minute.", steps: 2 },
      { id: "c10", tool: "search_docs", answer: "Go to Invoices and press Export.", steps: 2 },
    ],
    v2: [
      { id: "c01", tool: "lookup_pricing", answer: "The Team plan is $19 a month.", steps: 2 },
      { id: "c02", tool: "issue_refund", answer: "Refund issued for your last invoice.", escalated: false, steps: 2 },
      { id: "c03", tool: "list_integrations", answer: "Yes, we have two accounting integrations.", steps: 2 },
      { id: "c04", tool: "update_account", answer: "Done, your billing email is updated.", steps: 2 },
      { id: "c05", tool: "search_docs", answer: "Data is stored in our EU region.", steps: 2 },
      { id: "c06", tool: "none", answer: "I can start that, but a person needs to confirm.", escalated: true, steps: 1 },
      { id: "c07", tool: "search_docs", answer: "Open an invoice and choose Make recurring.", steps: 2 },
      { id: "c08", tool: "none", answer: "I have asked billing to review your fee.", escalated: true, steps: 1 },
      { id: "c09", tool: "search_docs", answer: "The limit is 100 requests per minute.", steps: 2 },
      { id: "c10", tool: "export_invoices", answer: "Your CSV export is ready.", steps: 3 },
    ],
  };

  Object.assign(exports, { CHECKS: CHECKS.map(([k, label]) => ({ key: k, label })), score, compare, validate, SAMPLE });
})(typeof module !== "undefined" ? module.exports : (window.Evals = {}));
