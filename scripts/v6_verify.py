#!/usr/bin/env python3
"""
v6 검증 — 로컬 서버(http://127.0.0.1:3100)를 띄운 상태에서 실행한다.

  python3 scripts/v6_verify.py

- 360 / 390 / 768 / 1440 px 에서 가로 넘침 0 확인
- 필수 캡처: checks/v6_home_mobile_fold.png, v6_home_desktop.png, v6_quick_mobile_fold.png, v6_og_sample.png
- 라우트별 <title>·description·canonical·og:image 차이 수집
- /api/og 응답 200 + 1200×630 PNG 확인
- 최근 점검 이어 보기(localStorage) · 출발 전날 알림(.ics) 다운로드 · GenRank 원문 링크 수 확인
"""
import io
import json
import os
import sys
import urllib.request
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

BASE = os.environ.get("BASE_URL", "http://127.0.0.1:3100")
ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "checks"
OUT.mkdir(exist_ok=True)

CHROME = os.environ.get(
    "CHROME_BIN", "/workspace/.local/chrome/chrome-headless-shell-linux64/chrome-headless-shell"
)
SYSROOT = os.environ.get("CHROME_SYSROOT", "/workspace/.local/chrome-sysroot/usr/lib/x86_64-linux-gnu")

META_JS = """() => {
  const m = (sel) => { const e = document.querySelector(sel); return e ? e.getAttribute('content') : null; };
  return {
    title: document.title,
    description: m('meta[name="description"]'),
    canonical: (document.querySelector('link[rel="canonical"]') || {}).href || null,
    ogTitle: m('meta[property="og:title"]'),
    ogUrl: m('meta[property="og:url"]'),
    ogImage: m('meta[property="og:image"]'),
    twitterImage: m('meta[name="twitter:image"]'),
    genrankLinks: Array.from(new Set(Array.from(document.querySelectorAll('a[href*="genrank.com"]')).map(a => a.getAttribute('href')))).length,
  };
}"""

OVERFLOW_JS = """() => {
  const de = document.documentElement;
  return { scrollWidth: de.scrollWidth, clientWidth: de.clientWidth, innerWidth: window.innerWidth, overflow: de.scrollWidth - de.clientWidth };
}"""


def fetch(url):
    with urllib.request.urlopen(url, timeout=30) as r:
        return r.status, r.headers.get("content-type"), r.read()


