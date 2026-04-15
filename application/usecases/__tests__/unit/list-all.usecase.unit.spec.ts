import { TestRepository } from '../../../../domain/repositories/test.repository'
import { Test, TestingModule } from '@nestjs/testing'
import { ListAllUseCase } from '../../list-all.usecase'
import { TestEntity } from '../../../../domain/entities/test.entity'
import { Injectable } from '@nestjs/common'
import { TestDataBuilder } from '../../../../domain/entities/__tests__/helpers/test-data-builder'

@Injectable()
export class ListAllTestUseCase extends ListAllUseCase<
  TestEntity,
  TestRepository
> {
  constructor(repository: TestRepository) {
    super(repository)
  }
}

describe('ListAllUseCase unit tests', () => {
  let sut: ListAllTestUseCase
  let repository: jest.Mocked<TestRepository>

  beforeEach(async () => {
    const mockRepository = {
      findAll: jest.fn(),
    }

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ListAllTestUseCase,
        {
          provide: TestRepository,
          useValue: mockRepository,
        },
      ],
    }).compile()

    sut = module.get<ListAllTestUseCase>(ListAllTestUseCase)
    repository = module.get(TestRepository)
  })

  it('should be defined', () => {
    expect(sut).toBeDefined()
  })

  it('should list all tests', async () => {
    const entity1 = new TestEntity(TestDataBuilder())
    const entity2 = new TestEntity(TestDataBuilder())

    const caseList = [entity1, entity2]
    repository.findAll.mockResolvedValue({
      data: caseList,
      total: caseList.length,
    })

    const result = await sut.execute()

    expect(repository.findAll).toHaveBeenCalled()
    expect(result).toEqual({
      data: caseList,
      total: caseList.length,
      page: 1,
      size: 15,
      totalPages: 1,
    })
  })

  it('should return an empty array if no tests exist', async () => {
    repository.findAll.mockResolvedValue({
      data: [],
      total: 0,
    })

    const result = await sut.execute()

    expect(repository.findAll).toHaveBeenCalled()
    expect(result).toEqual({
      data: [],
      total: 0,
      page: 1,
      size: 15,
      totalPages: 0,
    })
  })

  it('should use provided params instead of defaults', async () => {
    const entity = new TestEntity(TestDataBuilder())

    repository.findAll.mockResolvedValue({
      data: [entity],
      total: 25,
    })

    const result = await sut.execute({
      page: 2,
      size: 5,
      sort: 'name',
      order: 'asc',
      filters: {},
      search: '',
    })

    expect(repository.findAll).toHaveBeenCalledWith(
      {
        page: 2,
        size: 5,
        sort: 'name',
        order: 'asc',
        filters: {},
        search: '',
        searchFields: [],
      },
      {},
    )

    expect(result).toEqual({
      data: [entity],
      total: 25,
      page: 2,
      size: 5,
      totalPages: 5,
    })
  })
})
