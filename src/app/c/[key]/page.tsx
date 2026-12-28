import type { Metadata } from 'next'
import { CategoryPageView } from '@/components/CategoryView'
import { loadCategoryView } from '@/lib/views'
import { weekLabel } from '@/lib/format'

export const revalidate = 3600

type Props = { params: Promise<{ key: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { key } = await params
  const view = await loadCategoryView(key)
  const title = `${view.name} AI 추천에 빠진 안전·위생 항목`
  const description =
    view.mode === 'preview'
      ? `${view.name} AI 추천 답변에서 비상구·완강기·소화기·지진 대피·위생 등 안전 항목이 빠진 곳을 공공 기준과 대조하는 점검표(예시 구조 프리뷰). 데이터 출처: GenRank.com`
      : `${view.name}을 추천한 AI 답변에서 비상구·완강기·소화기·지진 대피·위생·알레르기 항목이 빠진 비율을 공공 기준과 대조한 점검표. 측정 주 ${weekLabel(view.weekStart)}. 데이터 출처: GenRank.com`
  return {
    title,
    description,
    alternates: { canonical: `/c/${key}` },
    openGraph: { title: `${title} · 퇴실 전 체크`, description, url: `/c/${key}`, images: ['/og-image.png'] },
  }
}

export default async function CategoryPage({ params }: Props) {
  const { key } = await params
  const view = await loadCategoryView(key)
  return <CategoryPageView view={view} />
}
