# Learn Python

FutureReady Campus Learn의 Python 교재 원본입니다. 학생은 Learn에서 Python Quest로 시작하고 Problem Solving with Python에서 새 문제에 도전합니다.

- `python-quest/`에는 3D 앱, 레슨, 판정 코드가 있습니다.
- `problem-solving-with-python/`에는 Learn에서 쓰는 Problem Solving with Python 수업 자료와 문제별 채점 기준이 있습니다. 편집기, 실행 엔진, 학생 학습 기록은 Learn에서 관리합니다.

## 처음 기여하기

누구나 [열린 이슈](https://github.com/FutureReadyCampus/learn-python/issues)에서 질문하거나 개선을 제안할 수 있습니다. 코드를 수정하려면 [기여 체크리스트](https://github.com/FutureReadyCampus/learn-python/issues/61)를 따라 내 계정에 저장소를 복사한 뒤(Fork) 수정한 내용을 Pull Request로 보내세요.

## Python Quest 실행과 검사

저장소 최상위 폴더에서 다음 명령을 실행한 뒤 브라우저에서 [Python Quest](http://localhost:8770/)를 엽니다.

```sh
python3 -m http.server 8770 --directory python-quest
```

서버를 실행한 채 새 터미널에서 같은 폴더로 이동해 실행기, 레슨, 유닛 설명을 차례로 검사합니다.

```sh
python3.13 python-quest/py/test_puzzle.py
python3.13 python-quest/py/check_lessons.py
python3.13 tools/motion/check_explain.py
```

Learn은 같은 `main` 커밋에서 Problem Solving with Python 교재와 `publish-files.txt`에 지정된 퍼즐 파일을 가져옵니다.
