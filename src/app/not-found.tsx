import Link from 'next/link'
import { Icon } from '@/components/Icons'

export default function NotFound() {
  return (
    <div className="wrap">
      <header className="page-head">
        <p className="eyebrow eyebrow-accent">404</p>
        <h1 className="page-title" style={{ marginTop: 8 }}>
          이 주소의 질문·장소가 없습니다
        </h1>
        <p className="page-lede">
          슬러그가 바뀌었거나, 통합되었거나, 예시 구조 프리뷰에 없는 주소입니다. 홈에서 장소 유형을 고르거나 이름으로
          찾아보세요.
        </p>
        <p style={{ marginTop: 20, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Link href="/" className="btn btn-primary">
            홈으로 <Icon name="arrow-right" size={18} />
          </Link>
          <Link href="/search" className="btn btn-ghost">
            <Icon name="search" size={16} /> 이름으로 찾기
          </Link>
        </p>
      </header>
    </div>
  )
}
