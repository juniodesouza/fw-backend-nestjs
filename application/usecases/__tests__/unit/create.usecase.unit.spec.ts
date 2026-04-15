import { Test, TestingModule } from '@nestjs/testing'
import { TestEntity } from '../../../../domain/entities/test.entity'
import { CreateUseCase } from '../../create.usecase'
import { TestRepository } from '../../../../domain/repositories/test.repository'
import { TestDataBuilder } from '../../../../domain/entities/__tests__/helpers/test-data-builder'
import { Injectable } from '@nestjs/common'

@Injectable()
class CreateTestUseCase extends CreateUseCase<TestEntity, TestRepository> {
  constructor(repository: TestRepository) {
    super(repository)
  }
}

describe('CreateUseCase unit tests', () => {
  let sut: CreateTestUseCase
  let repository: jest.Mocked<TestRepository>

  beforeEach(async () => {
    const mockRepository = {
      create: jest.fn(),
      findById: jest.fn(),
      getEntityType: jest.fn().mockReturnValue(TestEntity),
    }

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CreateTestUseCase,
        {
          provide: TestRepository,
          useValue: mockRepository,
        },
      ],
    }).compile()

    sut = module.get<CreateTestUseCase>(CreateTestUseCase)
    repository = module.get(TestRepository)
  })

  it('should be defined', () => {
    expect(sut).toBeDefined()
  })

  it('should create a test and return the created test', async () => {
    const entity = new TestEntity(TestDataBuilder())

    repository.create.mockResolvedValue(entity)
    repository.findById.mockResolvedValue(entity)

    const result = await sut.execute(entity.props)

    expect(repository.create).toHaveBeenCalledWith(entity)
    expect(repository.findById).toHaveBeenCalledWith(entity.props.id)
    expect(result).toStrictEqual(entity)
  })
})
