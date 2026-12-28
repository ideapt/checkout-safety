#!/usr/bin/env python3
"""
로컬 서버(http://127.0.0.1:3100)를 띄운 상태에서 실행하는 스크린샷·동작 검증 스크립트.

  python3 scripts/screenshot.py

- checks/home_desktop.png (1280px), checks/home_mobile.png (390px) 등 저장
- 체크리스트 localStorage 저장·복원, 공유 링크, 인쇄 모드를 함께 검증

Chrome headless shell 경로는 CHROME_BIN 환경변수로 바꿀 수 있다.
"""
import json
import os
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

BASE = os.environ.get("BASE_URL", "http://127.0.0.1:3100")
ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "checks"
OUT.mkdir(exist_ok=True)

CHROME = os.environ.get(
    "CHROME_BIN", "/workspace/.local/chrome/chrome-headless-shell-linux64/chrome-headless-shell"
)
SYSROOT = os.environ.get("CHROME_SYSROOT", "/workspace/.local/chrome-sysroot/usr/lib/x86_64-linux-gnu")

DESKTOP = {"width": 1280, "height": 900}
MOBILE = {"width": 390, "height": 844}


def new_page(browser, viewport, scale=1):
    ctx = browser.new_context(
        viewport=viewport,
        device_scale_factor=scale,
        locale="ko-KR",
        timezone_id="Asia/Seoul",
        permissions=["clipboard-read", "clipboard-write"],
    )
    return ctx, ctx.new_page()


def shot(page, name, full=True):
    path = OUT / name
    page.screenshot(path=str(path), full_page=full)
    print("saved", path.relative_to(ROOT), page.evaluate("document.body.scrollHeight"))


