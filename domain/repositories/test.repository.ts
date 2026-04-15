import { Repository } from './repository'
import { TestEntity } from '../entities/test.entity'

export abstract class TestRepository extends Repository<TestEntity> {}
