import { Test, TestingModule } from '@nestjs/testing'
import { Injectable, NotFoundException } from '@nestjs/common'
import { FindByIdUseCase } from '../../find-by-id.usecase'
import { TestEntity } from '../../../../domain/entities/test.entity'
import { TestRepository } from '../../../../domain/repositories/test.repository'
import { TestDataBuilder } from '../../../../domain/entities/__tests__/helpers/test-data-builder'

@Injectable()
export class FindTestByIdUseCase extends FindByIdUseCase<
  TestEntity,
  TestRepository
> {
  constructor(repository: TestRepository) {
    super(repository)
  }
}

describe('FindByIdUseCase unit tests', () => {
  let sut: FindTestByIdUseCase
  let repository: jest.Mocked<TestRepository>

  beforeEach(async () => {
    const mockRepository = {
      findById: jest.fn(),
    }

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FindTestByIdUseCase,
        {
          provide: TestRepository,
          useValue: mockRepository,
        },
      ],
    }).compile()

    sut = module.get<FindTestByIdUseCase>(FindTestByIdUseCase)
    repository = module.get(TestRepository)
  })

  it('should be defined', () => {
    expect(sut).toBeDefined()
  })

  it('should find a test by id', async () => {
    const entity = new TestEntity(TestDataBuilder())

    repository.findById.mockResolvedValue(entity)

    const result = await sut.execute(1)
    expect(repository.findById).toHaveBeenCalled()
    expect(result).toEqual(entity)
  })

  it('should throw NotFoundException if test does not exist', async () => {
    repository.findById.mockResolvedValue(null)

    await expect(sut.execute(1)).rejects.toThrow(NotFoundException)

    expect(repository.findById).toHaveBeenCalled()
  })
})
