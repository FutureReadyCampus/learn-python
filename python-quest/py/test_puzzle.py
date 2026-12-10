"""python3 python-quest/py/test_puzzle.py 로 돌리는 실행기 자체 점검."""
from puzzle import MAX_FAILS, run

LINE = {'H': [[1, 1, 1, 1]], 'start': [0, 0, 1], 'gems': [[3, 0]], 'sws': [], 'portals': {},
        'tools': ['move', 'gem', 'for', 'var', 'def', 'if', 'while', 'left', 'right', 'sw'], 'max': 0, 'need': []}


def acts(r):
    return [a['t'] for a in r['runs'][0]['actions']]


def first(r):
    return r['runs'][0]


r = run(LINE, 'for _ in range(3):\n    move_forward()\ncollect_gem()\n')
assert r['ok'] and not first(r)['error'] and acts(r) == ['move'] * 3 + ['gem'], r
assert [a['ln'] for a in first(r)['actions']] == [2, 2, 2, 3]
assert first(r)['actions'][0]['from'] == [0, 0] and first(r)['actions'][0]['to'] == [1, 0]

# 기본 실행은 이동·줍기·스위치 실패 즉시 멈추고 계속 실행할 수 있어요.
MISSES = {**LINE, 'start': [0, 0, 3], 'sws': ['2,0']}
for command, event, msg in [('move_forward', 'bump', '앞이 막혀 있어요'),
                            ('collect_gem', 'gem', '여기엔 보석이 없어요'),
                            ('toggle_switch', 'sw', '여기엔 스위치가 없어요')]:
    r = run(MISSES, f'{command}()\nturn_left()\n')
    assert not r['ok'] and acts(r) == [event] and first(r)['can_continue'], r
    assert first(r)['error'] == {'line': 1, 'msg': msg} and 'failures' not in first(r), r

# 계속 실행하더라도 실패 기록이 남으면 목표에 닿아도 정답이 아니에요.
r = run(MISSES, 'move_forward()\ncollect_gem()\ntoggle_switch()\nturn_left()\nturn_left()\n'
        'move_forward()\nmove_forward()\ntoggle_switch()\nmove_forward()\ncollect_gem()\n', keep_going=True)
assert not r['ok'] and not first(r)['error'] and not first(r)['done'] and not first(r)['can_continue'], r
assert first(r)['failures'] == [{'ln': 1, 'msg': '앞이 막혀 있어요', 'at': [0, 0]},
                                {'ln': 2, 'msg': '여기엔 보석이 없어요', 'at': [0, 0]},
                                {'ln': 3, 'msg': '여기엔 스위치가 없어요', 'at': [0, 0]}], r
assert first(r)['actions'][0]['at'] == [0, 0] and '실패' in first(r)['goal_msg'], r
assert acts(r) == ['bump', 'gem', 'sw', 'turn', 'turn', 'move', 'move', 'sw', 'move', 'gem'], r
a = first(r)['actions']
assert [i.get('failure') for i in a] == [1, 2, 3] + [None] * 7, a
assert a[1]['ok'] is False and a[2]['ok'] is False and a[5]['from'] == [0, 0], a

# 실패 기록이 없는 정답은 그대로 통과해요.
r = run(MISSES, 'turn_left()\nturn_left()\nmove_forward()\nmove_forward()\ntoggle_switch()\nmove_forward()\ncollect_gem()\n')
assert r['ok'] and 'failures' not in first(r), r

# try: 안에서는 실패가 예외가 되어 except 로 넘어가요 (함수 안에서 불러도 마찬가지)
for command, event in [('move_forward', 'bump'), ('collect_gem', 'gem'), ('toggle_switch', 'sw')]:
    for keep_going in (False, True):
        r = run(MISSES, f'try:\n    {command}()\nexcept:\n    turn_left()\n', keep_going=keep_going)
        assert not first(r)['error'] and acts(r) == [event, 'turn'] and 'failures' not in first(r), r
        r = run(MISSES, f'def go():\n    {command}()\ntry:\n    go()\nexcept:\n    turn_left()\n',
                keep_going=keep_going)
        assert not first(r)['error'] and acts(r) == [event, 'turn'] and 'failures' not in first(r), r
r = run(MISSES, 'try:\n    move_forward()\nexcept:\n    pass\nmove_forward()\nturn_left()\n', keep_going=True)
assert acts(r) == ['bump', 'bump', 'turn'] and [f['ln'] for f in first(r)['failures']] == [5], r

