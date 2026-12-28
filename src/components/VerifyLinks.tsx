import { Icon } from './Icons'
import { placeTypeById } from '@/lib/place-types'
import { VERIFY_LINKS_CHECKED_ON, verifyLinksForPlaceType } from '@/lib/verify-links'

/**
 * 「공개 정보로 직접 확인하기」 — 장소 유형에 맞는 공식 조회 사이트 링크.
 * AI 답변이 말하지 않은 항목을 전화하기 전에 공공 웹사이트에서 먼저 대조할 수 있게 한다.
 */
export function VerifyLinks({ placeTypeId }: { placeTypeId: string }) {
  const links = verifyLinksForPlaceType(placeTypeId)
  const pt = placeTypeById(placeTypeId)
  return (
    <div className="aside-block verify-links">
      <h2 className="aside-title">공개 정보로 직접 확인하기</h2>
      <p className="aside-note verify-intro">
        {pt?.label ?? '시설'}에 전화하기 전에, 공식 조회 화면에서 먼저 확인할 수 있는 것들입니다.
      </p>
      <ul className="verify-list">
        {links.map((l) => (
          <li key={l.id} className="verify-item">
            <a href={l.url} target="_blank" rel="noopener noreferrer" className="verify-link">
              {l.label} <Icon name="arrow-up-right" size={12} />
            </a>
            <span className="verify-authority">{l.authority}</span>
            <p className="verify-what">{l.what}</p>
          </li>
        ))}
      </ul>
      <p className="aside-note">
        외부 공식 사이트 링크 확인일 {VERIFY_LINKS_CHECKED_ON}. 사이트 구조가 바뀌면 기관명으로 검색해 주세요.
      </p>
    </div>
  )
}
