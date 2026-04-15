import { UseCase } from './use-case'
import { Entity } from '../../domain/entities/entity'
import { Repository } from '../../domain/repositories/repository'
import { NotFoundException } from '@nestjs/common'

/**
 * Generic use case for deleting an entity by its ID.
 *
 * @template T The domain entity to be deleted (extends Entity).
 */
export abstract class DeleteUseCase<
  T extends Entity<any>,
  TRepository extends Repository<T>,
> implements UseCase<number, void>
{
  /**
   * @param repository The repository used to deleting the entity.
   */
  constructor(protected readonly repository: TRepository) {}

  /**
   * Executes the use case to delete an entity.
   *
   * @param id The unique identifier of the entity to delete.
   * @param filters Optional filters to apply when searching for the entity.
   * @returns A promise that resolves when the entity is deleted.
   * @throws NotFoundException If the entity with the given ID is not found.
   */
  async execute(id: number, filters: Partial<T['props']> = {}): Promise<void> {
    const total = await this.repository.count({
      id: id,
      ...filters,
    })

    if (total === 0) {
      throw new NotFoundException()
    }

    return this.repository.delete(id)
  }
}
