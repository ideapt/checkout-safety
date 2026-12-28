import type { Metadata } from 'next'
import { CategoryPageView } from '@/components/CategoryView'
import { loadCategoryView } from '@/lib/views'
import { weekLabel } from '@/lib/format'

export const revalidate = 3600

type Props = { params: Promise<{ key: string; region: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { key, region } = await params
  const view = await loadCategoryView(key, region)
  const place = view.region?.name ?? region
  const title = `${place} ${view.name} AI 추천에 빠진 안전 항목`
  const description =
    view.mode === 'preview'
      ? `${place}의 ${view.name}을 추천한 AI 답변에서 비상구·위생·대피 등 빠진 안전 항목을 공공 기준과 대조하는 지역 점검표(예시 구조 프리뷰). 데이터 출처: GenRank.com`
      : `${place} 지역 ${view.name} 질문의 AI 답변에서 비상구·완강기·위생·대피 항목이 빠진 곳을 공공 기준과 대조한 점검표. 측정 주 ${weekLabel(view.weekStart)}. 데이터 출처: GenRank.com`
  return {
    title,
    description,
    alternates: { canonical: `/c/${key}/r/${region}` },
    openGraph: { title: `${title} · 퇴실 전 체크`, description, url: `/c/${key}/r/${region}`, images: ['/og-image.png'] },
  }
}

export default async function CategoryRegionPage({ params }: Props) {
  const { key, region } = await params
  const view = await loadCategoryView(key, region)
  return <CategoryPageView view={view} />
}
