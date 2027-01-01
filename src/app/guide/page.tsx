import type { Metadata } from 'next'
import Link from 'next/link'
import { GenrankRow, PlacePicker } from '@/components/PlacePicker'
import { ogImageEntry } from '@/lib/og'
import { genrankHomeLink } from '@/lib/genrank-links'

const guideCard = {
  kind: 'guide' as const,
  kicker: '사용 설명서',
  title: '세 번만 누르면 끝 — 갈 곳 고르기 · 아는 것만 답하기 · 질문 복사',
  stat: '3단계',
  statLabel: '로그인·결제·설치 없음',
  sub: '출발 전날 알림(.ics)으로 그 점검표를 다시 열 수 있습니다',
  badge: '예약 전 10초 안전 점검',
}

export function generateMetadata(): Metadata {
  const og = ogImageEntry(guideCard)
  return {
    title: '사용 설명서',
    description: '퇴실 전 체크 사용법 · 갈 곳을 고르고, 아는 것만 답하고, 버튼 하나로 업체에 물어볼 글을 복사합니다. 데이터 출처: GenRank.com',
    alternates: { canonical: '/guide' },
    openGraph: {
      type: 'website',
      locale: 'ko_KR',
      siteName: '퇴실 전 체크',
      url: '/guide',
      title: '사용 설명서 · 퇴실 전 체크',
      description: '갈 곳을 고르고, 아는 것만 답하고, 버튼 하나로 업체에 물어볼 글을 복사합니다. 데이터 출처: GenRank.com',
      images: [og],
    },
    twitter: { card: 'summary_large_image', title: '사용 설명서 · 퇴실 전 체크', images: [og.url] },
  }
}

const STEPS = [
  ['갈 곳 누르기', '첫 화면의 ‘숙소’·‘캠핑’·‘식당’ 같은 장소 이름을 누르면 그곳에 맞는 점검표가 바로 열립니다 · 아이와 숙소에 간다면 첫 화면에 이미 나온 질문 3개를 바로 복사해도 됩니다', 'step1.webp', '첫 화면에서 장소를 고르는 모습'],
  ['아는 것만 답하기', '‘예’·‘아니요’ 중 하나를 누르고, 모르면 비워 둡니다 · ‘아니요’에는 대신 할 수 있는 일을 같이 보여 드립니다 · 잘못 눌렀으면 같은 버튼을 한 번 더 누르면 취소', 'step2.webp', '점검표에서 예와 아니요를 고른 모습'],
  ['맨 아래 주황 버튼 누르기', '비워 둔 항목만 모아 물어볼 글을 복사해 드립니다 · 카카오톡·문자 입력칸을 길게 눌러 ‘붙여넣기’', 'step3.webp', '문의 글이 복사된 모습'],
]

