import { Test, TestingModule } from '@nestjs/testing'
import { Injectable, NotFoundException } from '@nestjs/common'
import { DeleteUseCase } from '../../delete.usecase'
import { TestRepository } from '../../../../domain/repositories/test.repository'
import { TestEntity } from '../../../../domain/entities/test.entity'
import { TestDataBuilder } from '../../../../domain/entities/__tests__/helpers/test-data-builder'

@Injectable()
export class DeleteTestUseCase extends DeleteUseCase<
  TestEntity,
  TestRepository
> {
  constructor(repository: TestRepository) {
    super(repository)
  }
}

describe('DeleteUseCase unit tests', () => {
  let sut: DeleteTestUseCase
  let repository: jest.Mocked<TestRepository>

  beforeEach(async () => {
    const mockRepository = {
      count: jest.fn(),
      delete: jest.fn(),
    }

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DeleteTestUseCase,
        {
          provide: TestRepository,
          useValue: mockRepository,
        },
      ],
    }).compile()

    sut = module.get<DeleteTestUseCase>(DeleteTestUseCase)
    repository = module.get(TestRepository)
  })

  it('should be defined', () => {
    expect(sut).toBeDefined()
  })

  it('should delete a test successfully', async () => {
    const entity = new TestEntity(TestDataBuilder())

    repository.count.mockResolvedValue(1)
    repository.delete.mockResolvedValue()

    const result = await sut.execute(1)

    expect(repository.count).toHaveBeenCalledWith({ id: 1 })
    expect(repository.delete).toHaveBeenCalledWith(1)
  })

  it('should throw NotFoundException if test does not exist', async () => {
    repository.count.mockResolvedValue(0)

    await expect(sut.execute(1)).rejects.toThrow(NotFoundException)

    expect(repository.count).toHaveBeenCalledWith({ id: 1 })
    expect(repository.delete).not.toHaveBeenCalled()
  })
})
