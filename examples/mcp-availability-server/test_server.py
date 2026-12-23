"""Drive the server over stdio the way an MCP client does. Run: python3 test_server.py"""
import json
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).parent


def session(messages):
    proc = subprocess.run(
        [sys.executable, str(HERE / "server.py")],
        input="".join(json.dumps(m) + "\n" for m in messages),
        capture_output=True, text=True, timeout=10, check=True,
    )
    return [json.loads(line) for line in proc.stdout.splitlines()]


replies = session([
    {"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {"protocolVersion": "2025-06-18", "capabilities": {}, "clientInfo": {"name": "test", "version": "0"}}},
    {"jsonrpc": "2.0", "method": "notifications/initialized"},
    {"jsonrpc": "2.0", "id": 2, "method": "tools/list"},
    {"jsonrpc": "2.0", "id": 3, "method": "tools/call", "params": {"name": "get_availability", "arguments": {"service": "checkup", "date": "2026-11-02"}}},
    {"jsonrpc": "2.0", "id": 4, "method": "tools/call", "params": {"name": "get_availability", "arguments": {"service": "tattoo", "date": "2026-11-02"}}},
    {"jsonrpc": "2.0", "id": 5, "method": "bookings/create"},
])

assert [r["id"] for r in replies] == [1, 2, 3, 4, 5], "the notification gets no reply"
assert replies[0]["result"]["serverInfo"]["name"] == "availability"
assert [t["name"] for t in replies[1]["result"]["tools"]] == ["list_services", "get_availability", "get_policies"]
assert replies[2]["result"]["structuredContent"]["open"] == ["09:00", "10:00", "14:30"]
assert replies[3]["result"]["isError"] is True
assert replies[4]["error"]["code"] == -32601, "there is no write path"
print("mcp server: all checks passed")
