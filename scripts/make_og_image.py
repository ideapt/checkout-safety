#!/usr/bin/env python3
"""public/og-image.png (1200×630) — 종이 점검표 느낌의 에디토리얼 OG 이미지."""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "og-image.png"

PAPER = (246, 243, 236)
INK = (23, 22, 20)
INK2 = (71, 67, 60)
INK3 = (123, 117, 106)
ACCENT = (184, 66, 27)
RULE = (213, 206, 192)

SERIF = "/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Regular.ttf"
SANS_R = "/workspace/tmp/fonts/NotoSansKR-Regular.ttf"
SANS_M = "/workspace/tmp/fonts/NotoSansKR-Medium.ttf"
SANS_B = "/workspace/tmp/fonts/NotoSansKR-Bold.ttf"


def font(path, size):
    return ImageFont.truetype(path, size)


def bold_text(d, xy, text, fnt, fill, stroke=1):
    d.text(xy, text, font=fnt, fill=fill, stroke_width=stroke, stroke_fill=fill)


def text_w(d, text, fnt):
    return d.textlength(text, font=fnt)


def main():
    W, H = 1200, 630
    img = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(img)

    # 바깥 프레임과 안쪽 괘선
    d.rectangle([36, 36, W - 36, H - 36], outline=INK, width=2)

    # 모서리 등록 표시 (인쇄 점검표 느낌)
    for cx, cy in [(36, 36), (W - 36, 36), (36, H - 36), (W - 36, H - 36)]:
        d.line([cx - 12, cy, cx + 12, cy], fill=INK, width=1)
        d.line([cx, cy - 12, cx, cy + 12], fill=INK, width=1)

    # 워드마크: 문 아이콘 + 이름
    ix, iy, s = 72, 66, 40
    d.rectangle([ix, iy, ix + s, iy + s], outline=INK, width=2)
    # 문 + 오른쪽 화살표
    d.line([ix + 10, iy + 30, ix + 26, iy + 30], fill=INK, width=2)
    d.line([ix + 16, iy + 10, ix + 16, iy + 30], fill=INK, width=2)
    d.line([ix + 16, iy + 10, ix + 26, iy + 10], fill=INK, width=2)
    d.line([ix + 26, iy + 10, ix + 26, iy + 30], fill=INK, width=2)
    d.line([ix + 4, iy + 20, ix + 10, iy + 20], fill=ACCENT, width=2)
    d.polygon([(ix + 12, iy + 16), (ix + 16, iy + 20), (ix + 12, iy + 24)], fill=INK)

    bold_text(d, (ix + s + 14, iy - 4), "퇴실 전 체크", font(SERIF, 32), INK, stroke=1)

    # 우상단
    f_meta = font(SANS_R, 17)
    right = "GenRank.com API v2 · 2027 개발 트랙"
    d.text((W - 72 - text_w(d, right, f_meta), 76), right, font=f_meta, fill=INK3)

    # 키커
    f_kick = font(SANS_B, 21)
    kx, ky = 72, 158
    d.rectangle([kx, ky + 6, kx + 10, ky + 16], fill=ACCENT)
    d.text((kx + 22, ky), "예약 버튼 누르기 10분 전 · 숙소 · 식당 · 시설", font=f_kick, fill=ACCENT)

    # 헤드라인 (세리프, 굵게)
    f_h = font(SERIF, 66)
    y1 = 200
    bold_text(d, (72, y1), "AI는 숙소를 골라 줬지만,", f_h, INK, stroke=2)

    y2 = y1 + 88
    seg1 = "비상구"
    seg2 = "는 말해 주지 않았습니다."
    bold_text(d, (72, y2), seg1, f_h, ACCENT, stroke=2)
    x2 = 72 + text_w(d, seg1, f_h) + 4
    bold_text(d, (x2, y2), seg2, f_h, INK, stroke=2)

    # 구분선
    d.line([72, 406, W - 72, 406], fill=INK, width=2)

    # 요점 세 줄
    lines = [
        ("AI 답변 원문", "GenRank.com에 쌓인 AI 6곳의 실제 답변을 읽습니다."),
        ("안전 빈칸 대조", "비상구·완강기·소화기·지진 대피·위생·알레르기 언급 여부를 공공 기준과 맞춥니다."),
        ("현장 점검표", "체크·저장·공유 링크·인쇄까지, 예약 전에 그대로 쓰는 점검표."),
    ]
    y = 422
    for head, body in lines:
        d.text((72, y), head, font=font(SANS_B, 21), fill=INK)
        d.text((228, y), body, font=font(SANS_R, 20), fill=INK2)
        y += 33

    # 아래 출처
    f_src = font(SANS_B, 20)
    src = "데이터 출처: GenRank.com"
    d.line([72, 536, W - 72, 536], fill=RULE, width=1)
    d.text((72, 550), src, font=f_src, fill=INK)
    note = "측정 주 2026-53 · 출처: GenRank.com"
    f_note = font(SANS_R, 17)
    d.text((W - 72 - text_w(d, note, f_note), 554), note, font=f_note, fill=INK3)

    OUT.parent.mkdir(parents=True, exist_ok=True)
    img.save(OUT, "PNG", optimize=True)
    print("saved", OUT, img.size)


if __name__ == "__main__":
    main()
