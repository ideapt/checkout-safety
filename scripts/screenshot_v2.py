#!/usr/bin/env python3
"""
우승 수준 고도화(v2) 검증·스크린샷 스크립트.

  GENRANK_API_KEY=grk_… npm run build
  GENRANK_API_KEY=grk_… python3 scripts/screenshot_v2.py

- 빌드된 서버(npm run start, 포트 3100)를 띄워 새 화면(/report·홈 히어로 실측 수치·
  점검표의 AI 서비스 언급 비교·전화 문의 스크립트·공개 확인 링크)이 HTTP 200 과
  실측 숫자로 렌더링되는지 확인하고,
- checks/v2_home_desktop.png · checks/v2_report_desktop.png · checks/v2_check_desktop.png
  (1440px) 와 checks/v2_home_mobile.png · checks/v2_report_mobile.png (390px, 가로 넘침 0) 를
  저장한 뒤 서버를 종료한다. 결과는 checks/v2-check-report.json 에 남긴다.
"""
import json
import os
import signal
import subprocess
import sys
import time
import urllib.error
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
    req = urllib.request.Request(url, headers={"User-Agent": "checkout-safety-v2-verify/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=90) as r:
            return r.status, r.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode("utf-8", "replace")


SNAP = json.loads((ROOT / "src" / "data" / "safety-report.json").read_text(encoding="utf-8"))
HERO = SNAP["hero"]
SAMPLE = SNAP["sample"]

# (name, path, expect_status, must_contain[])
ROUTES = [
    ("home", "/", 200, ["hero-stat", f"{HERO['answersTotal']}", "AI 안전 사각지대 리포트", "출처", "GenRank.com"]),
    ("report", "/report", 200, ["AI 안전 사각지대 리포트", "비상구·피난로", "리포트 요약 복사", "Dataset", "BreadcrumbList", "출처", "GenRank.com", "장소 유형 × 안전 항목", "AI 서비스 × 안전 항목", "방법과 한계"]),
    ("check", "/check/accommodations-best-family-resort-2", 200, ["AI 서비스별 언급 비교", "전화·문자 질문 스크립트", "공개 정보로 직접 확인하기", "BreadcrumbList", "국민재난안전포털", "출처:", "GenRank.com", "이 질문에서 서비스마다 몇 개를 말했나"]),
    ("check_dining", "/check/korean-dining-gukbap", 200, ["AI 서비스별 언급 비교", "식품안전나라", "전화·문자 질문 스크립트", "출처:"]),
    ("check_clinic", "/check/healthcare-best-university-hospital", 200, ["건강보험심사평가원", "응급의료포털 E-Gen", "AI 서비스별 언급 비교"]),
    ("check_pet", "/check/pets-boarding-best-cctv-monitoring", 200, ["동물보호관리시스템", "AI 서비스별 언급 비교"]),
    ("check_camping", "/check/campsites-best-general", 200, ["고캠핑", "AI 서비스별 언급 비교"]),
    ("category", "/c/places-accommodations", 200, ["BreadcrumbList", "호텔 및 숙박", "출처:", "GenRank.com"]),
    ("sitemap", "/sitemap.xml", 200, ["/report", "/c/places-accommodations"]),
    ("llms", "/llms.txt", 200, ["GenRank.com", "퇴실 전 체크", "/report", "비상구", "sitemap.xml"]),
    ("robots", "/robots.txt", 200, ["sitemap"]),
]


def main() -> None:
    proc = None
    log_file = None
    log_path = CACHE / "v2-server.log"
    spawned = "BASE_URL" not in os.environ

    report: dict = {"base": BASE, "routes": {}, "checks": {}, "console_errors": [], "spawned_server": spawned}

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
        for name, path, expect_status, must in ROUTES:
            status, html = http_get(BASE + path)
            entry = {"path": path, "status": status, "expected": expect_status, "bytes": len(html.encode("utf-8")), "ok": status == expect_status}
            for needle in must:
                hit = needle in html
                entry[f"has:{needle}"] = hit
                if not hit:
                    entry["ok"] = False
            # 키 유출 방지: 어떤 HTML 에도 grk_ 키 조각이 없어야 한다
            entry["no_key_leak"] = "grk_" not in html
            if not entry["no_key_leak"]:
                entry["ok"] = False
            report["routes"][name] = entry
            print(f"[route] {status} {path} ok={entry['ok']}")
            time.sleep(0.8)

        with sync_playwright() as p:
            browser = p.chromium.launch(
                executable_path=CHROME,
                headless=True,
                args=["--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--font-render-hinting=none"],
                env={**os.environ, "LD_LIBRARY_PATH": SYSROOT},
            )

            # ---------- Desktop 1440 ----------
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

            # 홈
            page.goto(BASE + "/", wait_until="networkidle")
            page.wait_for_timeout(400)
            page.screenshot(path=str(OUT / "v2_home_desktop.png"), full_page=True)
            report["checks"]["home_hero_stat_figure"] = page.locator(".hero-stat-figure").inner_text().replace("\n", " ")
            report["checks"]["home_hero_stat_caption"] = page.locator(".hero-stat-caption").inner_text().replace("\n", " ")
            report["checks"]["home_hero_stat_side"] = page.locator(".hero-stat-side").inner_text().replace("\n", " | ")
            report["checks"]["home_hero_stat_link_href"] = page.locator(".hero-stat-link").get_attribute("href")
            report["checks"]["home_nav_links"] = page.locator(".main-nav a").all_inner_texts()
            report["checks"]["home_footer_links"] = page.locator(".footer-links a").all_inner_texts()
            report["checks"]["home_preview_banner_count"] = page.locator(".preview-banner").count()

            # 리포트
            page.goto(BASE + "/report", wait_until="networkidle")
            page.wait_for_timeout(400)
            page.screenshot(path=str(OUT / "v2_report_desktop.png"), full_page=True)
            report["checks"]["report_title"] = page.title()
            report["checks"]["report_h1"] = page.locator("h1").inner_text().replace("\n", " ")
            report["checks"]["report_stat_band"] = page.locator(".stat-band").inner_text().replace("\n", " ")
            report["checks"]["report_topic_rank_rows"] = page.locator(".topic-rank-row").count()
            report["checks"]["report_place_heat_rows"] = page.locator(".heat-place tbody tr").count()
            report["checks"]["report_place_heat_cells"] = page.locator(".heat-place .heat-cell").count()
            report["checks"]["report_model_heat_rows"] = page.locator(".heat-model tbody tr").count()
            report["checks"]["report_blind_cards"] = page.locator(".blind-card").count()
            report["checks"]["report_zero_cells_place"] = page.locator(".heat-place .heat-cell.heat-0").count()
            report["checks"]["report_zero_cells_model"] = page.locator(".heat-model .heat-cell.heat-0").count()
            report["checks"]["report_q_index_groups"] = page.locator(".q-index-group").count()
            report["checks"]["report_source_line"] = page.locator(".source-line").first.inner_text().replace("\n", " ")
            report["checks"]["report_jsonld_types"] = page.evaluate(
                "Array.from(document.querySelectorAll('script[type=\"application/ld+json\"]')).map(s => JSON.parse(s.textContent)['@type'])"
            )
            report["checks"]["report_dataset_isBasedOn"] = page.evaluate(
                "JSON.parse(Array.from(document.querySelectorAll('script[type=\"application/ld+json\"]')).map(s=>s.textContent).find(t=>t.includes('\"Dataset\"')))['isBasedOn']"
            )
            # 리포트 요약 복사 버튼
            page.click(".report-copy .btn-primary")
            page.wait_for_timeout(300)
            clip = page.evaluate("navigator.clipboard.readText()")
            report["checks"]["report_copy_first_lines"] = clip.splitlines()[:6]
            report["checks"]["report_copy_has_source"] = "출처: GenRank.com" in clip
            report["checks"]["report_copy_has_url"] = "/report" in clip
            report["checks"]["report_copy_has_hero"] = f"AI 답변 {HERO['answersTotal']}건" in clip
            report["checks"]["report_copy_feedback"] = page.locator(".report-copy-feedback").inner_text()

            # 점검표 (숙소 — 키즈 리조트)
            page.goto(BASE + "/check/accommodations-best-family-resort-2", wait_until="networkidle")
            page.wait_for_timeout(400)
            page.screenshot(path=str(OUT / "v2_check_desktop.png"), full_page=True)
            report["checks"]["check_coverage_rows"] = page.locator(".coverage-row").count()
            report["checks"]["check_coverage_names"] = page.locator(".coverage-name").all_inner_texts()
            report["checks"]["check_coverage_counts"] = page.locator(".coverage-count").all_inner_texts()
            report["checks"]["check_coverage_note"] = page.locator(".coverage-note").inner_text().replace("\n", " ")
            report["checks"]["check_inquiry_title"] = page.locator(".inquiry-title").inner_text()
            report["checks"]["check_inquiry_text"] = page.locator(".inquiry-text").inner_text()
            report["checks"]["check_inquiry_button"] = page.locator(".inquiry-card .btn").inner_text()
            report["checks"]["check_verify_links"] = page.locator(".verify-link").all_inner_texts()
            report["checks"]["check_jsonld_types"] = page.evaluate(
                "Array.from(document.querySelectorAll('script[type=\"application/ld+json\"]')).map(s => JSON.parse(s.textContent)['@type'])"
            )
            # 문의 스크립트 복사 + 체크 시 스크립트가 짧아지는지
            page.click(".inquiry-card .btn")
            page.wait_for_timeout(250)
            inquiry_clip = page.evaluate("navigator.clipboard.readText()")
            report["checks"]["check_inquiry_copy_matches"] = inquiry_clip == report["checks"]["check_inquiry_text"]
            before_len = len(report["checks"]["check_inquiry_text"])
            # 첫 번째 체크박스는 '비상구'(첫 항목) — 체크하면 스크립트에서 빠져야 한다
            page.locator(".check-box").first.click()
            page.wait_for_timeout(250)
            after_text = page.locator(".inquiry-text").inner_text()
            report["checks"]["check_inquiry_shrinks_after_check"] = len(after_text) < before_len and "비상구·피난로" not in after_text
            report["checks"]["check_inquiry_after_check_len"] = [before_len, len(after_text)]
            page.locator(".check-box").first.click()  # 되돌리기
            page.wait_for_timeout(150)
            # 요약 복사에 점검표 URL·출처가 들어가는지
            page.click("text=요약 복사")
            page.wait_for_timeout(250)
            summary = page.evaluate("navigator.clipboard.readText()")
            report["checks"]["check_summary_has_page_url"] = "/check/accommodations-best-family-resort-2" in summary
            report["checks"]["check_summary_has_source"] = "출처: GenRank.com" in summary
            report["checks"]["check_summary_head"] = summary.splitlines()[:4]
            page.emulate_media(media="print")
            page.screenshot(path=str(OUT / "v2_check_print.png"), full_page=True)
            page.emulate_media(media="screen")
            ctx.close()

            # ---------- Mobile 390 ----------
            for name, path, shot in [
                ("home", "/", "v2_home_mobile.png"),
                ("report", "/report", "v2_report_mobile.png"),
                ("check", "/check/accommodations-best-family-resort-2", "v2_check_mobile.png"),
            ]:
                ctx = browser.new_context(viewport=MOBILE, device_scale_factor=2, locale="ko-KR", timezone_id="Asia/Seoul")
                page = ctx.new_page()
                page.goto(BASE + path, wait_until="networkidle")
                page.wait_for_timeout(400)
                doc_h = page.evaluate("document.documentElement.scrollHeight")
                dpr = 2
                # Chrome 스크린샷 최대 변(16,384px)을 넘지 않도록 아주 긴 모바일 페이지는 1x 로 캡처한다
                if doc_h * dpr > 16000:
                    ctx.close()
                    dpr = 1
                    ctx = browser.new_context(viewport=MOBILE, device_scale_factor=dpr, locale="ko-KR", timezone_id="Asia/Seoul")
                    page = ctx.new_page()
                    page.goto(BASE + path, wait_until="networkidle")
                    page.wait_for_timeout(400)
                report["checks"][f"{name}_mobile_doc_height"] = [doc_h, dpr]
                page.screenshot(path=str(OUT / shot), full_page=True)
                sw = page.evaluate("document.documentElement.scrollWidth")
                cw = page.evaluate("document.documentElement.clientWidth")
                report["checks"][f"{name}_mobile_overflow"] = sw > cw
                report["checks"][f"{name}_mobile_scroll_client"] = [sw, cw]
                if name == "report":
                    report["checks"]["report_mobile_heat_scrollable"] = page.evaluate(
                        "(() => { const el = document.querySelector('.heat-scroll'); return el ? el.scrollWidth > el.clientWidth : null })()"
                    )
                    report["checks"]["report_mobile_h1_font"] = page.evaluate("getComputedStyle(document.querySelector('h1')).fontSize")
                ctx.close()

            browser.close()

        report["checks"]["console_errors_after_v2_pages"] = list(report["console_errors"])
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
                report["server_log_tail"] = text.splitlines()[-8:]
                report["api_key_in_server_log"] = bool(key) and key in text
            except FileNotFoundError:
                pass

    (OUT / "v2-check-report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(report["checks"], ensure_ascii=False, indent=2))
    all_routes_ok = all(v["ok"] for v in report["routes"].values())
    print("ALL ROUTES OK:", all_routes_ok, "| console errors:", len(report.get("console_errors", [])))
    if not all_routes_ok:
        sys.exit(2)


if __name__ == "__main__":
    main()
