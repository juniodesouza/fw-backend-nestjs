import { ListAllDto } from '../dtos/list-all.dto'
import { UseCase } from './use-case'
import { Entity } from '../../domain/entities/entity'
import { Repository } from '../../domain/repositories/repository'

export type ListAllUseCaseOutput<T extends Entity<any>> = {
  data: T[]
  total: number
  page: number
  size: number
  totalPages: number
}

/**
 * Generic use case for listing all entities with pagination and sorting.
 *
 *  @template T The domain entity to be updated (extends Entity).
 */
export abstract class ListAllUseCase<
  T extends Entity<any>,
  TRepository extends Repository<T>,
> implements UseCase<ListAllDto, ListAllUseCaseOutput<T>> {
  /**
   * @param _repository The repository used to access the entity.
   */
  constructor(protected readonly repository: TRepository) {}

  /**
   *
   * @param params The parameters used to filter, sort, and paginate the entities.
   * @param params.page The page number for pagination (default: 1).
   * @param params.size The number of items per page (default: 15).
   * @param params.sort The field to sort by (default: 'id').
   * @param params.order The order of sorting (default: 'desc').
   * @param params.search The search term to filter entities (default: '').
   * @param params.filters Additional filters to apply when searching for entities.
   * @param filters Optional filters to include in the search.
   *
   * @returns A promise that resolves to an object containing the paginated and sorted list of entities.
   */
  async execute(
    params: ListAllDto & { replica?: boolean } = {},
    filters: Partial<T['props']> & Record<string, unknown> = {},
  ): Promise<ListAllUseCaseOutput<T>> {
    const page = params.page ?? 1
    const size = params.size ?? 15
    const sort = params.sort ?? 'id'
    const order = params.order ?? 'desc'
    const search = params.search ?? ''
    const searchFields = params.searchFields ?? []
    const filtersParams = params.filters ?? {}

    const { data, total } = await this.repository.findAll(
      {
        page,
        size,
        sort,
        order,
        filters: filtersParams,
        search,
        searchFields,
        replica: params.replica,
      },
      filters,
    )

    return {
      page: page,
      size: size,
      total,
      totalPages: Math.ceil(total / size),
      data,
    }
  }
}
