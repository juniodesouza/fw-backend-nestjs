import { ClassConstructor, plainToInstance } from 'class-transformer'
import { Entity } from '../../../domain/entities/entity'

/**
 * Utility class for transforming entities into DTOs using class-transformer.
 */
export class Presenter {
  /**
   * Transforms a single entity into a DTO by excluding extraneous values.
   *
   * @param dto - The class constructor of the DTO.
   * @param entity - The entity to be transformed.
   * @returns The transformed DTO instance.
   */
  static toResponse<T>(dto: ClassConstructor<T>, entity: Entity<any>): T {
    return plainToInstance(dto, entity.props, {
      excludeExtraneousValues: true,
    })
  }

  /**
   * Transforms a list of entities into an array of DTOs.
   *
   * @param dto - The class constructor of the DTO.
   * @param entities - The list of entities to be transformed.
   * @returns An array of transformed DTO instances.
   */
  static toResponseList<T>(
    dto: ClassConstructor<T>,
    entities: Entity<any>[],
  ): T[] {
    return entities.map(entity => Presenter.toResponse(dto, entity))
  }
}
