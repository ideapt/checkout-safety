#!/usr/bin/env python3
"""
실데이터 검증·스크린샷 스크립트 (GenRank.com API v2 실연결).

  GENRANK_API_KEY=grk_… npm run build
  GENRANK_API_KEY=grk_… python3 scripts/screenshot_live.py

- 빌드된 서버(npm run start, 포트 3100)를 직접 띄워 주요 라우트가 HTTP 200 과
  실데이터(측정 주·실제 질문·AI 답변 원문)를 돌려주는지 확인하고,
- checks/live_home_desktop.png (1440px) · checks/live_check_desktop.png (1440px) ·
  checks/live_home_mobile.png (390px) 등을 저장하고,
- 결과를 checks/live-check-report.json 에 남긴 뒤 서버를 정리한다.

이미 서버가 떠 있으면 BASE_URL=http://127.0.0.1:3100 을 주면 그 서버를 쓴다.
키는 서버 프로세스 환경변수로만 넘기고 파일·리포트·로그에 적지 않는다.
"""
import json
import os
import signal
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "checks"
OUT.mkdir(exist_ok=True)
CACHE = ROOT / ".genrank-cache"
CACHE.mkdir(exist_ok=True)

CHROME = os.environ.get(
    "CHROME_BIN", "/workspace/.local/chrome/chrome-headless-shell-linux64/chrome-headless-shell"
)
SYSROOT = os.environ.get("CHROME_SYSROOT", "/workspace/.local/chrome-sysroot/usr/lib/x86_64-linux-gnu")
NODE_BIN_DIR = os.environ.get("NODE_BIN_DIR", "/workspace/.local/node/bin")
NPM_BIN = os.environ.get("NPM_BIN", str(Path(NODE_BIN_DIR) / "npm"))
BASE = os.environ.get("BASE_URL", "http://127.0.0.1:3100").rstrip("/")

DESKTOP = {"width": 1440, "height": 900}
MOBILE = {"width": 390, "height": 844}


def wait_for(url: str, timeout: float = 45.0) -> bool:
    t0 = time.time()
    while time.time() - t0 < timeout:
        try:
            with urllib.request.urlopen(url, timeout=3) as r:
                if r.status == 200:
                    return True
        except Exception:
            time.sleep(0.5)
    return False


