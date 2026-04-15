import { Entity } from '../../../../domain/entities/entity'
import { PrismaRepository } from '../../prisma.repository'
import { prismaServiceFactory } from '../../../database/prisma/prisma.service.factory'

type PrismaModelDelegate = {
  deleteMany: () => Promise<void>
}

export function runBaseRepositoryTests<T extends Entity<any>>({
  name,
  tableName,
  getRepository,
  createEntity,
  updateEntity,
  createUnique = false,
}: {
  name: string
  tableName: string
  getRepository: () => PrismaRepository<T>
  createEntity: () => T
  updateEntity: () => Partial<T['props']>
  createUnique?: boolean
}) {
  let sut: PrismaRepository<T>
  let model: PrismaModelDelegate
  const prisma = prismaServiceFactory()

  beforeAll(async () => {
    sut = getRepository()
    model = sut['model'] as any

    await prisma.$executeRawUnsafe(`
      TRUNCATE TABLE ${tableName} RESTART IDENTITY CASCADE;
    `)
  })

  beforeEach(async () => {
    await model.deleteMany()
  })

  afterAll(async () => {
    await prisma.$disconnect()
  })

  it(`[${name}] - should create a new entity`, async () => {
    const entity = createEntity()
    const createdTest = await sut.create(entity)

    expect(createdTest).toBeInstanceOf(sut['entityType'])

    expect(createdTest.props.id).toBeDefined()
    expect(typeof createdTest.props.id).toBe('number')

    expect(createdTest.props.createdAt).toBeDefined()
    expect(createdTest.props.createdAt).toBeInstanceOf(Date)

    expect(createdTest.props.updatedAt).toBeDefined()
    expect(createdTest.props.updatedAt).toBeInstanceOf(Date)
  })

  it(`[${name}] - should finds a test by id`, async () => {
    const entity = createEntity()
    const createdTest = await sut.create(entity)

    const foundTest = await sut.findById(createdTest.props.id)

    expect(foundTest).toBeInstanceOf(sut['entityType'])
    expect(foundTest.props.id).toEqual(createdTest.props.id)
  })

  it(`[${name}] - should return null when id does not exist`, async () => {
    const notFoundTest = await sut.findById(0)
    expect(notFoundTest).toBeNull()
  })

  it(`[${name}] - should find all data`, async () => {
    if (createUnique) {
      const entity = createEntity()

      await sut.create(entity)

      const foundTests = await sut.findAll({
        page: 1,
        size: 15,
        sort: 'id',
        order: 'desc',
        filters: {},
        search: '',
        searchFields: [],
      })

      expect(foundTests.data).toBeInstanceOf(Array)
      expect(foundTests.data.length).toBe(1)
      expect(foundTests.data[0]).toBeInstanceOf(sut['entityType'])
    } else {
      const entity1 = createEntity()
      const entity2 = createEntity()

      await sut.create(entity1)
      await sut.create(entity2)

      const foundTests = await sut.findAll({
        page: 1,
        size: 15,
        sort: 'id',
        order: 'desc',
        filters: {},
        search: '',
        searchFields: [],
      })

      expect(foundTests.data).toBeInstanceOf(Array)
      expect(foundTests.data.length).toBe(2)

      expect(foundTests.data[0]).toBeInstanceOf(sut['entityType'])
      expect(foundTests.data[1]).toBeInstanceOf(sut['entityType'])
    }
  })

  it(`[${name}] - should return an empty array when no data exist`, async () => {
    const foundTests = await sut.findAll({
      page: 1,
      size: 15,
      sort: 'id',
      order: 'desc',
      filters: {},
      search: '',
      searchFields: [],
    })

    expect(foundTests.data).toBeInstanceOf(Array)
    expect(foundTests.data.length).toBe(0)
  })

  it(`[${name}] - should update a data`, async () => {
    const entity = createEntity()
    const createdTest = await sut.create(entity)

    // Simulate a delay to ensure updatedAt is different from createdAt
    await new Promise(resolve => setTimeout(resolve, 1000))

    const newData = updateEntity()

    createdTest.props = {
      ...createdTest.props,
      ...newData,
    }

    const updatedEntity = await sut.update(createdTest)

    expect(updatedEntity).toBeInstanceOf(sut['entityType'])
    expect(updatedEntity.props.id).toEqual(createdTest.props.id)
    expect(updatedEntity.props.updatedAt).not.toEqual(
      createdTest.props.updatedAt,
    )

    expect(updatedEntity.props.updatedAt.getTime()).toBeGreaterThan(
      createdTest.props.createdAt.getTime(),
    )
  })

  it(`[${name}] - should delete a data`, async () => {
    const entity = createEntity()
    const createdTest = await sut.create(entity)

    await sut.delete(createdTest.props.id)

    const foundTest = await sut.findById(createdTest.props.id)

    expect(foundTest).toBeNull()
  })
}
