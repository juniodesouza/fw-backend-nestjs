import { Test, TestingModule } from '@nestjs/testing'
import {
  PrismaService,
  ReplicaPrismaService,
} from '../../../database/prisma/prisma.service'
import { TestPrismaRepository } from '../../test-prisma.repository'
import { runBaseRepositoryTests } from './base-prisma-repository'
import { TestEntity } from '../../../../domain/entities/test.entity'
import { TestDataBuilder } from '../../../../domain/entities/__tests__/helpers/test-data-builder'

describe('TestPrismaRepository integration tests', () => {
  let sut: TestPrismaRepository
  let prisma: PrismaService

  beforeAll(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [],
      providers: [PrismaService, ReplicaPrismaService, TestPrismaRepository],
    }).compile()

    sut = module.get<TestPrismaRepository>(TestPrismaRepository)
    prisma = module.get<PrismaService>(PrismaService)
  })

  it('should be defined', () => {
    expect(sut).toBeDefined()
  })

  runBaseRepositoryTests<TestEntity>({
    name: 'TestPrismaRepository',
    tableName: 'tests',
    getRepository: () => sut,
    createEntity: () => new TestEntity(TestDataBuilder()),
    updateEntity: () => ({ name: 'updated name' }),
  })

  it('should return entities ordered by name containing query', async () => {
    await sut.create(new TestEntity(TestDataBuilder({ name: 'Beta' })))
    await sut.create(new TestEntity(TestDataBuilder({ name: 'Alpha' })))
    await sut.create(new TestEntity(TestDataBuilder({ name: 'Omega' })))

    const tests = await sut.findForAutocomplete('a')

    expect(tests.map(t => t.props.name)).toEqual(['Alpha', 'Beta', 'Omega'])
    tests.forEach(t => expect(t).toBeInstanceOf(TestEntity))
  })

  it('should limit result to 10 items', async () => {
    for (let i = 0; i < 12; i++) {
      const name = `Test-${String(i).padStart(2, '0')}`
      await sut.create(new TestEntity(TestDataBuilder({ name })))
    }

    const tests = await sut.findForAutocomplete('Test')

    expect(tests.length).toBe(10)
    expect(tests[0].props.name).toBe('Test-00')
    expect(tests[9].props.name).toBe('Test-09')
  })
})