for kind in ('Character', 'Expert'):
    r = run({**MISSES, 'slots': [[0, 0, 3]]},
            f'helper = {kind}()\nhelper.move_forward()\nhelper.collect_gem()\n'
            'helper.toggle_switch()\nhelper.turn_left()\n', keep_going=True)
    assert not r['ok'] and not first(r)['error'] and [f['ln'] for f in first(r)['failures']] == [2, 3, 4], r   # 도우미의 실패도 기록해요
    assert acts(r) == ['spawn', 'bump', 'gem', 'sw', 'turn'], r
    assert all(a['a'] == 1 for a in first(r)['actions']), r

r = run(LINE, 'for _ in range(3)\n    move_forward()\n')
assert r['static'] and r['static']['line'] == 1, r

r = run({**LINE, 'tools': ['move', 'gem']}, 'while True:\n    move_forward()\n', keep_going=True)
assert acts(r) == ['move'] * 3 + ['bump'] * (MAX_FAILS + 1), first(r)['error']
assert first(r)['error']['msg'].startswith('앞이 막혀 있어요. 실패가 너무 많아요') and '반복문' in r['conditions'][0] and not r['ok']

# 실패와 성공이 번갈아 나오는 무한 반복도 총 실패 횟수 상한으로 끝나요.
r = run({**LINE, 'tools': ['move', 'gem', 'left', 'while']},
        'while True:\n    move_forward()\n    turn_left()\n    turn_left()\n    turn_left()\n    turn_left()\n', keep_going=True)
assert first(r)['error'] and '실패가 너무 많아요' in first(r)['error']['msg'], first(r)['error']

r = run(LINE, 'x = 1\nwhile True:\n    x += 1\n')
assert '무한 반복' in first(r)['error']['msg'], r

r = run(LINE, 'def go(n):\n    for _ in range(n):\n        move_forward()\ngo(3)\ncollect_gem()\nprint("done", 1)\n')
assert r['ok'] and first(r)['actions'][-1] == {'t': 'print', 'ln': 6, 's': 'done 1'}, r

r = run({**LINE, 'check': {'var': 'gem_count'}}, 'gem_count = 0\nfor _ in range(3):\n    move_forward()\ncollect_gem()\n')
assert not r['ok'] and 'gem_count' in first(r)['goal_msg'], r

r = run(LINE, 'steps = [1, 2]\nprint(steps[5])\n')
assert first(r)['error']['line'] == 2 and 'IndexError' in first(r)['error']['msg'] and not first(r)['can_continue'], r

r = run({**LINE, 'need': ['def_args']}, 'def go():\n    move_forward()\n')
assert '꼭 써야' in r['conditions'][0], r
r = run({**LINE, 'need': ['call_def']},
        'def go():\n    move_forward()\nfor _ in range(3):\n    move_forward()\ncollect_gem()\n')
assert not r['ok'] and '직접 만든 함수 안에서' in first(r)['goal_msg'], r
r = run({**LINE, 'need': ['call_def']},
        'def go():\n    move_forward()\nfor _ in range(3):\n    go()\ncollect_gem()\n')
assert r['ok'] and first(r)['done'], r
r = run({**LINE, 'need': ['def_args', 'call_def', 'call_def_args']},
        'def unused(distance):\n    pass\ndef step():\n    move_forward()\n'
        'for _ in range(3):\n    step()\ncollect_gem()\n')
assert not r['ok'] and '매개변수를 사용하는 함수' in first(r)['goal_msg'], r
r = run({**LINE, 'need': ['def_args', 'call_def', 'call_def_args']},
        'def go(distance):\n    move_forward()\nfor _ in range(3):\n    go(0)\ncollect_gem()\n')
assert not r['ok'] and '매개변수를 사용하는 함수' in first(r)['goal_msg'], r
r = run({**LINE, 'need': ['def_args', 'call_def', 'call_def_args']},
        'def go(distance):\n    for _ in range(distance):\n        move_forward()\n'
        'def go():\n    move_forward()\nfor _ in range(3):\n    go()\ncollect_gem()\n')
assert not r['ok'] and '매개변수를 사용하는 함수' in first(r)['goal_msg'], r
r = run({**LINE, 'need': ['def_args', 'call_def', 'call_def_args']},
        'def go(distance):\n    for _ in range(distance):\n        move_forward()\ngo(3)\ncollect_gem()\n')
assert r['ok'] and first(r)['done'], r
r = run({**LINE, 'need': ['call_def', 'call_def_args']},
        'def miss(n):\n    for _ in range(n):\n        collect_gem()\n        toggle_switch()\n'
        'miss(1)\nfor _ in range(3):\n    move_forward()\ncollect_gem()\n', keep_going=True)
assert not r['ok'] and not first(r)['error'], r
assert not first(r)['function_action'] and not first(r)['parameterized_function_action'], r

