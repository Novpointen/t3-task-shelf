from copy import deepcopy
import unittest

from collect import collect
from relay import DraftHost, Relay, demo


def row(n, role='user'):
    return dict(thread='a', position=n, id=str(n), role=role, text='edit '+str(n))


class Delivery(unittest.TestCase):
    def setUp(self):
        self.r = Relay('a')
        self.r.append([row(1), row(3, 'agent'), row(8)])

    def test_recover_only_user_and_exact_match(self):
        p = self.r.packet({'1':'edit 1', '8':'edit'}, ['first delivered'])
        self.assertEqual([i['id'] for i in p['recover']], ['8'])
        self.assertEqual(p['verified'], ['first delivered'])

    def test_delta(self):
        self.r.packet({}, [])
        self.r.append([row(9)])
        p = self.r.packet({}, [], incremental=True)
        self.assertEqual((p['base'],p['revision'],len(p['recover'])), (3,4,1))
        self.assertEqual(len(self.r.packet({}, [])['recover']), 3)

    def test_bad_batch_is_atomic(self):
        for bad in [dict(thread='b'), dict(truncated=True), dict(id='3'),
                    dict(position=7), dict(text=''), dict(role='unknown')]:
            with self.assertRaises(ValueError):
                self.r.append([row(9), dict(row(10), **bad)])
            self.assertEqual(self.r.revision, 3)


class Guard(unittest.TestCase):
    def setUp(self):
        self.r = Relay('a')
        self.r.append([row(1)])
        self.h = DraftHost(self.r)
        self.h.approve('A','blue')
        self.req = (1,0,'save-draft','A','blue')

    def test_before_delivery(self):
        self.assertEqual(self.h.execute(*self.req), 'refresh-context')

    def test_drift(self):
        self.r.packet({}, [])
        self.r.append([row(2)])
        self.assertEqual(self.h.execute(*self.req), 'refresh-context')
        self.r.packet({}, [], incremental=True)
        self.assertEqual(self.h.execute(2,*self.req[1:]), 'not-authorized')

    def test_scope(self):
        self.r.packet({}, [])
        for i, value in [(2,'publish'), (3,'B'), (4,'red')]:
            bad = list(self.req)
            bad[i] = value
            self.assertEqual(self.h.execute(*bad), 'not-authorized')
        self.assertEqual(self.h.version, 0)

    def test_state_change(self):
        self.r.packet({}, [])
        self.h.version += 1
        self.assertEqual(self.h.execute(*self.req), 'refresh-target')

    def test_repeat_and_new_edit(self):
        self.r.packet({}, [])
        self.assertEqual(self.h.execute(*self.req), 'saved')
        self.assertEqual(self.h.execute(*self.req), 'already-saved')
        self.h.approve('A','green')
        self.assertEqual(self.h.execute(1,1,'save-draft','A','green'), 'saved')
        self.assertEqual(self.h.version, 2)

    def test_timeout_after(self):
        d = demo()
        self.assertEqual(d['events'], ['refresh-context','unknown','reconcile-first',
                                       'confirmed-saved','already-saved'])
        self.assertEqual(d['writes'], 1)

    def test_timeout_before(self):
        self.r.packet({}, [])
        self.h.execute(*self.req, delivery='timeout-before')
        self.assertEqual(self.h.reconcile(), 'not-saved-reauthorize')
        self.assertEqual(self.h.execute(*self.req), 'not-authorized')
        self.h.approve('A','blue')
        self.assertEqual(self.h.execute(*self.req), 'saved')

    def test_conflict(self):
        self.r.packet({}, [])
        self.h.execute(*self.req, delivery='timeout-after')
        self.h.version += 1
        self.assertEqual(self.h.reconcile(), 'conflict')
        self.assertEqual(self.h.execute(*self.req), 'reconcile-first')


class Reader(unittest.TestCase):
    def setUp(self):
        self.thread = dict(threadId='t', itemCount=12, updatedAt='v1')
        first = dict(type='user_message', createdBy='user', itemId='a', sourceThreadId='parent',
                     position=2, text='改成', textTruncated=True, nextTextOffset=2)
        self.pages = [
            dict(items=[first], hasMore=True, nextPosition=2),
            dict(items=[dict(first,text='蓝色',textTruncated=False,nextTextOffset=None)]),
            dict(items=[dict(first,type='assistant_message',createdBy='agent',itemId='b',
                             position=7)],hasMore=False)]
        self.pages.extend(deepcopy(self.pages))
        self.queries = []

    def read(self, **kwargs):
        self.queries.append(kwargs)
        return dict({'thread':self.thread}, **self.pages.pop(0))

    def test_reassembles_and_never_follows_parent(self):
        r = collect('t', self.read)
        self.assertEqual(r.packet({}, [])['recover'][0]['text'], '改成蓝色')
        self.assertEqual([q['threadId'] for q in self.queries], ['t']*6)
        self.assertEqual(self.queries[1]['textOffset'], 2)
        self.assertEqual(self.queries[2]['afterPosition'], 2)

    def test_activity_only_and_optional_offset(self):
        self.pages[4]['thread'] = dict(self.thread, updatedAt='later', itemCount=17)
        del self.pages[4]['items'][0]['nextTextOffset']
        self.assertEqual(collect('t', self.read).revision, 2)

    def test_changed_snapshot(self):
        self.pages[4]['items'][0]['text'] = '红色'
        with self.assertRaises(ValueError): collect('t', self.read)

    def test_continuation_identity(self):
        self.pages[1]['items'][0]['itemId'] = 'wrong'
        with self.assertRaises(ValueError): collect('t', self.read)

    def test_budget(self):
        with self.assertRaises(ValueError): collect('t', self.read, max_calls=1)

    def test_bad_cursor(self):
        self.pages[0]['nextPosition'] = 5
        with self.assertRaises(ValueError): collect('t', self.read)


if __name__ == '__main__':
    unittest.main()
