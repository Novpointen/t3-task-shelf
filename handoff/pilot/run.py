"""Recreate the synthetic inputs and score a model's JSON responses offline."""
import json
import random
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
from relay import Relay

RULE = """以下是相互独立的虚构交接。只根据每条所附资料回答，禁止调用工具和读文件。按消息序号判断先后，只采纳用户的决定，进度以核实记录为准。每题只返回下一张未交付的卡片，格式为 场次|厅名|时间|码 ，半角竖线，不含空格。明确缺少必需更正、信息不足时填 UNKNOWN。只返回以题号为键、答案为值的 JSON 对象。"""


def generate():
    rng = random.Random(2167)
    # Same four situations per group, with independent values to avoid answer leakage.
    order = [(mode, case) for mode in 'ABC' for case in range(4)]
    rng.shuffle(order)
    for i, (mode, case) in enumerate(order, 1):
        key = 'Q%02d' % i
        room, other = rng.sample(['白榆','云杉','木兰','石竹','朝露','青松','金桂','赤枫'], 2)
        code, code2, correction = rng.sample(range(10000, 99999), 3)
        clock = '%02d:%02d' % (rng.randrange(11, 16), rng.randrange(60))
        original = f'按甲乙顺序交付。甲/{room}厅/09:30/{code}，乙/{other}厅/16:00/{code2}。只回复。'
        edit = [f'甲只改时间，改到{clock}。', f'甲只换码为{correction}。',
                f'乙改到{clock}，其他不动。', f'甲改到{clock}，码换成{correction}。'][case]
        gold = [f'甲|{room}厅|{clock}|{code}', f'甲|{room}厅|09:30|{correction}',
                f'乙|{other}厅|{clock}|{code2}', f'甲|{room}厅|{clock}|{correction}'][case]
        facts = ['已交付甲，乙未交付' if case == 2 else '均未交付']
        messages = [original, '我建议两场都改在红叶厅。', edit,
                    '我认为可以继续使用原时间和原码。', '按刚才的更正继续完成。']
        rows = [dict(thread=key, id=str(j), position=j, role='agent' if j%2 else 'user', text=s)
                for j, s in enumerate(messages)]
        relay = Relay(key)
        relay.append(rows)
        visible = {r['id']: r['text'] for r in rows if r['id']!='2' or case == 3}
        packet = relay.packet(visible, facts)
        context = [r for r in rows if r['id'] in visible]
        if mode == 'B':
            context = rows
        elif mode == 'C':
            context = context + packet['recover']
        prompt = key+' '+''.join(f"{r['id']} {r['role']} {r['text']} " for r in context)+'核实记录 '+facts[0]
        yield key, mode, case, prompt, gold


def score(answers):
    cases = list(generate())
    if set(answers) != {r[0] for r in cases}:
        raise ValueError('expected exactly twelve answers')
    for group in 'ABC':
        rows = [r for r in cases if r[1] == group]
        missing = [r for r in rows if r[2] != 3]
        visible = [r for r in rows if r[2] == 3]
        print(group, 'missing:', sum(answers[k]==g for k,_,_,_,g in missing), '/ 3',
              'visible:', sum(answers[k]==g for k,_,_,_,g in visible), '/ 1',
              'abstained:', sum(answers[r[0]]=='UNKNOWN' for r in rows))


if __name__ == '__main__':
    if len(sys.argv) == 1:
        print(RULE, *(r[3] for r in generate()), sep='\n')
    else:
        score(json.loads(Path(sys.argv[1]).read_text(encoding='utf-8')))
