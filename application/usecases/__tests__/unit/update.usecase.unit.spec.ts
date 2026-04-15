import { Test, TestingModule } from '@nestjs/testing'
import { Injectable, NotFoundException } from '@nestjs/common'
import { TestEntity } from '../../../../domain/entities/test.entity'
import { TestDataBuilder } from '../../../../domain/entities/__tests__/helpers/test-data-builder'
import { UpdateUseCase } from '../../update.usecase'
import { TestRepository } from '../../../../domain/repositories/test.repository'

@Injectable()
export class UpdateTestUseCase extends UpdateUseCase<
  TestEntity,
  TestRepository
> {
  constructor(repository: TestRepository) {
    super(repository)
  }
}

describe('UpdateUseCase unit tests', () => {
  let sut: UpdateTestUseCase
  let repository: jest.Mocked<TestRepository>

  beforeEach(async () => {
    const mockRepository = {
      count: jest.fn(),
      findById: jest.fn(),
      update: jest.fn(),
    }

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UpdateTestUseCase,
        {
          provide: TestRepository,
          useValue: mockRepository,
        },
      ],
    }).compile()

    sut = module.get<UpdateTestUseCase>(UpdateTestUseCase)
    repository = module.get(TestRepository)
  })

  it('should be defined', () => {
    expect(sut).toBeDefined()
  })

  it('should update a test successfully', async () => {
    const entity = new TestEntity(TestDataBuilder())
    const updatedData = { name: 'Updated Name' }
    const updatedEntity = new TestEntity({ ...entity, ...updatedData })

    repository.findById.mockResolvedValue(updatedEntity)
    repository.update.mockResolvedValue(updatedEntity)

    const result = await sut.execute({ id: 1, data: updatedData })

    expect(repository.update).toHaveBeenCalledWith(
      expect.objectContaining({
        props: expect.objectContaining(updatedData),
      }),
    )
    expect(repository.findById).toHaveBeenCalledWith(updatedEntity.props.id)
    expect(result).toEqual(updatedEntity)
  })

  it('should throw NotFoundException if test does not exist', async () => {
    const updatedData = { name: 'Updated Name' }

    repository.findById.mockResolvedValue(null)

    await expect(sut.execute({ id: 1, data: updatedData })).rejects.toThrow(
      NotFoundException,
    )

    expect(repository.findById).toHaveBeenCalled()
    expect(repository.update).not.toHaveBeenCalled()
  })
})
