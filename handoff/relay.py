"""Local handoff harness for an append-only, host-owned conversation snapshot."""
import argparse
import json
from pathlib import Path


class Relay:
    """The host supplies raw messages and receipts. A model receives only the packet."""

    def __init__(self, thread):
        if not isinstance(thread, str) or not thread:
            raise ValueError('missing thread')
        self.thread = thread
        self.rows = []
        self.ids = set()
        self.sent = 0

    def append(self, rows):
        batch = []
        seen = set()
        pos = self.rows[-1]['position'] if self.rows else -1
        for row in rows:
            key = row['id']
            if (not isinstance(key, str) or not key or key in self.ids or key in seen
                    or row['thread'] != self.thread or type(row['position']) is not int
                    or row['position'] <= pos or row['role'] not in ('user', 'agent')
                    or not isinstance(row['text'], str) or not row['text']
                    or row.get('truncated', False) is not False):
                raise ValueError('invalid, truncated, out-of-order or cross-thread message')
            pos = row['position']
            seen.add(key)
            batch.append(dict(id=key, position=pos, role=row['role'], text=row['text']))
        self.rows.extend(batch)
        self.ids.update(seen)

    @property
    def revision(self):
        return len(self.rows)

    def packet(self, visible, verified, *, incremental=False):
        """Only exact, host-confirmed ID + text matches count as already delivered."""
        if not self.rows or not isinstance(visible, dict) or not isinstance(verified, list):
            raise ValueError('need messages, visible records and verified progress')
        start = self.sent if incremental else 0
        delta = [dict(r) for r in self.rows[start:]
                 if r['role'] == 'user' and visible.get(r['id']) != r['text']]
        result = dict(thread=self.thread, base=start, revision=self.revision,
                      recover=delta, verified=list(verified))
        self.sent = self.revision
        return result


class DraftHost:
    """Single-session simulator. One in-memory draft, one host-approved change at a time."""

    def __init__(self, relay):
        self.relay = relay
        self.version = 0
        self.text = ''
        self.approved = None
        self.pending = None
        self.done = set()

    def approve(self, target, text):
        # Invoked by a trusted host only. An approval binds the exact draft and state.
        if self.pending or not target or not text or not self.relay.revision:
            raise ValueError('resolve pending work or supply a complete draft')
        self.approved = (self.relay.revision, self.version, target, text)

    def execute(self, revision, version, action, target, text, *, delivery='ok'):
        if self.pending:
            return 'reconcile-first'
        if action != 'save-draft':
            return 'not-authorized'
        key = (revision, version, target, text)
        if key in self.done:
            return 'already-saved'
        if revision != self.relay.revision or self.relay.sent != revision:
            return 'refresh-context'
        if version != self.version:
            return 'refresh-target'
        if self.approved != key:
            return 'not-authorized'
        if delivery not in ('ok', 'timeout-before', 'timeout-after'):
            raise ValueError('invalid transport simulation')
        self.approved = None
        if delivery != 'timeout-before':
            self.text = text
            self.version += 1
        if delivery != 'ok':
            self.pending = key
            return 'unknown'
        self.done.add(key)
        return 'saved'

    def reconcile(self):
        if not self.pending:
            return 'nothing-pending'
        _, version, _, text = self.pending
        if self.version == version + 1 and self.text == text:
            self.done.add(self.pending)
            outcome = 'confirmed-saved'
        elif self.version == version:
            outcome = 'not-saved-reauthorize'
        else:
            return 'conflict'
        self.pending = None
        return outcome


def demo():
    r = Relay('demo')
    r.append([dict(thread='demo', id='a', position=1, role='user', text='甲场 09:40，乙场 16:05。'),
              dict(thread='demo', id='b', position=3, role='agent', text='建议两场一起改。'),
              dict(thread='demo', id='c', position=5, role='user', text='只把甲场改到 10:25。')])
    host = DraftHost(r)
    first = r.packet({'a': r.rows[0]['text']}, ['乙场已交付'])
    host.approve('甲', '10:25')
    r.append([dict(thread='demo', id='d', position=8, role='user', text='甲场再改到 10:40。仅保存草稿。')])
    stale = host.execute(3, 0, 'save-draft', '甲', '10:25')
    update = r.packet({}, ['乙场已交付'], incremental=True)
    host.approve('甲', '10:40')
    request = (4, 0, 'save-draft', '甲', '10:40')
    events = [stale, host.execute(*request, delivery='timeout-after'),
              host.execute(*request), host.reconcile(), host.execute(*request)]
    return dict(initial=first, update=update, events=events,
                draft=host.text, writes=host.version)


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('snapshot', nargs='?', type=Path)
    path = cli.parse_args().snapshot
    if path:
        data = json.loads(path.read_text(encoding='utf-8'))
        relay = Relay(data['thread'])
        relay.append(data['messages'])
        output = relay.packet(data.get('visible', {}), data.get('verified', []))
    else:
        output = demo()
    print(json.dumps(output, ensure_ascii=False, indent=2))
