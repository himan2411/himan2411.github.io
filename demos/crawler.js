// Read web server access logs and report which AI crawlers fetch what.
// User agents can be faked, so the report says "claims to be"; verify IPs before acting.
(function (exports) {
  // [match, name, company, purpose]
  const BOTS = [
    ["GPTBot", "GPTBot", "OpenAI", "training"],
    ["OAI-SearchBot", "OAI-SearchBot", "OpenAI", "search"],
    ["ChatGPT-User", "ChatGPT-User", "OpenAI", "user request"],
    ["PerplexityBot", "PerplexityBot", "Perplexity", "search"],
    ["Perplexity-User", "Perplexity-User", "Perplexity", "user request"],
    ["ClaudeBot", "ClaudeBot", "Anthropic", "training"],
    ["Claude-SearchBot", "Claude-SearchBot", "Anthropic", "search"],
    ["Claude-User", "Claude-User", "Anthropic", "user request"],
    ["Googlebot", "Googlebot", "Google", "search"],
    ["bingbot", "Bingbot", "Microsoft", "search"],
    ["Applebot", "Applebot", "Apple", "search"],
    ["Amazonbot", "Amazonbot", "Amazon", "search"],
    ["meta-externalagent", "Meta-ExternalAgent", "Meta", "training"],
    ["CCBot", "CCBot", "Common Crawl", "training"],
    ["Bytespider", "Bytespider", "ByteDance", "training"],
    ["DuckAssistBot", "DuckAssistBot", "DuckDuckGo", "user request"],
    ["MistralAI-User", "MistralAI-User", "Mistral", "user request"],
  ];

  // Combined log format: ip - - [time] "METHOD path HTTP/x" status bytes "referer" "agent"
  const LINE = /^(\S+) \S+ \S+ \[([^\]]+)\] "(\S+) (\S+)[^"]*" (\d{3}) \S+ "[^"]*" "([^"]*)"/;

  function parseLine(line) {
    const m = LINE.exec(line);
    if (!m) return null;
    return { ip: m[1], time: m[2], method: m[3], path: m[4].split("?")[0], status: +m[5], agent: m[6] };
  }

  function identify(agent) {
    const a = agent.toLowerCase();
    for (const [match, name, company, purpose] of BOTS) if (a.includes(match.toLowerCase())) return { name, company, purpose };
    return null;
  }

  function analyze(text) {
    const lines = String(text).split(/\r?\n/).filter((l) => l.trim());
    let parsed = 0, skipped = 0, total = 0;
    const bots = new Map(), pages = new Map();
    for (const line of lines) {
      const r = parseLine(line);
      if (!r) { skipped++; continue; }
      parsed++;
      total++;
      const bot = identify(r.agent);
      if (!bot) continue;
      const b = bots.get(bot.name) || { ...bot, requests: 0, errors: 0, blocked: 0, pages: new Set(), last: "" };
      b.requests++;
      if (r.status >= 400) b.errors++;
      if (r.status === 401 || r.status === 403 || r.status === 429) b.blocked++;
      b.pages.add(r.path);
      b.last = r.time;
      bots.set(bot.name, b);
      const p = pages.get(r.path) || { path: r.path, hits: 0, bots: new Set() };
      p.hits++;
      p.bots.add(bot.name);
      pages.set(r.path, p);
    }
    const botList = [...bots.values()].map((b) => ({ ...b, pages: b.pages.size })).sort((a, b) => b.requests - a.requests);
    const pageList = [...pages.values()].map((p) => ({ path: p.path, hits: p.hits, bots: [...p.bots].sort() })).sort((a, b) => b.hits - a.hits);
    const aiRequests = botList.reduce((s, b) => s + b.requests, 0);
    return { parsed, skipped, total, aiRequests, bots: botList, pages: pageList };
  }

  // Invented sample log so the page works without uploading anything.
  function sample() {
    const agents = {
      GPTBot: "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.2; +https://openai.com/gptbot)",
      "OAI-SearchBot": "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; OAI-SearchBot/1.0; +https://openai.com/searchbot",
      "ChatGPT-User": "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ChatGPT-User/1.0; +https://openai.com/bot",
      PerplexityBot: "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot)",
      ClaudeBot: "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; ClaudeBot/1.0; +claudebot@anthropic.com)",
      Googlebot: "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
      bingbot: "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)",
      CCBot: "CCBot/2.0 (https://commoncrawl.org/faq/)",
      human: "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_6) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.6 Safari/605.1.15",
    };
    const plan = [
      ["GPTBot", "/pricing", 200, 6], ["GPTBot", "/blog/invoicing-guide", 200, 4], ["GPTBot", "/integrations", 403, 5],
      ["OAI-SearchBot", "/pricing", 200, 3], ["OAI-SearchBot", "/", 200, 2],
      ["ChatGPT-User", "/pricing", 200, 4], ["ChatGPT-User", "/changelog", 200, 1],
      ["PerplexityBot", "/", 200, 3], ["PerplexityBot", "/pricing", 200, 2], ["PerplexityBot", "/app", 500, 2],
      ["ClaudeBot", "/blog/invoicing-guide", 200, 3], ["ClaudeBot", "/integrations", 403, 2],
      ["Googlebot", "/", 200, 9], ["Googlebot", "/pricing", 200, 6], ["Googlebot", "/integrations", 200, 4],
      ["bingbot", "/", 200, 4], ["bingbot", "/pricing", 200, 2],
      ["CCBot", "/blog/invoicing-guide", 200, 2],
      ["human", "/", 200, 30], ["human", "/pricing", 200, 14], ["human", "/app", 200, 22],
    ];
    const out = [];
    let t = 0;
    for (const [bot, path, status, count] of plan) {
      for (let i = 0; i < count; i++) {
        t++;
        const h = String(8 + (t % 12)).padStart(2, "0"), m = String((t * 7) % 60).padStart(2, "0");
        out.push(`203.0.113.${(t % 200) + 1} - - [20/Oct/2026:${h}:${m}:00 +0000] "GET ${path} HTTP/1.1" ${status} 5120 "-" "${agents[bot]}"`);
      }
    }
    return out.join("\n");
  }

  Object.assign(exports, { BOTS, parseLine, identify, analyze, sample });
})(typeof module !== "undefined" ? module.exports : (window.Crawler = {}));
