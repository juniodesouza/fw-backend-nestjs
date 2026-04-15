import { Global, Logger, Module } from '@nestjs/common'
import {
  PrismaService,
  ReplicaPrismaService,
} from './infrastructure/database/prisma/prisma.service'
import { PrismaClient } from '@prisma/client'
import { ConfigService } from '@nestjs/config'

@Global()
@Module({
  providers: [
    {
      provide: PrismaService,
      useFactory: (configService: ConfigService) => {
        const logger = new Logger('Database Primary')

        const databaseLogs =
          configService.get<string>('DATABASE_LOGS') === 'TRUE'

        const primaryClient = new PrismaService({
          log: databaseLogs
            ? [{ level: 'query', emit: 'event' }, 'info', 'warn', 'error']
            : [{ level: 'error', emit: 'event' }],
        })

        primaryClient.$on('error', event => logger.error(event))

        if (databaseLogs) {
          primaryClient.$on('query', event => logger.log(event))
        }

        return primaryClient
      },
      inject: [ConfigService],
    },
    {
      provide: ReplicaPrismaService,
      useFactory: (configService: ConfigService) => {
        const logger = new Logger('Database Replica')

        const databaseLogs =
          configService.get<string>('DATABASE_LOGS') === 'TRUE'

        const replicaClient = new PrismaClient({
          datasourceUrl: configService.get<string>('DATABASE_URL_REPLICA'),
          log: databaseLogs
            ? [{ level: 'query', emit: 'event' }, 'info', 'warn', 'error']
            : [{ level: 'error', emit: 'event' }],
        })

        replicaClient.$on('error', event => logger.error(event))

        if (databaseLogs) {
          replicaClient.$on('query', event => logger.log(event))
        }

        return replicaClient
      },
      inject: [ConfigService],
    },
  ],
  exports: [PrismaService, ReplicaPrismaService],
})
export class PrismaModule {}
