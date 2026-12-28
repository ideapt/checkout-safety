/**
 * genrank-types.ts — GenRank.com API v2 (2.13.1) 문서에서 이 앱이 쓰는 필드만 옮긴 타입.
 * 원문: https://www.genrank.com/api/v2/docs.md (docs/genrank-api-v2-docs.md 에 보관)
 */

export type Meta = {
  generated_at?: string
  [key: string]: unknown
}

export type Leader = {
  id: string
  slug: string
  name: string
  score: number
}

export type CategoryNode = {
  key: string
  name_ko: string
  name_en: string
  name_ja?: string | null
  level: number
  /** 실측 응답에서는 null 인 경우가 있다(v2.13.1: 카테고리 detail 의 geo_mode: null) */
  geo_mode: 'city' | 'metro' | 'country' | null
  parent_key: string | null
  questions: number
  regional_questions: number
  brands: number
  leaders: Leader[]
}

export type CategoriesResponse = {
  meta: Meta
  total: number
  categories: CategoryNode[]
}

export type CategoryDetailResponse = {
  meta: Meta
  category: CategoryNode
  ancestors?: CategoryNode[]
  children?: CategoryNode[]
  rollup?: {
    weeks_measured?: number
    latest_week?: string
    methodology_version?: string
  }
  weeks_measured?: number
  latest_week?: string
  methodology_version?: string
}

export type Question = {
  id: string
  slug: string
  text: string
  intent?: string | null
  topic?: string | null
  region_id?: string | null
  status: 'active' | 'retired'
  retired_at?: string | null
  replaced_by?: string | null
  rank?: { score?: number; [key: string]: unknown } | null
  first_measured_week?: string | null
  weeks_measured?: number | null
  /** 전국 질문 목록에서는 null 로 온다(지역 질문에만 gate 객체가 붙는다) */
  gate?: { published?: boolean; entities?: number; models_agreeing?: number; weeks?: number } | null
}

export type CategoryQuestionsResponse = {
  meta: Meta
  category: CategoryNode
  priority?: string
  t?: string
  questions: Question[]
}

export type RankingRow = {
  id: string
  slug: string
  name: string
  rank: number
  score: number
  previous_rank: number | null
}

export type CategoryRankingsResponse = {
  meta: Meta
  category: CategoryNode
  week_start: string
  previous_week?: string | null
  methodology_version?: string
  total: number
  offset: number
  rankings: RankingRow[]
}

export type ModelInfo = {
  model_id: string
  name: string
  provider: string
  weight: number
  web_search?: boolean
  collection?: 'api' | 'serp'
}

export type ResponseEntity = {
  id: string
  slug: string
  name: string
  rank?: number
  role?: string
}

export type ResponseCitation = {
  url: string
  domain: string
  title?: string
  type?: string | null
}

export type ModelResponse = {
  model_id: string
  measured_at?: string
  week_start?: string
  route?: string
  search_location?: null
  response_text: string
  entities: ResponseEntity[]
  citations: ResponseCitation[]
  status: 'ok' | 'empty' | 'failed'
}

export type QuestionResultsResponse = {
  meta: Meta
  question: {
    id: string
    slug: string
    text: string
    status: 'active' | 'retired'
    replaced_by?: string | null
    region_id?: string | null
    intent?: string | null
    topic?: string | null
    categories?: string[]
  }
  week_start: string
  methodology_version?: string
  models: ModelInfo[]
  responses: ModelResponse[]
  cells_4w?: {
    from_week: string
    to_week: string
    cells: Array<Record<string, unknown>>
  }
  entities: Array<{ id: string; slug: string; name: string }>
}

export type Region = {
  id: string
  slug: string
  level: 'sido' | 'sigungu' | 'district'
  parent_id: string | null
  name_ko: string
  name_en?: string
  name_ja?: string | null
  aliases?: string[]
  leaves: Array<{ key: string; published: boolean; weeks_measured: number }>
}

export type RegionsResponse = {
  meta: Meta
  regions: Region[]
}

export type EntitySummary = {
  id: string
  slug: string
  name: string
  type: string
  aliases?: string[]
  website?: string | null
  region_id?: string | null
  parent_entity_id?: string | null
  categories?: Array<{ key: string; name_ko: string; name_en?: string; name_ja?: string | null; level: number; geo_mode: string | null }>
  description?: string | null
  score_summary?: {
    inclusion_rate_4w?: number
    trials_4w?: number
    mentions_4w?: number
    questions?: number
  }
  site?: { host?: string } | null
}

export type EntityOverviewResponse = {
  meta: Meta
  entity: EntitySummary
  categories?: Array<{
    key: string
    name_ko: string
    rank: number
    total: number
    score: number
    mentions_4w?: number
    questions?: number
  }>
  questions?: Array<{
    slug: string
    text: string
    status: 'active' | 'retired'
    inclusion_rate_4w?: number
    mean_rank?: number
  }>
  co_mentions?: Array<{ id: string; slug: string; name: string; answers: number }>
  sources?: Array<{ domain: string; type: string; answers: number }>
  regions?: Array<Record<string, unknown>>
  trend?: Array<Record<string, unknown>>
  runs?: RunRow[]
  partial?: string[]
}

export type EntitySearchResponse = {
  meta: Meta
  entities: Array<{
    id: string
    slug: string
    name: string
    type: string
    categories?: Array<{ key: string; name_ko: string }>
    score_summary?: { mentions_4w?: number; questions?: number }
  }>
}

export type RunRow = {
  id: string
  week_start: string
  scope: 'national' | 'regional'
  language: 'ko' | 'en' | 'ja' | null
  trigger_type?: string
  status: 'running' | 'completed' | 'failed'
  questions_total: number
  questions_completed: number
  started_at?: string
  completed_at?: string
}

export type RunsResponse = {
  meta: Meta
  runs: RunRow[]
}

export type ModelsResponse = {
  meta: Meta
  models: ModelInfo[]
  retired?: Array<{ model_id: string; name: string; provider: string; retired_at: string }>
}
