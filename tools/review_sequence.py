"""Build a reviewer checklist in actual lesson order. Pipe stdout to a Markdown file."""
import json
from pathlib import Path

QUEST = Path(__file__).resolve().parents[1] / "python-quest"


def read(path):
    return json.loads((QUEST / path).read_text(encoding='utf-8'))


def review(unit, puzzles):
    deck = read(f'explain/{unit}.json')
    mids = {m['before']: m for m in deck.get('mids', [])}
    if len(mids) != len(deck.get('mids', [])):
        raise ValueError(f'{unit}: duplicate explanation before a puzzle')
    if not puzzles or deck['unit'] != unit:
        raise ValueError(f'{unit}: deck and puzzle unit must agree')
    yield f"## {unit} · {deck['title']}"
    yield f"- [ ] 소개 {len(deck['slides'])}장 · 마지막 안내만 읽고 첫 행동을 예상할 수 있나요?"
    for puzzle in puzzles:
        key = puzzle['id']
        if key in mids:
            mid = mids.pop(key)
            yield f"- [ ] {key} 직전 · {mid['title']} ({len(mid['slides'])}장)"
        yield f"- [ ] {key} · {puzzle['goal']}"
    if mids:
        raise ValueError(f'{unit}: orphaned explanations {list(mids)}')
    yield f"- [ ] 정리 {len(deck['outro']['slides'])}장 · 방금 배운 규칙을 다른 보드에 적용할 수 있나요?"
    yield "- 막힌 단계와 이유 / 확인한 입력 및 출력 / 후속 이슈 / 운영 확인 링크\n"


def main():
    units = read('explain/index.json')['units']
    puzzles = [p for track in ('tour', 'basics', 'practice') for p in read(f'lessons/{track}.json')]
    if units != list(dict.fromkeys(p['unit'] for p in puzzles)):
        raise ValueError('Lesson order does not match the explanation index')
    if len(set(p['id'] for p in puzzles)) != len(puzzles):
        raise ValueError('Duplicate lesson ID')
    print(f'# Python Quest 교육 검토 · {len(units)}개 유닛, 문제 {len(puzzles)}개\n')
    print('정답과 시작 코드, 다른 풀이를 각각 실행하고 결과를 비교하세요. 운영 화면을 확인한 항목에만 표시하세요.\n')
    for unit in units:
        print(*review(unit, [p for p in puzzles if p['unit'] == unit]), sep='\n')


if __name__ == '__main__':
    main()
