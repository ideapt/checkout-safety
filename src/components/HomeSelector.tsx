'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Icon, PlaceTypeIcon } from './Icons'
import type { HomePlaceTypeView, HomeRegionView } from '@/lib/views'

export function HomeSelector({ placeTypes, regions }: { placeTypes: HomePlaceTypeView[]; regions: HomeRegionView[] }) {
  const router = useRouter()
  const first = placeTypes[0]
  const [selected, setSelected] = useState<string>(first ? first.id : 'stay')
  const [region, setRegion] = useState<string>('')
  const [pending, setPending] = useState(false)

  const chosen = placeTypes.find((p) => p.id === selected) ?? first
  // 실측 /regions leaves 기준: 이 장소 유형에 지역 질문이 실제로 있는 지역만 보여 준다.
  // (예: 숙소·병원은 지역 질문이 0개라 지역 선택지가 없다)
  const regionOptions = chosen ? regions.filter((r) => r.placeTypes.includes(chosen.id)) : []
  const sido = regionOptions.filter((r) => r.level === 'sido')
  const sigungu = regionOptions.filter((r) => r.level !== 'sido')
  const selectedRegion = regionOptions.some((r) => r.slug === region) ? region : ''

  function pickType(id: string) {
    setSelected(id)
    const next = placeTypes.find((p) => p.id === id)
    // 고른 유형에 이 지역의 지역 질문이 없으면 지역 선택을 비운다
    if (region && !(next && regions.some((r) => r.slug === region && r.placeTypes.includes(next.id)))) setRegion('')
  }

  function go() {
    if (!chosen) return
    setPending(true)
    const base = chosen.categoryKey ? `/c/${chosen.categoryKey}` : '/search'
    const href = selectedRegion && chosen.categoryKey ? `${base}/r/${selectedRegion}` : base
    router.push(href)
  }

  return (
    <form
      className="selector"
      id="make"
      onSubmit={(e) => {
        e.preventDefault()
        go()
      }}
    >
      <fieldset className="selector-field">
        <legend className="selector-legend">
          <span className="selector-step">1</span> 어디에 머물거나 갈 곳인가요
        </legend>
        <div className="type-grid" role="radiogroup" aria-label="장소 유형">
          {placeTypes.map((p) => {
            const active = p.id === selected
            return (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={active}
                className={`type-card${active ? ' is-active' : ''}`}
                onClick={() => pickType(p.id)}
              >
                <span className="type-icon">
                  <PlaceTypeIcon id={p.id} size={24} />
                </span>
                <span className="type-body">
                  <span className="type-label">{p.label}</span>
                  <span className="type-blurb">{p.blurb}</span>
                  <span className="type-meta">
                    {p.questionCount !== null ? `질문 ${p.questionCount}개` : '질문 수 확인 중'}
                    {p.brandCount !== null ? ` · 장소 ${p.brandCount.toLocaleString('ko-KR')}곳` : ''}
                    {' · '}안전 항목 {p.topicsCount}
                  </span>
                </span>
              </button>
            )
          })}
        </div>
      </fieldset>

      <div className="selector-row">
        <label className="selector-field selector-region">
          <span className="selector-legend">
            <span className="selector-step">2</span> 지역 (선택)
          </span>
          <select value={selectedRegion} onChange={(e) => setRegion(e.target.value)} aria-label="지역 선택" disabled={regionOptions.length === 0}>
            <option value="">{regionOptions.length === 0 ? '이 유형은 전국 질문만 측정됩니다' : '전국 기준으로 보기'}</option>
            {sido.length > 0 ? (
              <optgroup label="시·도">
                {sido.map((r) => (
                  <option key={r.slug} value={r.slug}>
                    {r.name}
                  </option>
                ))}
              </optgroup>
            ) : null}
            {sigungu.length > 0 ? (
              <optgroup label="시·군·구 (지역 질문이 있는 곳)">
                {sigungu.map((r) => (
                  <option key={r.slug} value={r.slug}>
                    {r.name}
                  </option>
                ))}
              </optgroup>
            ) : null}
          </select>
        </label>
        <div className="selector-action">
          <span className="selector-legend">
            <span className="selector-step">3</span> 점검표 만들기
          </span>
          <button type="submit" className="btn btn-primary" disabled={pending || !chosen}>
            {chosen ? `${chosen.label} 안전 빈칸 보기` : '점검표 보기'}
            <Icon name="arrow-right" size={18} />
          </button>
        </div>
      </div>
      <p className="selector-foot">
        {chosen && regionOptions.length === 0
          ? `${chosen.label}은(는) GenRank.com에서 전국 단위 질문만 측정합니다. 지역 질문이 있는 유형(식당·카페·캠핑·헬스·스파·병원·반려동물)을 고르면 시·군·구 단위 결과도 볼 수 있습니다. `
          : '지역 목록은 고른 장소 유형에 지역 질문이 측정된 곳만 보여 줍니다. '}
        계정도, 결제도, 설치도 필요 없습니다.
      </p>
    </form>
  )
}
