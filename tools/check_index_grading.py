"""Test the authored TRAIN lesson with the actual Learn predicate (#54).

Pass a trusted Learn checkout as the only argument. No student code is run.
"""
import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "problem-solving-with-python"
STEP = 'AddingStrings.bridge_index_exercise'
CASES = [
    ("print('TRAIN'[-1])", True),
    ("TRAIN = 'TRAIN'\nprint(TRAIN[-1])", True),
    ("word = 'TRAIN'\nprint(word[4])", True),
    ("word = 'TRAIN'\nletter = word[-1]\nprint(letter)", True),
    ("print('N')", False),
    ("print('BARN'[-1])", False),
    ("print('TRAIN'[0])", False),
    ("word = 'TRAIN'\nword = 'BARN'\nprint(word[-1])", False),
]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('learn', type=Path)
    args = parser.parse_args()
    runtime = args.learn.resolve() / 'runtime'
    if not (runtime / 'file_edition.py').is_file():
        parser.error('Expected a Learn checkout containing runtime/file_edition.py')
    sys.path.insert(0, str(runtime))
    from file_edition import CONTENT_GRADERS, content_matches

    routes = json.loads((ROOT / 'python-routes.json').read_text(encoding='utf-8'))['routes']
    train, = [row for row in routes if row['step_id'] == STEP]
    if train['path'] != '/problem-solving-with-python/chapter/4/lesson/2/step/5':
        raise ValueError('Check the public TRAIN link against the current syllabus')
    directory = ROOT / 'python-lessons'
    exercises = 0
    for path in sorted(directory.glob('*.json')):
        lesson = json.loads(path.read_text(encoding='utf-8'))
        if lesson.get('template') != 'exercise':
            continue
        exercises += 1
        kind = lesson['grading']['kind']
        if kind != 'native' and kind not in CONTENT_GRADERS:
            raise ValueError(f'{path.name}: unknown grading kind {kind}')
    print(f'{exercises} exercise grading kinds recognized (metadata only)')
    grading = json.loads((directory / f'{STEP}.json').read_text(encoding='utf-8'))['grading']
    if (grading['kind'], grading['text'], grading['output']) != ('last-character', 'TRAIN', 'N\n'):
        raise ValueError('Check the TRAIN prompt, expected output and grading policy')
    for code, expected in CASES:
        if bool(content_matches(code, grading)) != expected:
            raise AssertionError(f'Expected {expected} for {code!r}')
    print('TRAIN predicate: 4 valid answers accepted, 4 invalid answers rejected')


if __name__ == '__main__':
    main()
