import type { Metadata } from 'next'
import { CategoryPageView } from '@/components/CategoryView'
import { loadCategoryView } from '@/lib/views'
import { weekLabel } from '@/lib/format'
import { ogImageEntry } from '@/lib/og'

export const revalidate = 3600

type Props = { params: Promise<{ key: string; region: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { key, region } = await params
  const view = await loadCategoryView(key, region)
  const place = view.region?.name ?? view.requestedRegionName ?? region
  // 지역 질문이 0건이면 화면은 전국 질문으로 바뀐다. 설명과 대표 주소도 거기에 맞춘다
  const national = view.mode === 'live' && !view.error && !view.region
  const title = `${place} ${view.name} AI 추천에 빠진 안전 항목`
  const description =
    view.mode === 'preview'
      ? `${place}의 ${view.name}을 추천한 AI 답변에서 비상구·위생·대피 등 빠진 안전 항목을 공공 기준과 대조하는 지역 점검표(예시 구조 프리뷰). 데이터 출처: GenRank.com`
      : national
        ? `${place}에는 ${view.name} 지역 질문이 아직 없어, 전국 질문의 AI 답변에서 빠진 안전 항목을 공공 기준과 대조해 보여 줍니다. 측정 주 ${weekLabel(view.weekStart)}. 데이터 출처: GenRank.com`
        : `${place} 지역 ${view.name} 질문의 AI 답변에서 비상구·완강기·위생·대피 항목이 빠진 곳을 공공 기준과 대조한 점검표. 측정 주 ${weekLabel(view.weekStart)}. 데이터 출처: GenRank.com`
  const url = `/c/${key}/r/${region}`
  const lowest = [...view.questions].filter((q) => q.coverage).sort((a, b) => (a.coverage!.gaps / a.coverage!.topics) - (b.coverage!.gaps / b.coverage!.topics))[0]
  const og = ogImageEntry({
    kind: 'category',
    kicker: `지역 한정 · ${place} ${view.name}`,
    title: lowest ? `${place} “${lowest.text}”의 AI 답변에서 빠진 안전 항목` : `${place} ${view.name} AI 추천에 빠진 안전 항목`,
    stat: lowest ? `${lowest.coverage!.gaps}/${lowest.coverage!.topics}` : '',
    statLabel: lowest ? '안전 항목 중 직접 확인 필요' : '',
    sub: `${national ? '전국' : place} 질문 ${view.questionCount ?? '—'}개 대조 · 측정 주 ${weekLabel(view.weekStart)}`,
    badge: `매주 측정 · ${weekLabel(view.weekStart)} 실측`,
  })
  return {
    title,
    description,
    alternates: { canonical: national ? `/c/${key}` : url },
    openGraph: { title: `${title} · 퇴실 전 체크`, description, url, images: [og] },
    twitter: { card: 'summary_large_image', title: `${title} · 퇴실 전 체크`, description, images: [og.url] },
  }
}

export default async function CategoryRegionPage({ params }: Props) {
  const { key, region } = await params
  const view = await loadCategoryView(key, region)
  return <CategoryPageView view={view} />
}
