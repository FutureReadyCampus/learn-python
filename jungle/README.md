# 정글 탐험 미리보기

이 저장소 루트에서 Node.js 22와 npm으로 실행합니다.

```sh
cd jungle
npm ci
npm test
npm run build
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

- [정글 탐험](http://127.0.0.1:8080/)에서 첫 숲길을 열고 방향키로 이동합니다. 스페이스로 통나무를 넘고 보석을 모은 뒤 문 앞에서 E를 누릅니다. 3D 미로에는 WebGL이 필요합니다.
- [문제만 보기](http://127.0.0.1:8080/?review#IntroducingTheShell)에서는 바로 이야기와 문제를 확인합니다. 왼쪽에서 주제를 바꾸거나 미로로 전환할 수 있습니다.
- [비교](http://127.0.0.1:8080/?review#ConditionComparisons)와 [누적](http://127.0.0.1:8080/?review#LoopAccumulation)은 각각 세 관문이 있습니다.
- 연습 상태는 이 브라우저의 미로와 문제 모드에 따로 저장됩니다. **처음부터**를 눌러 해당 모드와 주제의 기록만 지울 수 있습니다.

## 수정 및 공유

80개 문제의 이야기, 예시, 문제, 조각, 정답, 해설은 `missions.json`에 있습니다. 비교와 누적은 `src/Boundary.tsx`와 `src/Accumulation.tsx`를 수정합니다. `topics.mjs`가 교재의 `python-lessons`에서 82개 주제의 제목과 순서를 가져옵니다. 교재의 제목이나 순서를 바꾸면 다시 빌드하세요. 개발 서버는 `npm run dev`로 실행합니다.

빌드한 `dist/`의 내용만 정적 서버의 원하는 경로에 두면 됩니다. 하위 경로에서는 끝에 슬래시를 붙입니다. 예를 들어 `/jungle/?review#ConditionComparisons`로 비교 문제를 검수할 수 있습니다. 자동 게시 설정은 없습니다.

이 미리보기에는 연습을 위한 정답이 포함됩니다. 서버 채점, 수강 기록, 로그인과 연결되지 않습니다.
