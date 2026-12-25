# 목차가 현재 수업을 따라오는지 확인하기

교재 저장소에서는 `python3 tools/check_sidebar_routes.py`로 주소와 단계 ID의 중복 및 불일치를 찾습니다. 화면에서 선택과 스크롤을 처리하는 곳은 [Learn #773](https://github.com/FutureReadyCampus/learn/pull/773)입니다.

Learn의 [브라우저 테스트](https://github.com/FutureReadyCampus/learn/blob/main/web/tests/sidebar-scroll.spec.ts)와 같은 조건으로 확인하려면 창을 1440 × 520으로 줄이고 아래 순서로 진행합니다.

1. 로그인한 Learn에서 `/problem-solving-with-python/chapter/5/lesson/9/step/1`을 직접 엽니다.
2. 현재 챕터가 펼쳐지고 9강과 1단계가 스크롤 없이 보이는지 확인합니다.
3. 목차만 맨 위로 스크롤한 뒤 새로고침합니다. 현재 위치가 다시 보여야 합니다.
4. 다음 단계로 이동한 뒤 뒤로 가기와 앞으로 가기를 합니다. 주소, 현재 단계 강조, 선택한 레슨이 함께 바뀌어야 합니다.
5. 목차가 움직이는 동안 본문 위치나 키보드 초점이 튀지 않는지 확인합니다.

주소 검사만 통과했고 화면에서 재현된다면 브라우저, 창 크기와 재현한 경로를 Learn 쪽에 남겨 주세요.
