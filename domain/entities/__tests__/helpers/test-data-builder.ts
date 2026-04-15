import { faker } from '@faker-js/faker'
import { TestEntityProps } from '../../test.entity'

export function TestDataBuilder(
  overrides?: Partial<TestEntityProps>,
): TestEntityProps {
  return {
    id: faker.number.int({ max: 99999 }),
    createdAt: new Date(),
    updatedAt: new Date(),
    name: faker.string.alpha({ length: 10 }),
    ...overrides,
  }
}
