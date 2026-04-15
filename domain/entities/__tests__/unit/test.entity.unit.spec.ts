import { TestEntity, TestEntityProps } from '../../test.entity'
import { TestDataBuilder } from '../helpers/test-data-builder'

describe('TestEntity unit tests', () => {
  let props: TestEntityProps
  let sut: TestEntity

  beforeEach(() => {
    props = TestDataBuilder()
    sut = new TestEntity(props)
  })

  it('should be defined', () => {
    expect(sut).toBeDefined()
  })
})
