import {
  BadRequestException,
  ConflictException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common'

/**
 * Handles common Prisma errors and maps them to appropriate HTTP exceptions.
 *
 * @param error The error thrown by a Prisma operation.
 * @throws Mapped NestJS HTTP exceptions or rethrows the original error if not Prisma-related.
 */
export function handlePrismaError(error: any): Error {
  if (error?.code && error?.name === 'PrismaClientKnownRequestError') {
    switch (error.code) {
      case 'P2002':
        if (Array.isArray(error.meta?.target)) {
          throw new ConflictException({
            message: `Unique constraint failed on field(s): ${error.meta.target.join(', ')}`,
            code: 'UNIQUE_CONSTRAINT_VIOLATION',
          })
        }
        throw new ConflictException({
          message: 'Unique constraint violation',
          code: 'UNIQUE_CONSTRAINT_VIOLATION',
        })

      case 'P2025':
        throw new NotFoundException({
          message: 'Entity not found',
          code: 'ENTITY_NOT_FOUND',
        })

      case 'P2003':
        if (error.meta?.field_name) {
          throw new BadRequestException({
            message: `Foreign key constraint failed: ${error.meta.field_name}`,
            code: 'FOREIGN_KEY_CONSTRAINT_FAILED',
          })
        }
        throw new BadRequestException({
          message: 'Foreign key constraint failed',
          code: 'FOREIGN_KEY_CONSTRAINT_FAILED',
        })

      case 'P2000':
        throw new BadRequestException({
          message: 'Value too long for field',
          code: 'VALUE_TOO_LONG_FOR_FIELD',
        })

      case 'P2001':
        throw new NotFoundException({
          message: 'Record not found with the specified condition',
          code: 'RECORD_NOT_FOUND_WITH_THE_SPECIFIED_CONDITION',
        })

      default:
        throw new InternalServerErrorException({
          message: `Prisma error: ${error.message}`,
          code: 'PRISMA_ERROR',
        })
    }
  }

  throw error
}