def http_get(url: str) -> tuple[int, str]:
    req = urllib.request.Request(url, headers={"User-Agent": "checkout-safety-verify/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=90) as r:
            return r.status, r.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode("utf-8", "replace")


def q(text: str) -> str:
    return urllib.parse.quote(text)


# (name, path, expected_status, must_contain[], must_not_contain[])
ROUTES = [
    ("home", "/", 200, ["2026-53주", "출처", "GenRank.com", "호텔 및 숙박", "질문 8개"], ["preview-banner"]),
    ("category_stay", "/c/places-accommodations", 200, ["호텔 및 숙박", "애견 동반 숙소 추천해 줘", "파라다이스시티", "측정 주"], ["preview-banner"]),
    ("category_dining_busan", "/c/places-dining/r/busan", 200, ["부산 맛집 추천해 줘", "부산광역시", "region-chip"], ["preview-banner"]),
    ("category_stay_seoul_fallback", "/c/places-accommodations/r/seoul", 200, ["지역 질문이 아직 없습니다", "애견 동반 숙소 추천해 줘", "홈에서 지역을 고르면"], ["preview-banner"]),
    ("check_family_resort", "/check/accommodations-best-family-resort-2", 200, ["아이랑 가기 좋은 키즈 리조트 추천해 줘", "출처:", "Claude Haiku 5.5", "측정 주"], ["preview-banner"]),
    ("check_busan_dining", "/check/places-dining--busan?r=busan", 200, ["부산 맛집 추천해 줘", "부산광역시", "region-chip"], ["preview-banner"]),
    ("check_national_with_region_fallback", "/check/accommodations-best-general?r=busan", 200, ["이 질문은 전국 단위로만 측정됩니다", "가성비 좋은 비즈니스호텔"], ["preview-banner"]),
    ("place_paradise", "/p/" + q("파라다이스시티"), 200, ["파라다이스시티", "4주 언급", "GenRank.com 분류", "출처:"], ["preview-banner"]),
    ("place_busan_gukbap", "/p/" + q("송정3대국밥-busan") + "?from=places-dining-korean--busan&r=busan", 200, ["송정3대국밥", "출처:"], ["preview-banner"]),
    ("region_busan", "/r/busan", 200, ["장소 유형 고르기", "부산광역시", "GenRank.com에서 보기"], ["preview-banner"]),
    ("search_hotel", "/search?q=" + q("호텔"), 200, ["호텔 및 숙박", "GenRank.com"], ["preview-banner"]),
    ("not_found", "/check/does-not-exist", 404, ["이 주소의 질문·장소가 없습니다"], []),
]


def main() -> None:
    proc = None
    log_file = None
    log_path = CACHE / "live-server.log"
    spawned = "BASE_URL" not in os.environ

    report = {"base": BASE, "routes": {}, "checks": {}, "console_errors": [], "spawned_server": spawned}

    try:
        if spawned:
            env = {**os.environ, "NEXT_TELEMETRY_DISABLED": "1"}
            env["PATH"] = NODE_BIN_DIR + os.pathsep + env.get("PATH", "")
            if not (env.get("GENRANK_API_KEY") or "").strip().startswith("grk_"):
                print("GENRANK_API_KEY 가 환경변수에 없습니다.", file=sys.stderr)
                sys.exit(1)
            log_file = open(log_path, "w", encoding="utf-8")
            proc = subprocess.Popen(
                [NPM_BIN, "run", "start"],
                cwd=str(ROOT),
                env=env,
                stdout=log_file,
                stderr=subprocess.STDOUT,
                start_new_session=True,
            )
            if not wait_for(BASE + "/", 45):
                print("서버가 45초 안에 응답하지 않았습니다.", file=sys.stderr)
                sys.exit(1)
        else:
            if not wait_for(BASE + "/", 10):
                print("BASE_URL 서버가 응답하지 않습니다:", BASE, file=sys.stderr)
                sys.exit(1)

        # ---------- HTTP route checks ----------
        for name, path, expect_status, must, must_not in ROUTES:
            status, html = http_get(BASE + path)
            entry = {
                "path": path,
                "status": status,
                "expected": expect_status,
                "bytes": len(html.encode("utf-8")),
                "ok": status == expect_status,
            }
            for needle in must:
                hit = needle in html
                entry[f"has:{needle}"] = hit
                if not hit:
                    entry["ok"] = False
            for needle in must_not:
                hit = needle in html
                entry[f"absent:{needle}"] = not hit
                if hit:
                    entry["ok"] = False
            report["routes"][name] = entry
            print(f"[route] {status} {path} ok={entry['ok']}")
            # 앞의 4개 라우트가 질문 결과(질문 수만큼 한도 차감)까지 합쳐 약 26회를 쓴다.
            # 분당 한도(개발 트랙 30회/분)에 닿지 않도록 여기서 1분 창을 비운다.
            if name == "category_stay_seoul_fallback":
                print("[route] 분당 요청 한도(30/분) 여유를 위해 50초 대기")
                time.sleep(50)
            else:
                time.sleep(1.2)

        # ---------- Browser checks & screenshots ----------
        with sync_playwright() as p:
            browser = p.chromium.launch(
                executable_path=CHROME,
                headless=True,
                args=["--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--font-render-hinting=none"],
                env={**os.environ, "LD_LIBRARY_PATH": SYSROOT},
            )

            # Desktop 1440px
            ctx = browser.new_context(
                viewport=DESKTOP,
                device_scale_factor=1,
                locale="ko-KR",
                timezone_id="Asia/Seoul",
                permissions=["clipboard-read", "clipboard-write"],
            )
            page = ctx.new_page()
            page.on("console", lambda m: report["console_errors"].append(m.text) if m.type == "error" else None)
            page.on("pageerror", lambda e: report["console_errors"].append(str(e)))

            page.goto(BASE + "/", wait_until="networkidle")
            page.wait_for_timeout(500)
            page.screenshot(path=str(OUT / "live_home_desktop.png"), full_page=True)
            report["checks"]["home_title"] = page.title()
            report["checks"]["home_h1"] = page.locator("h1").inner_text()
            report["checks"]["home_preview_banner_count"] = page.locator(".preview-banner").count()
            report["checks"]["home_type_cards"] = page.locator(".type-card").count()
            report["checks"]["home_type_metas"] = page.locator(".type-card .type-meta").all_inner_texts()[:8]
            report["checks"]["home_hero_facts"] = page.locator(".hero-facts").inner_text().splitlines()
            report["checks"]["home_source_line"] = page.locator(".source-line").first.inner_text()
            report["checks"]["home_region_select_disabled_for_stay"] = page.locator(".selector-region select").is_disabled()

            # 장소 유형을 '식당'으로 바꾸면 지역 선택지가 활성화되는지
            dining_card = page.locator(".type-card", has_text="식당").first
            dining_card.click()
            page.wait_for_timeout(200)
            report["checks"]["region_select_disabled_for_dining"] = page.locator(".selector-region select").is_disabled()
            report["checks"]["region_options_for_dining"] = page.locator(".selector-region select option").count()
            page.select_option(".selector-region select", "busan")
            page.click(".selector-action .btn-primary")
            page.wait_for_url("**/c/places-dining/r/busan", timeout=30000)
            page.wait_for_load_state("networkidle")
            page.wait_for_timeout(300)
            report["checks"]["selector_nav_url"] = page.url
            page.screenshot(path=str(OUT / "live_category_region_desktop.png"), full_page=True)

            # 카테고리 (전국, 숙소)
            page.goto(BASE + "/c/places-accommodations", wait_until="networkidle")
            page.wait_for_timeout(400)
            page.screenshot(path=str(OUT / "live_category_desktop.png"), full_page=True)
            report["checks"]["category_title"] = page.title()
            report["checks"]["category_question_rows"] = page.locator(".q-list .q-row").count()
            report["checks"]["category_first_question"] = page.locator(".q-list .q-row .q-main a").first.inner_text()
            report["checks"]["category_rank_top3"] = page.locator(".rank-list li").all_inner_texts()[:3]
            report["checks"]["category_source_line"] = page.locator(".source-line").first.inner_text()

            # 핵심: 실데이터 점검표
            page.goto(BASE + "/check/accommodations-best-family-resort-2", wait_until="networkidle")
            page.wait_for_timeout(400)
            # 답변 원문과 인용 출처가 스크린샷에 보이도록 첫·둘째 답변을 펼친다
            answer_items = page.locator(".answer-item")
            if answer_items.count() > 0:
                answer_items.nth(0).locator("summary").click()
            if answer_items.count() > 1:
                answer_items.nth(1).locator("summary").click()
            page.wait_for_timeout(250)
            citation_links = page.locator(".answer-item .answer-entities a")
            report["checks"]["check_visible_citation_links"] = citation_links.count()
            report["checks"]["check_first_citation_domains"] = citation_links.all_inner_texts()[:6]
            page.screenshot(path=str(OUT / "live_check_desktop.png"), full_page=True)
            report["checks"]["check_title"] = page.title()
            report["checks"]["check_ledger_rows"] = page.locator(".ledger-row").count()
            report["checks"]["check_gap_stamps"] = page.locator(".stamp-gap").count()
            report["checks"]["check_mentioned_stamps"] = page.locator(".stamp-ok").count()
            report["checks"]["check_source_line"] = page.locator(".source-line").first.inner_text()
            report["checks"]["check_answers_heading"] = page.locator("#answers-title").inner_text()
            report["checks"]["check_answer_count"] = page.locator(".answer-item").count()
            report["checks"]["check_preview_banner_count"] = page.locator(".preview-banner").count()

            # 체크·저장·공유·요약 (실데이터 페이지에서 동작 확인)
            boxes = page.locator(".check-box")
            boxes.nth(0).click()
            boxes.nth(2).click()
            page.wait_for_timeout(150)
            report["checks"]["live_localStorage_after_check"] = page.evaluate(
                "Object.fromEntries(Object.entries(localStorage).filter(([k]) => k.startsWith('precheck:')))"
            )
            page.reload(wait_until="networkidle")
            page.wait_for_timeout(300)
            report["checks"]["live_checked_after_reload"] = page.locator(".check-box[aria-checked='true']").count()
            report["checks"]["live_progress_text"] = page.locator(".progress-label").inner_text()
            page.click("text=공유 링크 복사")
            page.wait_for_timeout(250)
            share_url = page.evaluate("navigator.clipboard.readText()")
            report["checks"]["live_share_url"] = share_url
            page.click("text=요약 복사")
            page.wait_for_timeout(250)
            summary = page.evaluate("navigator.clipboard.readText()")
            report["checks"]["live_summary_first_lines"] = summary.splitlines()[:4]
            report["checks"]["live_check_url_has_share_param"] = "?c=" in share_url
            page.emulate_media(media="print")
            page.screenshot(path=str(OUT / "live_check_print.png"), full_page=True)
            page.emulate_media(media="screen")

            # 장소(엔티티) 페이지
            page.goto(BASE + "/p/" + q("파라다이스시티"), wait_until="networkidle")
            page.wait_for_timeout(400)
            page.screenshot(path=str(OUT / "live_place_desktop.png"), full_page=True)
            report["checks"]["place_title"] = page.title()
            report["checks"]["place_facts"] = page.locator(".place-facts").inner_text().splitlines()
            report["checks"]["place_source_line"] = page.locator(".source-line").first.inner_text()

            # 지역 페이지
            page.goto(BASE + "/r/busan", wait_until="networkidle")
            page.wait_for_timeout(300)
            page.screenshot(path=str(OUT / "live_region_desktop.png"), full_page=True)
            report["checks"]["region_busan_leaf_rows"] = page.locator(".leaf-row").count()
            report["checks"]["region_busan_first_leaf"] = page.locator(".leaf-row").first.inner_text().splitlines()[0]

            # 검색 페이지
            page.goto(BASE + "/search?q=" + q("호텔"), wait_until="networkidle")
            page.wait_for_timeout(300)
            page.screenshot(path=str(OUT / "live_search_desktop.png"), full_page=True)
            report["checks"]["search_result_rows"] = page.locator(".result-row").count()
            report["checks"]["search_first_result"] = page.locator(".result-row").first.inner_text().splitlines()[0]

            # 404(지수에 없는 슬러그)는 위 ROUTES 의 HTTP 검사(not_found = 404)에서 확인한다.
            # 브라우저에서 한 번 더 열면 분당 한도 누적으로 429 패널이 뜰 수 있어 여기서는 반복하지 않는다.
            ctx.close()

            # Mobile 390px
            ctx = browser.new_context(
                viewport=MOBILE,
                device_scale_factor=2,
                locale="ko-KR",
                timezone_id="Asia/Seoul",
            )
            page = ctx.new_page()
            page.goto(BASE + "/", wait_until="networkidle")
            page.wait_for_timeout(500)
            page.screenshot(path=str(OUT / "live_home_mobile.png"), full_page=True)
            report["checks"]["home_mobile_overflow"] = page.evaluate(
                "document.documentElement.scrollWidth > document.documentElement.clientWidth"
            )
            report["checks"]["home_mobile_scroll_width"] = page.evaluate("document.documentElement.scrollWidth")
            report["checks"]["home_mobile_client_width"] = page.evaluate("document.documentElement.clientWidth")
            report["checks"]["home_mobile_h1_size"] = page.evaluate(
                "getComputedStyle(document.querySelector('h1')).fontSize"
            )
            ctx.close()

            ctx = browser.new_context(
                viewport=MOBILE,
                device_scale_factor=2,
                locale="ko-KR",
                timezone_id="Asia/Seoul",
            )
            page = ctx.new_page()
            page.goto(BASE + "/check/accommodations-best-family-resort-2", wait_until="networkidle")
            page.wait_for_timeout(400)
            page.screenshot(path=str(OUT / "live_check_mobile.png"), full_page=True)
            report["checks"]["check_mobile_overflow"] = page.evaluate(
                "document.documentElement.scrollWidth > document.documentElement.clientWidth"
            )
            report["checks"]["check_mobile_ledger_rows"] = page.locator(".ledger-row").count()
            ctx.close()

            browser.close()

        report["checks"]["console_errors_after_live_pages"] = list(report["console_errors"])
    finally:
        if proc is not None:
            try:
                os.killpg(os.getpgid(proc.pid), signal.SIGTERM)
            except ProcessLookupError:
                pass
            try:
                proc.wait(timeout=8)
            except subprocess.TimeoutExpired:
                try:
                    os.killpg(os.getpgid(proc.pid), signal.SIGKILL)
                except ProcessLookupError:
                    pass
                proc.wait(timeout=5)
        if log_file is not None:
            log_file.close()
            try:
                text = log_path.read_text(encoding="utf-8", errors="replace")
                key = (os.environ.get("GENRANK_API_KEY") or "").strip()
                report["server_log_tail"] = text.splitlines()[-12:]
                report["api_key_in_server_log"] = bool(key) and key in text
            except FileNotFoundError:
                pass

    (OUT / "live-check-report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(report["checks"], ensure_ascii=False, indent=2))
    all_routes_ok = all(v["ok"] for v in report["routes"].values())
    print("ALL ROUTES OK:", all_routes_ok, "| console errors:", len(report.get("console_errors", [])))
    if not all_routes_ok:
        sys.exit(2)


if __name__ == "__main__":
    main()