def main():
    report = {"base": BASE, "checks": {}, "routes": {}, "errors": []}
    routes = [
        "/",
        "/quick/stay",
        "/quick/dining",
        "/guide",
        "/report",
        "/search?q=호텔",
        "/c/places-accommodations",
        "/check/dining-best-buffet",
        "/p/la-seine-lotte-hotel-seoul",
        "/r/seoul",
    ]

    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path=CHROME,
            headless=True,
            args=["--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--font-render-hinting=none"],
            env={**os.environ, "LD_LIBRARY_PATH": SYSROOT},
        )

        # 1) 라우트별 메타데이터 + GenRank 원문 링크 수
        ctx = browser.new_context(viewport={"width": 1440, "height": 900}, locale="ko-KR", timezone_id="Asia/Seoul")
        page = ctx.new_page()
        for path in routes:
            resp = page.goto(BASE + path, wait_until="load")
            meta = page.evaluate(META_JS)
            meta["status"] = resp.status if resp else None
            report["routes"][path] = meta
        ctx.close()

        # 2) 반응형: 360 / 390 / 768 / 1440 에서 가로 넘침 0
        overflow = {}
        for w, h in [(360, 800), (390, 844), (768, 1024), (1440, 900)]:
            c = browser.new_context(viewport={"width": w, "height": h}, locale="ko-KR", timezone_id="Asia/Seoul")
            pg = c.new_page()
            for path in ["/", "/quick/stay", "/check/dining-best-buffet"]:
                pg.goto(BASE + path, wait_until="load")
                overflow[f"{path}@{w}"] = pg.evaluate(OVERFLOW_JS)
            if w == 360:
                pg.goto(BASE + "/", wait_until="load")
                pg.screenshot(path=str(OUT / "v6_home_360_fold.png"))
                pg.goto(BASE + "/quick/stay", wait_until="load")
                pg.screenshot(path=str(OUT / "v6_quick_360_fold.png"))
            if w == 768:
                pg.goto(BASE + "/", wait_until="load")
                pg.screenshot(path=str(OUT / "v6_home_768.png"), full_page=True)
            c.close()
        report["checks"]["overflow"] = overflow

        # 3) 필수 캡처
        c = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, locale="ko-KR", timezone_id="Asia/Seoul")
        pg = c.new_page()
        pg.goto(BASE + "/", wait_until="load")
        pg.screenshot(path=str(OUT / "v6_home_mobile_fold.png"))
        pg.screenshot(path=str(OUT / "v6_home_mobile_full.png"), full_page=True)
        pg.goto(BASE + "/quick/stay", wait_until="load")
        pg.screenshot(path=str(OUT / "v6_quick_mobile_fold.png"))
        pg.screenshot(path=str(OUT / "v6_quick_mobile_full.png"), full_page=True)
        pg.goto(BASE + "/check/dining-best-buffet", wait_until="load")
        pg.screenshot(path=str(OUT / "v6_check_mobile_fold.png"))
        c.close()

        c = browser.new_context(viewport={"width": 1440, "height": 900}, locale="ko-KR", timezone_id="Asia/Seoul")
        pg = c.new_page()
        pg.goto(BASE + "/", wait_until="load")
        pg.screenshot(path=str(OUT / "v6_home_desktop.png"), full_page=True)
        pg.goto(BASE + "/quick/stay", wait_until="load")
        pg.screenshot(path=str(OUT / "v6_quick_desktop.png"), full_page=True)
        pg.goto(BASE + "/check/dining-best-buffet", wait_until="load")
        pg.screenshot(path=str(OUT / "v6_check_desktop.png"), full_page=True)
        pg.goto(BASE + "/report", wait_until="load")
        pg.screenshot(path=str(OUT / "v6_report_desktop.png"), full_page=True)
        c.close()

        # 4) 최근 점검 이어 보기 + .ics 다운로드 + 원문 링크 팝오버
        c = browser.new_context(viewport={"width": 390, "height": 844}, locale="ko-KR", timezone_id="Asia/Seoul", accept_downloads=True)
        pg = c.new_page()
        pg.goto(BASE + "/", wait_until="load")
        report["checks"]["recent_empty_text"] = pg.inner_text(".recent-bar")
        pg.goto(BASE + "/quick/stay", wait_until="load")
        pg.locator(".quick-btn.is-yes").first.click()
        pg.locator(".quick-btn.is-no").nth(1).click()
        stored = pg.evaluate("() => window.localStorage.getItem('precheck:recent:v1')")
        report["checks"]["recent_stored"] = stored
        # 기준 팝오버(GenRank 원문 링크 포함) 열기
        pg.locator(".quick-basis-trigger").first.click()
        pop_text = pg.locator(".quick-basis-pop").first.inner_text()
        report["checks"]["basis_pop_has_genrank"] = ("GenRank.com" in pop_text)
        pg.screenshot(path=str(OUT / "v6_quick_mobile_basis.png"))
        # .ics 내려받기
        pg.fill('input[name="departure-date"]', "2027-01-20")
        with pg.expect_download() as dl:
            pg.click(".alarm-btn")
        download = dl.value
        ics_path = download.path()
        ics_text = Path(ics_path).read_bytes().decode("utf-8")
        report["checks"]["ics"] = {
            "filename": download.suggested_filename,
            "has_vcalendar": "BEGIN:VCALENDAR" in ics_text,
            "has_dtstart": "DTSTART:20270119T110000Z" in ics_text,
            "has_valarm": "BEGIN:VALARM" in ics_text,
            "crlf_only": ics_text.replace("\r\n", "").count("\n") == 0,
            "note": pg.inner_text(".alarm-note"),
        }
        (OUT / "v6_sample.ics").write_text(ics_text, encoding="utf-8")
        # 홈으로 돌아가 이어 보기 바 확인
        pg.goto(BASE + "/", wait_until="load")
        report["checks"]["recent_bar_text"] = pg.inner_text(".recent-bar")
        report["checks"]["recent_bar_href"] = pg.get_attribute(".recent-bar", "href")
        pg.screenshot(path=str(OUT / "v6_home_mobile_with_recent.png"))
        c.close()
        browser.close()

    # 5) OG 이미지: 라우트별 og:image 가 서로 다른지 + 200/1200x630 PNG
    og_urls = {path: meta.get("ogImage") for path, meta in report["routes"].items()}
    report["checks"]["og_urls"] = og_urls
    report["checks"]["og_unique_count"] = len(set(og_urls.values()))
    og_checks = {}
    for path, url in og_urls.items():
        if not url:
            og_checks[path] = {"ok": False, "reason": "no og:image"}
            continue
        status, ctype, body = fetch(BASE + url[url.index("/api/og"):])
        im = Image.open(io.BytesIO(body))
        og_checks[path] = {"status": status, "content_type": ctype, "size": list(im.size), "format": im.format, "bytes": len(body)}
        if path == "/":
            (OUT / "v6_og_sample.png").write_bytes(body)
        if path == "/quick/stay":
            (OUT / "v6_og_quick_sample.png").write_bytes(body)
        if path == "/report":
            (OUT / "v6_og_report_sample.png").write_bytes(body)
    report["checks"]["og"] = og_checks

    # 실패 판정
    fails = []
    for k, v in report["checks"]["overflow"].items():
        if v["overflow"] > 0:
            fails.append(f"overflow {k}: {v}")
    if report["checks"]["og_unique_count"] < len(set(routes)):
        fails.append(f"og:image unique {report['checks']['og_unique_count']} / {len(routes)}")
    for path, meta in report["routes"].items():
        if meta["status"] != 200:
            fails.append(f"route status {path}: {meta['status']}")
        if not meta["ogImage"] or "/api/og?" not in meta["ogImage"]:
            fails.append(f"route og:image missing {path}")
    for path, v in report["checks"]["og"].items():
        if not (v.get("status") == 200 and v.get("size") == [1200, 630] and v.get("format") == "PNG"):
            fails.append(f"og image bad {path}: {v}")
    if not report["checks"]["ics"]["has_vcalendar"] or not report["checks"]["ics"]["has_dtstart"] or not report["checks"]["ics"]["crlf_only"]:
        fails.append(f"ics bad: {report['checks']['ics']}")
    if "숙소 안전 점검" not in report["checks"].get("recent_bar_text", ""):
        fails.append(f"recent bar: {report['checks'].get('recent_bar_text')}")
    if not report["checks"].get("basis_pop_has_genrank"):
        fails.append("basis popover missing GenRank link")

    report["fails"] = fails
    (OUT / "v6-verify.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps({"fails": fails, "overflow": report["checks"]["overflow"], "og_unique": report["checks"]["og_unique_count"], "recent": report["checks"].get("recent_bar_text"), "ics": report["checks"]["ics"]}, ensure_ascii=False, indent=2))
    sys.exit(1 if fails else 0)


if __name__ == "__main__":
    main()
