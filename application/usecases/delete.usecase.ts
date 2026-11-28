import { UseCase } from './use-case'
import { Entity } from '../../domain/entities/entity'
import { Repository } from '../../domain/repositories/repository'
import { Inject, NotFoundException } from '@nestjs/common'
import { EventEmitter2 } from '@nestjs/event-emitter'

/**
 * Generic use case for deleting an entity by its ID.
 *
 * @template T The domain entity to be deleted (extends Entity).
 */
export abstract class DeleteUseCase<
  T extends Entity<any>,
  TRepository extends Repository<T>,
> implements UseCase<number, void> {
  @Inject(EventEmitter2)
  private readonly eventEmitter: EventEmitter2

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
    const entity = await this.repository.findById(id, filters)

    if (!entity) {
      throw new NotFoundException()
    }

    await this.repository.delete(id)

    this.eventEmitter.emit('entity.deleted', {
      entity: entity,
    })
  }
}
