"""Refresh with git show fdcab16:room.json | python3 extract-activity.py > src/calls.js
Keep only numeric times, fixed role/tool indices and error bit. Labels are constants, never copied from user data.
"""
from datetime import datetime
import json
import re
import sys

roles = ['Conductor', 'Builder', 'Optimizer', 'Verifier', 'Evaluator']
tools = ['shell', 'read', 'edit', 'write', 'execute']
# The export provides a shell command in the result, not the call. Only
# project operation classes. The player reveals these after the result.
actions = [
    (r'handoff\.py\s+post\b', 'Post handoff'),
    (r'\bwatch\.sh\b', 'Watch progress'),
    (r'\bgit\s+(?:-C\s+\S+\s+)?commit\b', 'Commit changes'),
    (r'\bgit\s+(?:-C\s+\S+\s+)?pull\b', 'Pull changes'),
    (r'\bgit\s+(?:-C\s+\S+\s+)?status\b', 'Check Git status'),
    (r'\bgit\s+(?:-C\s+\S+\s+)?diff\b', 'Compare changes'),
    (r'\bgit\s+(?:-C\s+\S+\s+)?log\b', 'Read Git history'),
    (r'\bgit\s+(?:-C\s+\S+\s+)?rev-parse\b', 'Check revision'),
    (r'\bharness\s+run\b', 'Run stage checks'),
    (r'\bdocker\s+build\b', 'Build container'),
    (r'\bdocker\s+run\b', 'Run container'),
    (r'\b(?:selftest|test_policy_interface)\.py\b', 'Test script'),
    (r'\bserve\.py\b', 'Service script'),
    (r'\bpython(?:3(?:\.\d+)?)?\b', 'Run Python'),
    (r'\b(?:grep|rg)\b', 'Search text'),
    (r'\b(?:cat|sed|head|tail|wc)\b.*\bledger-[1-4]\.md\b', 'Inspect ledger'),
    (r'\b(?:cat|sed|head|tail|wc)\b.*\bstage-[1-4]\.md\b', 'Inspect stage spec'),
    (r'\b(?:cat|sed|head|tail|wc)\b', 'Read text'),
    (r'\b(?:ls|find)\b', 'List files'),
    (r'\bgit\s+', 'Git command'),
    (r'\bdate\b', 'Check time'),
    (r'\bsleep\b', 'Wait'),
]
labels = ['Run command', 'Read file', 'Edit file', 'Write file', 'Execute tool']
for _, label in actions:
    labels.append(label)

def operation(name, payload):
    if name == 'shell':
        command = payload['name'].splitlines()[0]
        for pattern, label in actions:
            if re.search(pattern, command):
                return labels.index(label)
    return tools.index(name)

calls, results = {}, {}
for message in json.load(sys.stdin)['messages']:
    kind = message['messageType']
    if kind not in ('tool_call', 'tool_result'):
        continue
    try:
        payload = json.loads(message['content'])
    except json.JSONDecodeError:
        if kind == 'tool_result':
            continue
        raise
    key = (roles.index(message['senderName']), payload['tool_call_id'])
    t = datetime.fromisoformat(message['insertedAt'].replace('Z', '+00:00'))
    assert t.date().isoformat() == '2026-12-21' and t.utcoffset().total_seconds() == 0
    ms = 1000*(t.hour*3600 + t.minute*60 + t.second) + t.microsecond//1000
    if kind == 'tool_call':
        assert key not in calls
        assert payload['name'] in tools
        calls[key] = (ms, payload['name'])
    else:
        assert key not in results and isinstance(payload['is_error'], bool)
        results[key] = (ms, int(payload['is_error']), operation(calls[key][1], payload))

assert len(calls) == 1794 and len(results) == 1793 and results.keys() <= calls.keys()
rows = [[] for _ in roles]
for key, (start, tool) in calls.items():
    end, error, action = results.get(key, (0, 0, tools.index(tool)))
    assert not end or end >= start
    rows[key[0]].append([start, tools.index(tool), end, error, action])
print('// Run 08 · UTC milliseconds, tool index, result time (0 if missing), error bit, result action.')
print('const toolActions=' + json.dumps(labels) + ';')
print('const callTimes=' + json.dumps([sorted(row) for row in rows], separators=(',', ':')) + ';')
