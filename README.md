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
