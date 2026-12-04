# Learn Python

FutureReady Campus Learn의 Python 교재 원본입니다. 학생은 Learn에서 Python Quest로 시작하고 Problem Solving with Python에서 새 문제에 도전합니다.

- `python-quest/`에는 3D 앱, 레슨, 판정 코드가 있습니다.
- `problem-solving-with-python/`에는 Learn에서 쓰는 Problem Solving with Python 수업 자료와 문제별 채점 기준이 있습니다. 편집기, 실행 엔진, 학생 학습 기록은 Learn에서 관리합니다.

```sh
python3 -m http.server 8770 --directory python-quest
python3.13 python-quest/py/test_quest.py
python3.13 python-quest/py/check_lessons.py
python3.13 tools/motion/check_explain.py
```

브라우저에서 http://localhost:8770/ 을 엽니다. Learn은 같은 main 커밋에서 Problem Solving with Python 교재와 `publish-files.txt`에 지정된 Python Quest 파일을 가져옵니다.

## stage에서 Learn 화면 확인

Learn 런타임 체크아웃에서 아래 명령을 실행합니다. `../learn-python`은 이 저장소를 체크아웃한 경로입니다.

```sh
uv run python scripts/python_stage_preview.py ../learn-python
```

명령이 표시하는 로컬 링크를 열면 Learn의 `/python/`에서 두 과정을 고를 수 있습니다.
미리보기는 `origin/stage`의 정확한 커밋을 임시 Learn 인스턴스로 가져옵니다. 운영 DB와 로그인은 사용하지 않으며 완료나 제출을 서버에 기록하지 않습니다. Python Quest는 문제를 자유롭게 열어 브라우저에서 실행할 수 있습니다. Problem Solving with Python은 교재와 편집기까지 미리 볼 수 있습니다.
