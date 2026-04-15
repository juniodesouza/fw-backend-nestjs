import { TestEntity } from '../../domain/entities/test.entity'
import { TestRepository } from '../../domain/repositories/test.repository'
import {
  PrismaService,
  ReplicaPrismaService,
} from '../database/prisma/prisma.service'
import { PrismaRepository } from './prisma.repository'
import { Injectable } from '@nestjs/common'

@Injectable()
export class TestPrismaRepository
  extends PrismaRepository<TestEntity>
  implements TestRepository
{
  constructor(
    private readonly prisma: PrismaService,
    private readonly replicaPrisma: ReplicaPrismaService,
  ) {
    super(TestEntity, prisma.test, replicaPrisma.test, {})
  }
}
