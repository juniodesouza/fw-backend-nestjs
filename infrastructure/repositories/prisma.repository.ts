import { Entity } from '../../domain/entities/entity'
import {
  FindForAutocompleteOptions,
  FindAllResult,
  OrderBy,
  Repository,
  FindAllOptions,
} from '../../domain/repositories/repository'
import { handlePrismaError } from './handle-prisma-error'

/**
 * Subset of Prisma's model delegate used by this repository base.
 * We intentionally do not list `name` here: Prisma delegates expose it at runtime, but
 * adding it to the type forces every mock and delegate to declare it and can clash
 * with generated Prisma types. Dynamic access to the replica client uses a cast in {@link getModel} only.
 */
type PrismaModelDelegate = {
  create: (args: any) => Promise<any>
  findMany: (args: any) => Promise<any[]>
  findFirst: (args: any) => Promise<any>
  update: (args: any) => Promise<any>
  delete: (args: any) => Promise<any>
  count: (args: any) => Promise<number>
}

/**
 * Abstract generic implementation of the Repository interface using Prisma.
 *
 * @template T The type of Entity managed by this repository.
 */
export abstract class PrismaRepository<T extends Entity<any>>
  implements Repository<T>
{
  /**
   * @param entityType The class type of the entity, used to instantiate domain objects from raw data.
   * @param model The Prisma model delegate (e.g., prisma.user, prisma.company) that provides access to the database operations.
   * @param relations An array of relation names to include in the Prisma queries.
   */
  constructor(
    private entityType: new (
      props: T['props'],
      relations?: Record<string, Entity<any>>,
    ) => T,
    private readonly model: PrismaModelDelegate,
    private readonly replicaModel: PrismaModelDelegate,
    private readonly relations: Record<
      keyof T['relations'],
      new (props: any) => Entity<any>
    >,
  ) {}

  /**
   * Returns the entity type that this repository manages.
   * This is used to create new instances of the entity from database responses.
   * @returns The constructor function for the entity type.
   */
  public getEntityType(): new (
    props: T['props'],
    relations?: Record<string, Entity<any>>,
  ) => T {
    return this.entityType
  }

  /**
   * Builds the include object for Prisma queries based on the relationsIncludes array.
   * This is used to specify which related entities should be included in the query results.
   * @returns An object where keys are relation names and values are true, indicating inclusion.
   */
  protected buildInclude(): Record<string, any> {
    if (!this.relations || Object.keys(this.relations).length === 0) {
      return {}
    }

    const include: Record<string, boolean> = {}
    for (const relation of Object.keys(this.relations)) {
      include[relation] = true
    }
    return include
  }

  /**
   * Builds the search where clause for Prisma queries.
   * This is used to search for entities by multiple fields.
   * @param searchFields An array of field names to search in.
   * @param search The search query string.
   * @returns An object with the search where clause.
   */
  public buildSearchWhere(searchFields: string[], search: string) {
    if (!search || !searchFields?.length) {
      return {}
    }

    return {
      OR: searchFields.map(field => ({
        [field]: {
          contains: search,
          mode: 'insensitive',
        },
      })),
    }
  }

  /**
   * Normalizes filter values to Prisma where-compatible structures.
   * If a filter value is an array, it will be converted to a in array.
   */
  private normalizeFilters(
    rawFilters: Record<string, any>,
  ): Record<string, any> {
    if (!rawFilters || Object.keys(rawFilters).length === 0) {
      return {}
    }

    const normalized: Record<string, any> = {}
    const logicalOperators = new Set(['AND', 'OR', 'NOT'])

    for (const [key, value] of Object.entries(rawFilters)) {
      if (logicalOperators.has(key)) {
        normalized[key] = value
        continue
      }

      if (Array.isArray(value)) {
        normalized[key] = { in: value }
        continue
      }

      if (
        typeof value === 'string' &&
        value.startsWith('%') &&
        value.endsWith('%')
      ) {
        normalized[key] = {
          contains: value.replace(/^%|%$/g, ''),
          mode: 'insensitive',
        }
        continue
      }

      normalized[key] = value
    }

    return normalized
  }

  /**
   * Converts BigInt values in an object to Number.
   * This is useful for ensuring compatibility with JSON serialization and other operations that expect numbers.
   *
   * @param obj The object containing potential BigInt values.
   * @returns A new object with BigInt values converted to Number.
   */
  public sanitizeBigInts<T extends Record<string, any>>(obj: T): T {
    const converted = { ...obj }

    for (const key in converted) {
      if (!Object.prototype.hasOwnProperty.call(converted, key)) continue

      const value = converted[key]

      if (typeof value === 'bigint') {
        converted[key] = Number(value) as any
      }
    }

    return converted
  }

  protected getModel(replica: boolean): PrismaModelDelegate {
    return replica ? this.replicaModel : this.model
  }

  /**
   * Persists a new entity in the database.
   *
   * @param entity The domain entity to be persisted.
   * @returns A new instance of the entity, created from the database response.
   */
  async create(entity: T): Promise<T> {
    try {
      const response = await this.model.create({
        data: {
          ...entity.props,
          id: undefined,
          createdAt: undefined,
          updatedAt: undefined,
        },
      })

      return new this.entityType({
        ...this.sanitizeBigInts(response),
      })
    } catch (error) {
      handlePrismaError(error)
    }
  }

  /**
   * Finds an entity by its ID.
   *
   * @param id The unique identifier of the entity.
   * @returns An instance of the entity if found, otherwise null.
   */
  async findById(
    id: number,
    filters: Partial<T['props']> & Record<string, unknown> = {},
    options?: { replica?: boolean },
  ): Promise<T | null> {
    try {
      if (!id) {
        return null
      }

      const model = this.getModel(options?.replica ?? false)

      const response = await model.findFirst({
        where: {
          id: id,
          ...filters,
        },
        include: this.buildInclude(),
      })

      if (!response) {
        return null
      }

      const entityData = { ...response }
      const relationsData: Record<string, Entity<any>> = {}

      if (this.relations) {
        for (const key of Object.keys(this.relations)) {
          relationsData[key] = new this.relations[key]({
            ...this.sanitizeBigInts(entityData[key]),
          })
          delete entityData[key]
        }
      }

      const entity = new this.entityType(this.sanitizeBigInts(entityData))
      entity.relations = relationsData

      return entity
    } catch (error) {
      handlePrismaError(error)
    }
  }

  /**
   * Retrieves a paginated and filtered list of entities from the database.
   *
   * @param params Parameters used for filtering, sorting and pagination.
   * @returns A list of entities and the total number of matching records.
   */
  async findAll(
    params: FindAllOptions,
    filters: Partial<T['props']> & Record<string, unknown> = {},
  ): Promise<FindAllResult<T>> {
    try {
      const normalizedFilters = this.normalizeFilters({
        ...params.filters,
        ...filters,
      })
      const { AND: filtersAnd, ...restFilters } = normalizedFilters
      const andConditions = Array.isArray(filtersAnd)
        ? filtersAnd
        : filtersAnd
          ? [filtersAnd]
          : []
      const where = {
        ...restFilters,
        AND: [
          this.buildSearchWhere(params.searchFields, params.search),
          ...andConditions,
        ],
      }

      const model = this.getModel(params.replica ?? false)

      const sortParams = []

      if (params.sort) {
        const fields = Array.isArray(params.sort) ? params.sort : [params.sort]
        for (const field of fields) sortParams.push({ [field]: params.order })
      }

      sortParams.push({ id: 'desc' })
      const [data, total] = await Promise.all([
        model.findMany({
          where,
          orderBy: sortParams,
          skip: (params.page - 1) * params.size,
          take: params.size,
          include: this.buildInclude(),
        }),
        model.count({
          where,
        }),
      ])

      return {
        data: data.map(item => {
          const entityData = { ...item }
          const relationsData: Record<string, Entity<any>> = {}

          if (this.relations) {
            for (const key of Object.keys(this.relations)) {
              relationsData[key] = new this.relations[key]({
                ...this.sanitizeBigInts(entityData[key]),
              })
              delete entityData[key]
            }
          }

          const entity = new this.entityType(this.sanitizeBigInts(entityData))
          entity.relations = relationsData

          return entity
        }),
        total,
      }
    } catch (error) {
      handlePrismaError(error)
    }
  }

  /**
   * Generic helper to search entities for autocomplete widgets.
   *
   * @param query       Text used to filter entities.
   * @param options     Optional searchFields (OR between fields) and extra filters.
   */
  public async findForAutocomplete(
    query: string,
    options: FindForAutocompleteOptions<T> = {},
  ): Promise<T[]> {
    const { searchFields = ['name'], filters: extraFilters = {} } = options
    const primaryOrderField = searchFields[0]

    const searchCondition = {
      OR: searchFields.map(field => ({
        [field]: {
          contains: query,
          mode: 'insensitive' as const,
        },
      })),
    }

    try {
      const model = this.getModel(options.replica ?? false)

      const items = await model.findMany({
        where: {
          AND: [searchCondition, extraFilters],
        },
        take: 10,
        orderBy: {
          [primaryOrderField]: 'asc',
        },
      })

      return items.map(
        item => new this.entityType({ ...this.sanitizeBigInts(item) }),
      )
    } catch (error) {
      handlePrismaError(error)
    }
  }

  /**
   * Updates an entity by ID.
   *
   * @param id The unique identifier of the entity.
   * @param data Partial data to update in the entity.
   * @returns The updated entity instance.
   */
  async update(entity: T): Promise<T> {
    try {
      const response = await this.model.update({
        where: {
          id: entity.props.id,
        },
        data: {
          ...entity.props,
          id: undefined,
          createdAt: undefined,
          updatedAt: undefined,
        },
      })

      return new this.entityType({
        ...this.sanitizeBigInts(response),
      })
    } catch (error) {
      handlePrismaError(error)
    }
  }

  /**
   * Deletes an entity from the database by its ID.
   *
   * @param id The unique identifier of the entity to delete.
   */
  async delete(id: number): Promise<void> {
    try {
      await this.model.delete({
        where: {
          id: id,
        },
      })
    } catch (error) {
      handlePrismaError(error)
    }
  }

  /**
   * Counts the total number of entities in the database, optionally applying filters.
   *
   * @param filters Filters to apply when counting entities.
   * @returns
   */
  async count(
    filters: Partial<T['props']>,
    options?: { replica?: boolean },
  ): Promise<number> {
    try {
      const model = this.getModel(options?.replica ?? false)

      return await model.count({
        where: {
          ...filters,
        },
      })
    } catch (error) {
      handlePrismaError(error)
    }
  }

  /**
   * Finds entities by a list of IDs.
   *
   * @param ids List of entity IDs to fetch.
   * @param options Optional settings for the query.
   * @param options.includeRelations Whether to load related entities.
   * @param options.orderBy Sort order (single field or array of fields).
   * @returns A promise that resolves to the list of entities found.
   */
  async findInIds(
    ids: number[],
    {
      includeRelations = false,
      orderBy,
      replica,
    }: {
      includeRelations?: boolean
      orderBy?: OrderBy
      replica?: boolean
    } = {},
  ): Promise<T[]> {
    return this.find({
      where: {
        id: {
          in: ids,
        },
      },
      includeRelations,
      replica,
      orderBy,
    })
  }

  /**
   * Finds entities matching the given criteria.
   *
   * @param params Query parameters.
   * @param params.where Prisma where clause to filter entities.
   * @param params.includeRelations Whether to load related entities.
   * @param params.orderBy Sort order (single field or array of fields).
   * @param params.take Maximum number of entities to return.
   * @returns A promise that resolves to the list of entities found.
   */
  public async find({
    where = {},
    includeRelations = false,
    orderBy,
    take,
    replica,
  }: {
    where: Partial<T['props']> & Record<string, unknown>
    includeRelations?: boolean
    orderBy?: OrderBy
    take?: number
    replica?: boolean
  }): Promise<any[]> {
    try {
      const model = this.getModel(replica ?? false)

      const items = await model.findMany({
        where,
        orderBy,
        take,
        include: includeRelations ? this.buildInclude() : undefined,
      })

      return items.map(item => {
        if (includeRelations) {
          const entityData = { ...item }
          const relationsData: Record<string, Entity<any>> = {}

          if (this.relations) {
            for (const key of Object.keys(this.relations)) {
              if (entityData[key]) {
                relationsData[key] = new this.relations[key]({
                  ...this.sanitizeBigInts(entityData[key]),
                })
                delete entityData[key]
              }
            }
          }

          const entity = new this.entityType(this.sanitizeBigInts(entityData))
          entity.relations = relationsData

          return entity
        }
        return new this.entityType({ ...this.sanitizeBigInts(item) })
      })
    } catch (error) {
      handlePrismaError(error)
    }
  }

  /**
   * Finds a single entity matching the given criteria (limit 1).
   *
   * @param params Query parameters.
   * @param params.where Prisma where clause to filter entities.
   * @param params.includeRelations Whether to load related entities.
   * @param params.orderBy Sort order (single field or array of fields).
   * @returns A promise that resolves to the entity found, or null if none.
   */
  public async findOne({
    where = {},
    includeRelations = false,
    orderBy,
    replica,
  }: {
    where: any
    includeRelations?: boolean
    orderBy?: OrderBy
    replica?: boolean
  }): Promise<T | null> {
    const result = await this.find({
      where,
      includeRelations,
      orderBy,
      take: 1,
      replica,
    })
    return result[0] ?? null
  }
}
