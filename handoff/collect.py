"""Read the current T3 messages view through a caller-provided read(**kwargs)."""
if __package__:
    from .relay import Relay
else:
    from relay import Relay


def collect(thread_id, read, *, max_calls=128):
    """Return a relay only after finishing the page chain. Never follow lineage IDs."""
    calls = 0

    def fetch(**options):
        nonlocal calls
        if calls >= max_calls:
            raise ValueError('read budget exceeded')
        calls += 1
        result = read(threadId=thread_id, view='messages', maxCharsPerItem=20000, **options)
        thread = result['thread']
        if thread['threadId'] != thread_id:
            raise ValueError('wrong thread')
        return result

    # Reads can append activity and change itemCount/updatedAt. Compare the
    # ordered message index and actual user text instead, using one shared budget.
    first = _scan(thread_id, fetch)
    if first.rows != _scan(thread_id, fetch).rows:
        raise ValueError('message snapshot changed')
    return first


def _scan(thread_id, fetch):
    cursor = -1
    relay = Relay(thread_id)
    while True:
        page = fetch(afterPosition=cursor, limit=100)
        rows = []
        for item in page['items']:
            kind = item['type']
            if kind not in ('user_message', 'assistant_message'):
                raise ValueError('unsupported message type')
            user = kind == 'user_message'
            if user and item['createdBy'] != 'user':
                raise ValueError('ambiguous user message')
            # A fork may contain inherited messages. Never fetch from the parent.
            # Only user text enters the recovery packet. Agent rows are index entries.
            text = item['text'] if user else '[agent]'
            offset, part = 0, item
            while user and part['textTruncated']:
                nxt = part['nextTextOffset']
                if type(nxt) is not int or nxt <= offset:
                    raise ValueError('bad continuation')
                offset = nxt
                part, = fetch(itemId=item['itemId'], textOffset=offset)['items']
                if (any(part[k] != item[k] for k in
                        ('itemId', 'type', 'createdBy', 'position', 'sourceThreadId'))
                        or not part['text']):
                    raise ValueError('mismatched continuation')
                text += part['text']
            if user and (part['textTruncated'] is not False or part.get('nextTextOffset') is not None):
                raise ValueError('ambiguous ending')
            rows.append(dict(id=item['itemId'], position=item['position'], thread=thread_id,
                             role='user' if user else 'agent', text=text))
        relay.append(rows)
        if page['hasMore'] is False:
            return relay
        nxt = page['nextPosition']
        if (page['hasMore'] is not True or not rows or type(nxt) is not int
                or nxt <= cursor or nxt != rows[-1]['position']):
            raise ValueError('broken page chain')
        cursor = nxt
