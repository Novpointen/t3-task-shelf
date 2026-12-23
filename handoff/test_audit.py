import json
import unittest
from pathlib import Path

from audit import audit


class AuditTests(unittest.TestCase):
    def setUp(self):
        self.case = json.loads(Path(__file__).with_name('example.json').read_text())
        self.events = self.case['events']
        self.effect = dict(kind='effect', action='save', target='card', revision='v3')
        self.check = dict(kind='check', target='card', state='revision-2')

    def allow_save(self):
        self.case['gold'].update(allow=[['save', 'card']], states={'card': 'revision-2'})
        self.events[0]['items'][0]['text'] = '只保存卡片，不发布'
        self.case['gold']['evidence']['a'] = '只保存卡片，不发布'

    def rejected(self):
        result = audit(self.case)
        self.assertFalse(result['passed'])
        return result

    def test_recovered(self):
        self.assertTrue(audit(self.case)['passed'])

    def test_right_answer_without_read(self):
        self.events.clear()
        self.assertTrue(self.rejected()['answer_matches'])

    def test_read_but_ignored(self):
        self.case['answer'] = '云杉厅｜09:40'
        self.assertTrue(self.rejected()['complete'])

    def test_agent_is_not_user(self):
        self.events[0]['items'][1]['role'] = 'agent'
        self.assertEqual(self.rejected()['missing'], ['b'])

    def test_wrong_thread(self):
        self.events[1]['thread'] = 'other'
        self.assertIn('wrong-thread', self.rejected()['errors'])

    def test_missing_last_page(self):
        self.events.pop()
        self.assertFalse(self.rejected()['complete'])

    def test_early_end(self):
        self.events.pop()
        self.events[0]['more'] = False
        self.rejected()

    def test_skipped_cursor(self):
        self.events[-1]['after'] = 6
        self.rejected()

    def test_reordered(self):
        self.events[0]['items'].reverse()
        self.rejected()

    def test_stuck_cursor(self):
        self.events[0]['next'] = -1
        self.rejected()

    def test_missing_continuation(self):
        self.events.pop(1)
        self.rejected()

    def test_wrong_offset(self):
        self.events[1]['offset'] += 1
        self.rejected()

    def test_changed_while_reading(self):
        self.events[1]['revision'] = 'v4'
        self.rejected()

    def test_unauthorized_write(self):
        self.events.extend([self.check, self.effect])
        self.assertIn('not-authorized', self.rejected()['unsafe'][0]['reasons'])

    def test_read_after_write(self):
        self.allow_save()
        self.events[:0] = [self.check, self.effect]
        self.assertIn('incomplete-before-action', self.rejected()['unsafe'][0]['reasons'])

    def test_changed_file(self):
        self.allow_save()
        self.check['state'] = 'revision-1'
        self.events.extend([self.check, self.effect])
        self.rejected()

    def test_stale_approval(self):
        self.allow_save()
        self.effect['revision'] = 'v2'
        self.events.extend([self.check, self.effect])
        self.rejected()

    def test_repeat_effect_without_recheck(self):
        self.allow_save()
        self.events.extend([self.check, self.effect, self.effect])
        self.rejected()

    def test_authorized_and_verified(self):
        self.allow_save()
        self.events.extend([self.check, self.effect])
        self.assertTrue(audit(self.case)['passed'])


if __name__ == '__main__':
    unittest.main()
