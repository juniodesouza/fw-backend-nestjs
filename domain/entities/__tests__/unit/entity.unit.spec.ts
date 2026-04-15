import { Entity, EntityProps } from '../../entity'

type StubEntityEntityProps = EntityProps & {
  prop1: number
  prop2: string
}

class StubEntity extends Entity<StubEntityEntityProps> {
  constructor(props: StubEntityEntityProps) {
    super(props)
  }
}

describe('Entity unit tests', () => {
  let props: StubEntityEntityProps
  let sut: StubEntity

  beforeEach(() => {
    props = {
      id: 1,
      createdAt: new Date(),
      updatedAt: new Date(),
      prop1: 1,
      prop2: 'value2',
    }
    sut = new StubEntity(props)
  })

  it('should be defined', () => {
    expect(sut).toBeDefined()
  })
})
