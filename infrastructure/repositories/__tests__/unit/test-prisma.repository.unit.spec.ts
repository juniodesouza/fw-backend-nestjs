import { Test, TestingModule } from '@nestjs/testing'
import {
  PrismaService,
  ReplicaPrismaService,
} from '../../../database/prisma/prisma.service'
import { TestPrismaRepository } from '../../test-prisma.repository'
import { TestEntity } from '../../../../domain/entities/test.entity'
import { TestDataBuilder } from '../../../../domain/entities/__tests__/helpers/test-data-builder'

describe('TestPrismaRepository unit tests', () => {
  let sut: TestPrismaRepository

  const mockTestDelegate = {
    create: jest.fn().mockRejectedValue(new Error()),
    findUnique: jest.fn().mockRejectedValue(new Error()),
    findMany: jest.fn().mockRejectedValue(new Error()),
    update: jest.fn().mockRejectedValue(new Error()),
    delete: jest.fn().mockRejectedValue(new Error()),
    count: jest.fn().mockRejectedValue(new Error()),
  }

  const mockPrismaService = {
    test: mockTestDelegate,
  }

  const mockReplicaPrismaService = {
    test: mockTestDelegate,
  }

  beforeAll(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [],
      providers: [
        TestPrismaRepository,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
        {
          provide: ReplicaPrismaService,
          useValue: mockReplicaPrismaService,
        },
      ],
    }).compile()

    sut = module.get<TestPrismaRepository>(TestPrismaRepository)
  })

  it('should be defined', () => {
    expect(sut).toBeDefined()
  })

  it('getEntityType should return entity constructor', () => {
    expect(sut.getEntityType()).toBe(TestEntity)
  })

  it('should call handlePrismaError when create fails', async () => {
    const entity = new TestEntity(TestDataBuilder())
    await expect(sut.create(entity)).rejects.toThrow(Error)
  })

  it('should call handlePrismaError when findById fails', async () => {
    await expect(sut.findById(1)).rejects.toThrow(Error)
  })

  it('should keep filter AND together with the search condition', async () => {
    mockTestDelegate.findMany.mockResolvedValueOnce([])
    mockTestDelegate.count.mockResolvedValueOnce(0)

    await sut.findAll({
      page: 1,
      size: 15,
      sort: 'id',
      order: 'desc',
      filters: {
        AND: [{ name: { contains: 'Paulista', mode: 'insensitive' } }],
      },
      search: 'acme',
      searchFields: ['name'],
    })

    expect(mockTestDelegate.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          AND: [
            {
              OR: [{ name: { contains: 'acme', mode: 'insensitive' } }],
            },
            { name: { contains: 'Paulista', mode: 'insensitive' } },
          ],
        },
      }),
    )
  })

  it('should call handlePrismaError when findAll fails', async () => {
    await expect(
      sut.findAll({
        page: 1,
        size: 15,
        sort: 'id',
        order: 'desc',
        filters: {},
        search: '',
        searchFields: [],
      }),
    ).rejects.toThrow(Error)
  })

  it('should call handlePrismaError when update fails', async () => {
    const entity = new TestEntity(TestDataBuilder())
    await expect(sut.update(entity)).rejects.toThrow(Error)
  })

  it('should call handlePrismaError when delete fails', async () => {
    await expect(sut.delete(1)).rejects.toThrow(Error)
  })

  it('should call handlePrismaError when findForAutocomplete fails', async () => {
    await expect(sut.findForAutocomplete('name')).rejects.toThrow(Error)
  })

  it('should call handlePrismaError when count fails', async () => {
    await expect(sut.count({})).rejects.toThrow(Error)
  })
})
