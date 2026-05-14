import { Entity } from '../entities/entity'

export type FindAllOptions = {
  page: number
  size: number
  sort: string | string[]
  order: 'asc' | 'desc'
  filters: Record<string, any>
  search: string
  searchFields: string[]
  replica?: boolean
}

export type FindAllResult<T extends Entity<any>> = {
  data: T[]
  total: number
}

export type OrderBy =
  | Record<string, 'asc' | 'desc'>
  | Record<string, 'asc' | 'desc'>[]

type Filters<T extends Entity<any>> = Partial<T['props']> &
  Record<string, unknown>

export type FindForAutocompleteOptions<T extends Entity<any>> = {
  searchFields?: string[]
  filters?: Filters<T>
  replica?: boolean
}

export abstract class Repository<T extends Entity<any>> {
  abstract getEntityType(): new (props: T['props']) => T

  abstract create(entity: T): Promise<T>

  abstract findById(
    id: number,
    filters?: Filters<T>,
    options?: { replica?: boolean },
  ): Promise<T | null>

  abstract findAll(
    options: FindAllOptions,
    filters?: Filters<T>,
  ): Promise<FindAllResult<T>>

  abstract update(entity: T): Promise<T>

  abstract delete(id: number): Promise<void>

  abstract count(
    filters?: Filters<T>,
    options?: { replica?: boolean },
  ): Promise<number>

  abstract findForAutocomplete(
    query: string,
    options?: FindForAutocompleteOptions<T>,
  ): Promise<T[]>

  abstract findInIds(
    ids: number[],
    options?: {
      includeRelations?: boolean
      orderBy?: OrderBy
      replica?: boolean
    },
  ): Promise<T[]>

  abstract find(options: {
    where?: any
    includeRelations?: boolean
    orderBy?: OrderBy
    replica?: boolean
  }): Promise<T[]>

  abstract findOne(options: {
    where?: any
    includeRelations?: boolean
    orderBy?: OrderBy
    replica?: boolean
  }): Promise<T | null>
}
