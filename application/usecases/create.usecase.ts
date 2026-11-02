import { UseCase } from './use-case'
import { Entity } from '../../domain/entities/entity'
import { Repository } from '../../domain/repositories/repository'
import { EventEmitter2 } from '@nestjs/event-emitter'
import { Inject } from '@nestjs/common'

/**
 * Generic use case for creating domain entities.
 *
 * @template T The domain entity to be created (extends Entity).
 */
export abstract class CreateUseCase<
  T extends Entity<any>,
  TRepository extends Repository<T>,
> implements UseCase<T['props'], T>
{
  @Inject(EventEmitter2)
  private readonly eventEmitter: EventEmitter2

  /**
   * @param repository The repository used to persist the entity.
   */
  constructor(protected readonly repository: TRepository) {}

  /**
   * Executes the use case for creating the new entity.
   * @param data The data used to create new entity.
   * @returns The created and persisted entity.
   */
  async execute(data: T['props']): Promise<T> {
    const entityType = this.repository.getEntityType()
    const entity = new entityType(data)

    const created = await this.repository.create(entity)

    const entityFound = await this.repository.findById(created.props.id)

    this.eventEmitter.emit('entity.created', {
      entity: entityFound,
    })

    return entityFound
  }
}
