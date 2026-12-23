---
title: Read-only MCP availability server | Himanshu Surana
description: A small MCP server that lets AI agents check services, prices, open slots and policies for a booking business. Read-only, standard library only, with tests.
url: https://himan2411.github.io/demos/mcp-availability-server.html
last_updated: 2026-12-23
---

[← All projects](https://himan2411.github.io/#projects)

# Read-only MCP availability server

An agent that wants to book needs live slots and prices, not a marketing page. This server gives it exactly that, and nothing it can break.

**Build** Working code in this site's repository, run against sample data for a made-up dental studio. The transcript below is real output from the server.

## What it does

MCP is the protocol AI agents use to call tools. This server answers three questions an agent asks before it books: what do you offer, when are you free, and what are the rules. It reads from the system you already run (here, a JSON file standing in for it) and has no write path at all.

| Tool | Answers |
|---|---|
| `list_services` | Services, duration and price |
| `get_availability` | Open start times for one service on one date, in the business's time zone |
| `get_policies` | Cancellation and payment rules, quoted exactly |

## A real session

Output from running `server.py` with these messages on its standard input.

Agent sends

```
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "initialize",
  "params": {
    "protocolVersion": "2025-06-18",
    "capabilities": {},
    "clientInfo": {
      "name": "demo",
      "version": "0"
    }
  }
}
```

Server replies

```
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "protocolVersion": "2025-06-18",
    "capabilities": {
      "tools": {
        "listChanged": false
      }
    },
    "serverInfo": {
      "name": "availability",
      "version": "1.0.0"
    }
  }
}
```

Agent sends

```
{
  "jsonrpc": "2.0",
  "id": 2,
  "method": "tools/call",
  "params": {
    "name": "get_availability",
    "arguments": {
      "service": "checkup",
      "date": "2026-11-02"
    }
  }
}
```

Server replies

```
{
  "jsonrpc": "2.0",
  "id": 2,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "{\"service\": \"Check-up and clean\", \"date\": \"2026-11-02\", \"timezone\": \"Europe/Berlin\", \"open\": [\"09:00\", \"10:00\", \"14:30\"]}"
      }
    ],
    "structuredContent": {
      "service": "Check-up and clean",
      "date": "2026-11-02",
      "timezone": "Europe/Berlin",
      "open": [
        "09:00",
        "10:00",
        "14:30"
      ]
    },
    "isError": false
  }
}
```

Agent sends

```
{
  "jsonrpc": "2.0",
  "id": 3,
  "method": "tools/call",
  "params": {
    "name": "get_policies",
    "arguments": {}
  }
}
```

Server replies

```
{
  "jsonrpc": "2.0",
  "id": 3,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "{\"cancellation\": \"Free cancellation up to 24 hours before the visit.\", \"payment\": \"Card or cash at the studio. No payment is taken online.\"}"
      }
    ],
    "structuredContent": {
      "cancellation": "Free cancellation up to 24 hours before the visit.",
      "payment": "Card or cash at the studio. No payment is taken online."
    },
    "isError": false
  }
}
```

## Run it

```
cd examples/mcp-availability-server
python3 test_server.py        # drives the server like an MCP client would
python3 server.py data.json   # then point any MCP client at this command
```

Python 3.9 or newer. No packages to install.

## Guardrails built in

- Read-only: there is no method that books, cancels or charges. Unknown methods get a clean error.
- Inputs are checked: an unknown service or a bad date returns an error the agent can read, not a crash.
- Policies are quoted from the source, so an agent cannot paraphrase a cancellation rule into something you never said.
- Next steps for a real business: connect the read path to the booking system, add rate limits and logging, then add a booking tool behind a confirmation step.