# 같은 금지 명령이 반복돼도 한 번 안내하고, 모든 맵의 보석을 모아도 조건 위반이면 미완료
r = run({**LINE, 'tools': ['gem'], 'need': ['for'], 'max': 3, 'variants': [{}]},
        'move_forward()\n' * 3 + 'collect_gem()\n')
assert len(r['conditions']) == 3 and not r['ok'] and not r['static'], r
assert len(r['runs']) == 2 and all(m['done'] for m in r['runs']), r
assert acts(r) == ['move'] * 3 + ['gem'], r
r = run(LINE, 'move_forward()\nbreak\n')
assert r['static']['line'] == 2 and not r['runs'], r

# 빈 코드는 통과하면 안 된다
r = run({**LINE, 'gems': [], 'sws': []}, 'pass\n')
assert not r['ok'], r

# Some lessons require exactly the target number, while the default remains "at least".
EXACT = {**LINE, 'gems': [[1, 0], [2, 0], [3, 0]],
         'goal': {'collect': 2, 'collect_exact': True, 'all': False}}
r = run(EXACT, 'move_forward()\ncollect_gem()\nmove_forward()\ncollect_gem()\n')
assert r['ok'], r
r = run(EXACT, 'move_forward()\ncollect_gem()\nmove_forward()\ncollect_gem()\nmove_forward()\ncollect_gem()\n')
assert not first(r)['done'] and not r['ok'], r
r = run({**EXACT, 'goal': {'collect': 2, 'all': False}},
        'move_forward()\ncollect_gem()\nmove_forward()\ncollect_gem()\nmove_forward()\ncollect_gem()\n')
assert r['ok'], r                         # Other lessons still accept at least the target.

# 포털: 켜고 끄기
P = {'H': [[1, 1, 1, 1, 1]], 'start': [0, 0, 1], 'gems': [[4, 0]], 'sws': [], 'portals': {'a': [1, 0], 'b': [3, 0]},
     'tools': ['move', 'gem', 'var'], 'max': 0, 'need': []}
r = run(P, 'move_forward()\ncollect_gem()\n') if False else run(P, 'move_forward()\nmove_forward()\ncollect_gem()\n')
mv = first(r)['actions'][0]
assert mv['to'] == [1, 0] and mv['tele'] == [3, 0], mv
assert r['ok'], r                      # 순간이동 3 -> 한 칸 더 가면 4
r = run(P, 'portal_a.is_active = False\nmove_forward()\nmove_forward()\nmove_forward()\nmove_forward()\ncollect_gem()\n')
assert r['ok'] and first(r)['actions'][0] == {'t': 'portal', 'ln': 1, 'k': 'a', 'on': False}, r
assert first(r)['actions'][1]['tele'] is None

# 도우미와 잠금 발판
L = {'H': [[1, 1, 1, 1]], 'start': [0, 0, 1], 'gems': [[3, 0]], 'sws': [], 'portals': {}, 'slots': [[0, 0, 1]],
     'plats': [{'at': [2, 0], 'hi': 2}], 'tools': ['move', 'gem', 'var'], 'max': 0, 'need': []}
L['H'] = [[1, 1, 0, 1]]
r = run(L, 'move_forward()\nmove_forward()\n', keep_going=True)
assert not r['ok'] and [f['ln'] for f in first(r)['failures']] == [2] and acts(r) == ['move', 'bump'], r
r = run(L, 'helper = Expert()\nhelper.turn_lock_up()\n')
assert not r['ok'] and first(r)['actions'][0]['t'] == 'spawn' and first(r)['actions'][1]['t'] == 'lock'

# world.place
W = {'H': [[1, 0, 0, 1]], 'start': [0, 0, 1], 'gems': [], 'sws': [], 'portals': {},
     'goal': {'collect': 1}, 'tools': ['move', 'gem', 'var', 'for'], 'max': 0, 'need': []}
r = run(W, 'world.place(Block(), at_column=1, row=0)\nworld.place(Block(), at_column=2, row=0)\n'
           'world.place(Gem(), at_column=2, row=0)\nmove_forward()\nmove_forward()\ncollect_gem()\n')
assert r['ok'], r
assert [a['t'] for a in first(r)['actions']][:3] == ['place'] * 3
r = run(W, 'world.place(Block(), at_column=9, row=0)\n')
assert '세상 안' in first(r)['error']['msg'], r

# Opt-in distinct pickup target: repeatedly reusing one placement cannot satisfy a four-cell goal.
PLACEMENT_GOAL = {'H': [[1, 1, 1, 1, 1]], 'start': [0, 0, 1], 'gems': [], 'sws': [], 'portals': {},
                  'goal': {'collect': 4, 'collect_distinct': 4}, 'tools': ['place', 'gem', 'for', 'move'], 'max': 0, 'need': []}
