import { UseCase } from './use-case'
import { Entity } from '../../domain/entities/entity'
import { Repository } from '../../domain/repositories/repository'
import { Inject, NotFoundException } from '@nestjs/common'
import { EventEmitter2 } from '@nestjs/event-emitter'

/**
 * Generic use case for updating an entity by its ID.
 *
 * @template T The domain entity to be updated (extends Entity).
 */
export abstract class UpdateUseCase<
  T extends Entity<any>,
  TRepository extends Repository<T>,
> implements UseCase<{ id: number; data: Partial<T['props']> }, T> {
  @Inject(EventEmitter2)
  private readonly eventEmitter: EventEmitter2

  /**
   * @param repository The repository used to access and update the entity.
   */
  constructor(protected readonly repository: TRepository) {}

  /**
   * Executes the use case to update an entity.
   *
   * @param input.id The unique identifier of the entity to update.
   * @param input.data The partial data used to update the entity.
   * @param input.filters Optional filters to include in the update.
   * @param filters Optional filters to apply when searching for the entity.
   * @returns The updated entity instance.
   * @throws NotFoundException If the entity with the given ID is not found.
   */
  async execute(
    input: { id: number; data: Partial<T['props']> },
    filters: Partial<T['props']> = {},
  ): Promise<T> {
    const entity = await this.repository.findById(input.id, filters)

    if (!entity) {
      throw new NotFoundException()
    }

    const oldEntity = structuredClone(entity)

    entity.props = {
      ...entity.props,
      ...input.data,
    }

    const updated = await this.repository.update(entity)

    const entityFound = await this.repository.findById(updated.props.id)

    this.eventEmitter.emit('entity.updated', {
      entity: entityFound,
      oldEntity,
    })

    return entityFound
  }
}
