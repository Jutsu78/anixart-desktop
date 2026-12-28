import type { ReleaseFilterRequest } from '@shared/types/release'

export type HomeTabId = 'anime' | 'donghua' | 'latest' | 'announce' | 'completed' | 'movies' | 'ova'

export interface HomeTabPreset {
  id: HomeTabId
  label: string
  filter: ReleaseFilterRequest
}

export const HOME_TAB_PRESETS: readonly HomeTabPreset[] = [
  {
    id: 'anime',
    label: 'Аниме',
    filter: { country: 'Япония', sort: 0 }
  },
  {
    id: 'donghua',
    label: 'Дунхуа',
    filter: { country: 'Китай', sort: 0 }
  },
  {
    id: 'latest',
    label: 'Последнее',
    filter: { sort: 0 }
  },
  {
    id: 'announce',
    label: 'Анонсы',
    filter: { status_id: 3, sort: 0 }
  },
  {
    id: 'completed',
    label: 'Завершенные',
    filter: { status_id: 1, sort: 0 }
  },
  {
    id: 'movies',
    label: 'Фильмы',
    filter: { category_id: 2, sort: 0 }
  },
  {
    id: 'ova',
    label: 'OVA',
    filter: { category_id: 3, sort: 0 }
  }
] as const

export interface SelectOption<T extends string | number> {
  value: T
  label: string
}

export const COUNTRY_OPTIONS: readonly SelectOption<string>[] = [
  { value: 'Япония', label: 'Япония' },
  { value: 'Китай', label: 'Китай' },
  { value: 'Южная Корея', label: 'Южная Корея' }
] as const

export const CATEGORY_OPTIONS: readonly SelectOption<number>[] = [
  { value: 1, label: 'Сериал' },
  { value: 2, label: 'Фильм' },
  { value: 3, label: 'OVA' },
  { value: 6, label: 'Спешл' }
] as const

export const STATUS_OPTIONS: readonly SelectOption<number>[] = [
  { value: 1, label: 'Вышел' },
  { value: 2, label: 'Выходит' },
  { value: 3, label: 'Анонс' }
] as const

export const SEASON_OPTIONS: readonly SelectOption<number>[] = [
  { value: 1, label: 'Зима' },
  { value: 2, label: 'Весна' },
  { value: 3, label: 'Лето' },
  { value: 4, label: 'Осень' }
] as const

export const SEASON_LABELS: Record<number, string> = {
  1: 'Зима',
  2: 'Весна',
  3: 'Лето',
  4: 'Осень'
}

export const AGE_RATING_OPTIONS: readonly SelectOption<number>[] = [
  { value: 1, label: '0+' },
  { value: 2, label: '6+' },
  { value: 3, label: '12+' },
  { value: 4, label: '16+' },
  { value: 5, label: '18+' }
] as const

export const SORT_OPTIONS: readonly SelectOption<number>[] = [
  { value: 0, label: 'По дате обновления' },
  { value: 1, label: 'По рейтингу (убыв.)' },
  { value: 2, label: 'По году выхода (новые)' },
  { value: 3, label: 'По популярности' },
  { value: 4, label: 'По дате обновления (старые)' },
  { value: 5, label: 'По рейтингу (возр.)' },
  { value: 6, label: 'По году выхода (старые)' }
] as const

export const GENRE_OPTIONS: readonly string[] = [
  'экшен',
  'приключения',
  'комедия',
  'драма',
  'фэнтези',
  'фантастика',
  'романтика',
  'сёнен',
  'сэйнэн',
  'сёдзё',
  'дзёсей',
  'повседневность',
  'школа',
  'сверхъестественное',
  'магия',
  'детектив',
  'тайна',
  'ужасы',
  'триллер',
  'психологическое',
  'спорт',
  'боевые искусства',
  'исторический',
  'исэкай',
  'реинкарнация',
  'путешествие во времени',
  'городское фэнтези',
  'супер сила',
  'космос',
  'выживание',
  'меха',
  'музыка',
  'пародия',
  'этти',
  'военное',
  'вампиры',
  'демоны',
  'самураи',
  'детское'
] as const

export function countActiveFilterFields(filter: ReleaseFilterRequest | null): number {
  if (!filter) {
    return 0
  }

  let count = 0
  if (filter.country) count += 1
  if (filter.category_id != null) count += 1
  if (filter.status_id != null) count += 1
  if (filter.season != null) count += 1
  if (filter.start_year != null || filter.end_year != null) count += 1
  if (filter.genres && filter.genres.length > 0) count += 1
  if (filter.age_ratings && filter.age_ratings.length > 0) count += 1
  if (filter.sort != null && filter.sort !== 0) count += 1
  return count
}

export function cleanFilterRequest(filter: ReleaseFilterRequest): ReleaseFilterRequest {
  const result: ReleaseFilterRequest = {}

  if (filter.country) result.country = filter.country
  if (filter.category_id != null) result.category_id = filter.category_id
  if (filter.status_id != null) result.status_id = filter.status_id
  if (filter.season != null) result.season = filter.season
  if (filter.start_year != null) result.start_year = filter.start_year
  if (filter.end_year != null) result.end_year = filter.end_year
  if (filter.genres && filter.genres.length > 0) result.genres = filter.genres
  if (filter.age_ratings && filter.age_ratings.length > 0) result.age_ratings = filter.age_ratings
  if (filter.sort != null) result.sort = filter.sort

  return result
}
