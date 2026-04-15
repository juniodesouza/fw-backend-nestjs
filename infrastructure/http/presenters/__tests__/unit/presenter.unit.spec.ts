import { Expose } from 'class-transformer'
import { Entity, EntityProps } from '../../../../../domain/entities/entity'
import { Presenter } from '../../presenter'

class StubDto {
  @Expose()
  id: string

  @Expose()
  name: string

  hidden: string
}

type StubEntityEntityProps = EntityProps & {
  name: string
  hidden: string
}

class StubEntity extends Entity<StubEntityEntityProps> {
  constructor(props: StubEntityEntityProps) {
    super(props)
  }
}

// Testes
describe('Presenter unit tests', () => {
  it('should transform a single entity to DTO', () => {
    const entity = new StubEntity({
      id: 123,
      name: 'João',
      hidden: 'segredo',
    })

    const dto = Presenter.toResponse(StubDto, entity)

    expect(dto).toEqual({
      id: 123,
      name: 'João',
    })

    expect((dto as any).hidden).toBeUndefined()
  })

  it('should transform a list of entities to DTOs', () => {
    const entities = [
      new StubEntity({ id: 1, name: 'A', hidden: 'x' }),
      new StubEntity({ id: 2, name: 'B', hidden: 'y' }),
    ]

    const dtos = Presenter.toResponseList(StubDto, entities)

    expect(dtos).toHaveLength(2)
    expect(dtos[0]).toEqual({ id: 1, name: 'A' })
    expect(dtos[1]).toEqual({ id: 2, name: 'B' })
    expect((dtos[0] as any).hidden).toBeUndefined()
  })
})