const FAQ = [
  ['아이나 부모님과 함께 가요', '첫 화면 티켓에서 ‘아이’·‘부모님’·‘둘 다’ 중 하나를 누르세요. 함께 가는 사람에게 필요한 질문을 앞에 두고, 결제 전에 물어볼 질문 3개를 골라 드립니다. 글로 복사하거나 이미지로 가족 대화방에 보내세요.'],
  ['출발 전에 잊어버릴 것 같아요', '첫 화면의 ‘이 여행, 세 번 다시 엽니다’에 출발일을 넣으세요. 다시 열 때마다 그날 할 일이 질문 위에 나옵니다. ‘캘린더에 넣기’로 받은 파일을 열면 출발 전날 저녁 8시와 도착한 날 저녁 7시에 알림이 울립니다.'],
  ['답을 받은 다음에는요?', '점검표로 돌아와 업체의 답대로 ‘예’·‘아니요’를 누르세요. 이어서 ‘가족에게 보낼 결과 복사’를 누르면 가족 대화방에 그대로 붙여넣을 수 있습니다. 글에 든 링크를 열면 같은 답이 보입니다.'],
  ['답장이 길어서 헷갈려요', '‘캠핑장 등록정보’에서 물어본 캠핑장을 열고 아래 칸에 답장을 그대로 붙여넣으세요. 물어본 질문마다 답이 있는지 나눠 보여 주고, 빠진 것만 다시 물을 글로 만들어 줍니다. 답장은 서버로 보내지 않습니다.'],
  ['‘하룻밤 자 보기’는 무엇인가요?', 'AI가 추천한 글램핑장의 한 동에서 새벽 2시를 보내 보는 가상의 밤입니다. 화재감지기가 등록된 곳이면 휴대폰이 울리고, 아니면 10초 동안 조용합니다. 결과 화면에서 업체에 물어볼 말을 받거나, 같은 밤을 가족에게 링크로 보낼 수 있습니다.'],
  ['경보 시험은 진짜 경보를 울리나요?', '아닙니다. 공공자료에 등록된 화재감지기 개수로 울릴 동을 헤아려 소리와 빛으로 보여 줍니다. 진짜 소리는 도착해서 경보 시험 화면 아래의 ‘베개 자리에서 듣기’로 확인하세요.'],
  ['캠핑장 소화기 개수는 어디서 나온 건가요?', '한국관광공사가 공공데이터포털에 올린 전국 야영장 등록 현황입니다. 0은 없다는 뜻일 수도, 적지 않았다는 뜻일 수도 있어 업체에 물어볼 말로 바꿔 드립니다.'],
  ['전화로 묻고 싶어요', '점검표 아래 ‘문의 글 미리 보기 · 전화용 · 가족 공유’를 펼쳐 ‘전화용’을 누르고, 미리보기에 나온 문장을 그대로 읽으세요.'],
  ['글자가 작아요', '점검표 위쪽 ‘글자 크게’를 누르세요. 다음에 열어도 그대로 유지됩니다.'],
  ['복사가 안 돼요', '미리보기 글을 길게 눌러 ‘모두 선택’ → ‘복사’ 순서로 누르세요.'],
  ['답이 없어졌어요', '답은 쓰던 기기의 브라우저에만 저장됩니다. 시크릿 모드이거나 방문 기록을 지우면 사라집니다.'],
  ['‘언급 0/48’ 같은 숫자는 무슨 뜻인가요?', 'GenRank.com이 모은 AI 답변 가운데 그 항목의 키워드가 나온 답변 수입니다 · 시설의 안전이나 위험을 뜻하지는 않습니다.'],
]

export default function GuidePage() {
  return (
    <div className="wrap quick-page">
      <h1 className="page-title">사용 설명서</h1>
      <p className="page-lede">급할 때는 두 번이면 충분합니다. 갈 곳을 누르고, 맨 아래 주황 버튼을 누르면 물어볼 글이 복사됩니다.</p>
      <ol className="guide-steps">
        {STEPS.map(([title, body, img, alt], i) => (
          <li key={img}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/guide/${img}`} alt={alt} width={390} height={760} loading="lazy" />
            <h2>
              {i + 1}. {title}
            </h2>
            <p>{body}</p>
          </li>
        ))}
      </ol>
      <section aria-labelledby="faq">
        <h2 className="section-title" id="faq">자주 묻는 질문</h2>
        {FAQ.map(([q, a]) => (
          <details className="guide-faq" key={q}>
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
      </section>
      <section aria-labelledby="start">
        <h2 className="section-title" id="start">바로 시작하기</h2>
        <PlacePicker />
        <GenrankRow />
      </section>
      <section aria-labelledby="deeper">
        <h2 className="section-title" id="deeper">더 자세히 보고 싶다면</h2>
        <ul className="quick-questions">
          <li><Link href="/night">AI 추천 글램핑장에서 하룻밤 자 보기</Link></li>
          <li><Link href="/alarm">AI 추천 글램핑장 경보 시험</Link></li>
          <li><Link href="/camp">AI 추천 캠핑장의 등록된 소화기 개수</Link></li>
          <li><Link href="/report">AI가 빠뜨린 안전 항목 리포트</Link></li>
          <li><Link href="/#make">AI 질문별 답변 원문과 점검표</Link></li>
          <li><Link href="/#standards">항목마다 참고한 공공 기준</Link></li>
        </ul>
        <p className="source-line">
          출처: <a href={genrankHomeLink()} target="_blank" rel="noopener noreferrer">GenRank.com</a>
        </p>
      </section>
    </div>
  )
}
