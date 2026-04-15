import { Entity, EntityProps } from './entity'

export type TestEntityProps = EntityProps & {
  name: string
}

export class TestEntity extends Entity<TestEntityProps> {
  constructor(props: TestEntityProps) {
    super(props)
  }
}
