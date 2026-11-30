# Learn Python

FutureReady Campus Learn의 Python 교재 원본입니다. 학생은 Learn의 Python 과정에서 퍼즐을 풀고 개발자 보드로 이어갑니다.

- `puzzle/`에는 3D 앱, 레슨, 판정 코드가 있습니다.
- `developer-board/`에는 Learn에서 쓰는 개발자 보드 수업 자료와 문제별 채점 기준이 있습니다. 편집기, 실행 엔진, 학생 학습 기록은 Learn에서 관리합니다.

```sh
python3 -m http.server 8770 --directory puzzle
python3.13 puzzle/py/test_puzzle.py
python3.13 puzzle/py/check_lessons.py
python3.13 tools/motion/check_explain.py
```

브라우저에서 http://localhost:8770/ 을 엽니다. Learn은 같은 main 커밋에서 개발자 보드 교재와 `publish-files.txt`에 지정된 퍼즐 파일을 가져옵니다.