r = run(PLACEMENT_GOAL,
        'for _ in range(4):\n    world.place(Gem(), at_column=0, row=0)\n    collect_gem()\n')
assert not r['ok'] and not first(r)['done'] and '1/4곳' in first(r)['goal_msg'], r
r = run({**PLACEMENT_GOAL, 'goal': {'collect': 4, 'collect_exact': True, 'collect_distinct': 4}},
        'for _ in range(5):\n    world.place(Gem(), at_column=0, row=0)\n    collect_gem()\n')
assert not r['ok'] and not first(r)['done'] and first(r)['goal_msg'] is None, r
r = run(PLACEMENT_GOAL,
        'world.place(Gem(), at_column=1, row=0)\nworld.place(Gem(), at_column=2, row=0)\n'
        'world.place(Gem(), at_column=3, row=0)\nworld.place(Gem(), at_column=4, row=0)\n'
        'for _ in range(4):\n    move_forward()\n    collect_gem()\n')
assert r['ok'] and first(r)['done'], r

# 변형 맵: 모두 통과해야 ok
V = {**LINE, 'variants': [{'H': [[1, 1, 1, 1, 1]], 'gems': [[4, 0]]}]}   # 기본 맵 + 변형 1개 = 2번 실행
r = run(V, 'for _ in range(3):\n    move_forward()\ncollect_gem()\n')
assert not r['ok'] and len(r['runs']) == 2 and r['runs'][1]['can_continue'], r
r = run(V, 'for _ in range(3):\n    move_forward()\ncollect_gem()\nmove_forward()\n',
        case_index=1, keep_going=True)
assert len(r['runs']) == 1 and acts(r)[-2:] == ['gem', 'move'] and first(r)['failures'][0]['ln'] == 3, r
r = run(V, 'while not is_on_gem():\n    move_forward()\ncollect_gem()\n')
assert r['ok'] and len(r['runs']) == 2, r

# 새 문법 검사
r = run({**LINE, 'need': ['not']}, 'while not is_blocked():\n    move_forward()\ncollect_gem()\n')
assert r['ok'], r
r = run({**LINE, 'need': ['kwargs']}, 'move_forward()\n')
assert '이름을 붙인' in r['conditions'][0], r

# 이전 레슨은 부분 문자열, 정확한 보고를 요청한 레슨은 마지막 줄을 확인한다.
walk = 'move_forward()\n' * 3 + 'collect_gem()\n'
def reports(check, output):
    return run({**LINE, 'check': check}, walk + 'print("중간 기록")\nprint(' + repr(output) + ')')['ok']

assert reports({'out': '1'}, '13')
for value in ('1', '보석 1개', '주운 수는 1입니다.'):
    assert reports({'report_collected': True}, value), value
for value in ('13', '11', '-1', '1.5', '1개, 2개', '1\n9'):
    assert not reports({'report_collected': True}, value), value
assert reports({'last_line': '보석 1개'}, '보석 1개')
for value in ('다른 보석 1개', '보석 1개요', '보석 1개\n보석 3개', '보석 1개 '):
    assert not reports({'last_line': '보석 1개'}, value), value

# 특정 순서로 발판 상태를 바꾸는 목표도 실제 실행을 확인한다.
LOCK_LINE = {**LINE, 'slots': [[0, 0, 1, 'expert']],
             'check': {'lock_states': [{'up': True}, {'up': False, 'byte_at': [3, 0]}]}}
locks = 'helper = Expert()\nhelper.turn_lock_up()\nmove_forward()\nmove_forward()\nmove_forward()\ncollect_gem()\nhelper.turn_lock_down()\n'
r = run(LOCK_LINE, locks)
assert r['ok'] and [a['up'] for a in first(r)['actions'] if a['t'] == 'lock'] == [True, False], r
r = run(LOCK_LINE, locks.replace('helper.turn_lock_down()\n', ''))
assert not r['ok'] and '내리게 해요' in first(r)['goal_msg'], r
r = run(LOCK_LINE, locks.replace('helper.turn_lock_down()\n', '').replace(
    'helper.turn_lock_up()\n', 'helper.turn_lock_down()\nhelper.turn_lock_up()\n'))
assert not r['ok'] and '내리게 해요' in first(r)['goal_msg'], r
r = run(LOCK_LINE, locks.replace('helper.turn_lock_down()\n', '').replace(
    'move_forward()\nmove_forward()\nmove_forward()',
    'move_forward()\nhelper.turn_lock_down()\nmove_forward()\nmove_forward()'))
assert not r['ok'] and '끝 발판' in first(r)['goal_msg'], r

print('ok')