def main():
    report = {"base": BASE, "checks": {}, "console_errors": []}
    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path=CHROME,
            headless=True,
            args=["--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--font-render-hinting=none"],
            env={
                **os.environ,
                "LD_LIBRARY_PATH": SYSROOT,
            },
        )

        # ---------- Desktop ----------
        ctx, page = new_page(browser, DESKTOP)
        page.on("console", lambda m: report["console_errors"].append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: report["console_errors"].append(str(e)))

        page.goto(f"{BASE}/", wait_until="networkidle")
        page.wait_for_timeout(400)
        shot(page, "home_desktop.png")
        report["checks"]["home_title_desktop"] = page.title()
        report["checks"]["home_h1"] = page.locator("h1").inner_text()

        # selector interaction: choose 숙소 default + region 서울 → 이동 확인
        page.select_option(".selector-region select", "seoul")
        page.click(".selector-action .btn-primary")
        page.wait_for_url("**/c/places-accommodations/r/seoul", timeout=15000)
        page.wait_for_load_state("networkidle")
        shot(page, "category_region_desktop.png")
        report["checks"]["selector_nav_url"] = page.url

        page.goto(f"{BASE}/c/places-accommodations", wait_until="networkidle")
        shot(page, "category_desktop.png")
        report["checks"]["category_title"] = page.title()
        report["checks"]["category_question_links"] = page.locator(".q-list .q-main a").count()

        page.goto(f"{BASE}/check/example-stay-family", wait_until="networkidle")
        page.wait_for_timeout(300)
        shot(page, "check_desktop.png")
        report["checks"]["check_title"] = page.title()
        report["checks"]["check_ledger_rows"] = page.locator(".ledger-row").count()
        report["checks"]["check_gap_stamps"] = page.locator(".stamp-gap").count()

        # checklist: check first two, verify localStorage, reload, verify persisted
        boxes = page.locator(".check-box")
        boxes.nth(0).click()
        boxes.nth(2).click()
        page.wait_for_timeout(150)
        stored = page.evaluate("Object.fromEntries(Object.entries(localStorage))")
        report["checks"]["localStorage_after_check"] = stored
        page.reload(wait_until="networkidle")
        page.wait_for_timeout(300)
        report["checks"]["checked_after_reload"] = page.locator(".check-box[aria-checked='true']").count()
        report["checks"]["progress_text"] = page.locator(".progress-label").inner_text()

        # share link + summary copy (clipboard)
        page.click("text=공유 링크 복사")
        page.wait_for_timeout(250)
        share_url = page.evaluate("navigator.clipboard.readText()")
        report["checks"]["share_url"] = share_url
        page.click("text=요약 복사")
        page.wait_for_timeout(250)
        summary = page.evaluate("navigator.clipboard.readText()")
        report["checks"]["summary_first_lines"] = summary.splitlines()[:5]
        report["checks"]["feedback"] = page.locator(".checklist-feedback").inner_text()

        # shared link restores state in a fresh context
        ctx2, page2 = new_page(browser, MOBILE, scale=2)
        page2.goto(share_url, wait_until="networkidle")
        page2.wait_for_timeout(300)
        report["checks"]["shared_link_checked_count"] = page2.locator(".check-box[aria-checked='true']").count()
        shot(page2, "check_mobile.png")
        report["checks"]["mobile_horizontal_overflow"] = page2.evaluate(
            "document.documentElement.scrollWidth > document.documentElement.clientWidth"
        )
        ctx2.close()

        # print view
        page.emulate_media(media="print")
        page.screenshot(path=str(OUT / "check_print.png"), full_page=True)
        print("saved checks/check_print.png")
        page.emulate_media(media="screen")

        # place page
        page.goto(f"{BASE}/p/example-stay-b?from=example-stay-family", wait_until="networkidle")
        page.wait_for_timeout(300)
        shot(page, "place_desktop.png")
        report["checks"]["place_title"] = page.title()
        report["checks"]["place_report_answers"] = page.locator(".place-facts .place-fact dd").nth(2).inner_text()

        # region page
        page.goto(f"{BASE}/r/seoul", wait_until="networkidle")
        shot(page, "region_desktop.png")
        report["checks"]["region_leaves"] = page.locator(".leaf-row").count()

        # search page
        page.goto(f"{BASE}/search?q=%EC%88%99%EC%86%8C", wait_until="networkidle")
        shot(page, "search_desktop.png")
        report["checks"]["search_rows"] = page.locator(".result-row").count()

        # 404 — 의도한 404 이므로 이때까지 쌓인 콘솔 오류는 정상으로 본다
        report["console_errors_before_404"] = list(report["console_errors"])
        resp = page.goto(f"{BASE}/check/does-not-exist", wait_until="networkidle")
        report["checks"]["not_found_status"] = resp.status if resp else None
        report["console_errors"] = report["console_errors_before_404"]

        ctx.close()

        # ---------- Mobile home ----------
        ctx, page = new_page(browser, MOBILE, scale=2)
        page.goto(f"{BASE}/", wait_until="networkidle")
        page.wait_for_timeout(400)
        shot(page, "home_mobile.png")
        report["checks"]["home_mobile_overflow"] = page.evaluate(
            "document.documentElement.scrollWidth > document.documentElement.clientWidth"
        )
        report["checks"]["home_mobile_h1_size"] = page.evaluate(
            "getComputedStyle(document.querySelector('h1')).fontSize"
        )
        ctx.close()

        # ---------- Mobile category ----------
        ctx, page = new_page(browser, MOBILE, scale=2)
        page.goto(f"{BASE}/c/places-dining", wait_until="networkidle")
        page.wait_for_timeout(300)
        shot(page, "category_mobile.png")
        report["checks"]["category_mobile_overflow"] = page.evaluate(
            "document.documentElement.scrollWidth > document.documentElement.clientWidth"
        )
        ctx.close()

        browser.close()

    (OUT / "check-report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(report["checks"], ensure_ascii=False, indent=2))
    if report["console_errors"]:
        print("CONSOLE ERRORS:", report["console_errors"][:10])
        sys.exit(2)


if __name__ == "__main__":
    main()
