"""로컬 Python Quest 서버로 완주와 재접속을 확인한다. python tools/check_progress.py [포트]"""
import sys

from playwright.sync_api import sync_playwright

url = f"http://127.0.0.1:{sys.argv[1] if len(sys.argv) > 1 else '8770'}/"
board = "/problem-solving-with-python/chapter/1/lesson/1/step/1"

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(channel="chrome")
    page = browser.new_page()
    page.goto(url)
    page.wait_for_function("!!window.leaveExplain")
    assert page.locator("#progress").inner_text() == "전체 0/169문제 완료"
    page.evaluate("async () => { leaveExplain(); load(LEVELS.length - 1); await win() }")
    assert page.locator("#win .board-link").is_hidden()
    page.locator("#next").click()
    assert page.evaluate("lv.id") == "T1-1"

    # 이전 저장 기록에 중복·폐기된 ID가 있고 도전 퍼즐 하나만 남았어요.
    page.evaluate("""() => {
        const ids = LEVELS.map(level => level.id).filter(id => id !== 'T1-5');
        localStorage.setItem('bp-solved', JSON.stringify([...ids, ids[0], 'retired']));
    }""")
    page.reload()
    page.wait_for_function("!!window.leaveExplain")
    assert page.evaluate("lv.id") == "T1-5"
    assert page.locator("#progress").inner_text() == "전체 168/169문제 완료"
    assert page.locator(".sh .board-link").is_hidden()
    page.evaluate("async () => { leaveExplain(); await win() }")
    finish = page.locator("#win .board-link")
    assert finish.is_visible() and finish.get_attribute("target") == "_top"
    assert finish.get_attribute("href") == "https://learn.futurereadycampus.com/problem-solving-with-python/chapter/1/lesson/1/step/1"
    page.reload()
    page.locator(".sh .board-link").wait_for()
    assert page.locator("#progress").inner_text() == "전체 169/169문제 완료"
    assert page.locator(".sg > span:last-child").all_text_contents() == [
        "코드 · 30/30", "코드 · 71/71", "코드 · 68/68"
    ]

    # Learn의 배포 경로를 로컬에서 재현해서 상대 링크와 상위 창 이동을 확인해요.
    page.route("**/python-quest-assets/**", lambda route: route.fulfill(
        response=route.fetch(url=route.request.url.replace("/python-quest-assets/", "/"))
    ))
    page.route("**/host", lambda route: route.fulfill(
        content_type="text/html", body='<iframe src="/python-quest-assets/index.html"></iframe>'
    ))
    page.route("**" + board, lambda route: route.fulfill(content_type="text/html", body="Problem Solving with Python"))
    page.goto(url + "host")
    link = page.frame_locator("iframe").locator(".sh .board-link")
    link.wait_for()
    assert link.get_attribute("href") == board
    link.click()
    page.wait_for_url(url.rstrip("/") + board)
    # 같은 브라우저의 두 탭에서 동시에 완료해도 두 기록이 남아요.
    context = browser.new_context()
    tabs = [context.new_page(), context.new_page()]
    for tab, index in zip(tabs, [0, 1]):
        tab.goto(url)
        tab.wait_for_function("!!window.leaveExplain")
        tab.evaluate("index => { leaveExplain(); load(index) }", index)
    for tab in tabs:
        tab.evaluate("() => { window.saved = win() }")
    for tab in tabs:
        tab.evaluate("() => window.saved")
        tab.wait_for_function("document.querySelector('#progress').textContent === '전체 2/169문제 완료'")
    browser.close()
print("Python Quest 완주·재접속·Problem Solving with Python 이동 확인")
