import { UseCase } from './use-case'
import { Entity } from '../../domain/entities/entity'
import { Repository } from '../../domain/repositories/repository'
import { NotFoundException } from '@nestjs/common'

/**
 * Generic use case for finding an entity by its ID.
 *
 * @template T The domain entity to be found (extends Entity).
 */
export abstract class FindByIdUseCase<
  T extends Entity<any>,
  TRepository extends Repository<T>,
> implements UseCase<number, T> {
  /**
   * @param _repository The repository used to access the entity.
   */
  constructor(protected readonly repository: TRepository) {}

  /**
   *
   * @param id The unique identifier of the entity to find.
   * @param filters Optional filters to apply when searching for the entity.
   * @returns The found entity instance.
   * @throws NotFoundException If the entity with the given ID is not found.
   */
  async execute(
    id: number,
    filters: Partial<T['props']> = {},
    options?: { replica?: boolean },
  ): Promise<T> {
    const entity = await this.repository.findById(id, filters, options)

    if (!entity) {
      throw new NotFoundException()
    }

    return entity
  }
}
