"""Check the address data used by Learn's active lesson and step links."""
import json
from pathlib import Path


def main():
    path = Path(__file__).resolve().parents[1] / 'problem-solving-with-python/python-routes.json'
    routes = json.loads(path.read_text(encoding='utf-8'))['routes']
    seen = set()
    steps = set()
    for row in routes:
        expected = '/problem-solving-with-python/chapter/{chapter}/lesson/{lesson}/step/{step}'.format(**row)
        if row['path'] != expected or expected in seen or row['step_id'] in steps:
            raise ValueError(f'Inconsistent or ambiguous sidebar route: {row}')
        seen.add(expected)
        steps.add(row['step_id'])
    # This exact deep link is exercised in Learn web/tests/sidebar-scroll.spec.ts.
    lesson = '/problem-solving-with-python/chapter/5/lesson/9/step/'
    for index in (1, 2):
        if lesson + str(index) not in seen:
            raise ValueError(f'Missing sidebar regression route: {lesson}{index}')
    print(f'{len(routes)} unique canonical routes; Chapter 5 Lesson 9 steps 1 and 2 present')


if __name__ == '__main__':
    main()
