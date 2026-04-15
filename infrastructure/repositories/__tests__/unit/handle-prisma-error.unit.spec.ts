import {
  BadRequestException,
  ConflictException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common'
import { PrismaClientKnownRequestError } from '@prisma/client/runtime/library'
import { handlePrismaError } from '../../handle-prisma-error'

function createPrismaError(
  code: string,
  meta?: any,
): PrismaClientKnownRequestError {
  return new PrismaClientKnownRequestError('Mocked Prisma error', {
    clientVersion: '4.0.0',
    code,
    meta,
  })
}

describe('handlePrismaError', () => {
  it('should throw ConflictException for P2002 (unique constraint)', () => {
    const error = createPrismaError('P2002', { target: ['email'] })

    expect(() => handlePrismaError(error)).toThrow(ConflictException)
    expect(() => handlePrismaError(error)).toThrow(
      /Unique constraint failed on field\(s\): email/,
    )
  })

  it('should fallback to generic message if target is not array (P2002)', () => {
    const error = createPrismaError('P2002', { target: 'email' })

    expect(() => handlePrismaError(error)).toThrow(ConflictException)
    expect(() => handlePrismaError(error)).toThrow(
      'Unique constraint violation',
    )
  })

  it('should throw NotFoundException for P2025 (record not found)', () => {
    const error = createPrismaError('P2025')

    expect(() => handlePrismaError(error)).toThrow(NotFoundException)
    expect(() => handlePrismaError(error)).toThrow('Entity not found')
  })

  it('should throw BadRequestException for P2003 (foreign key) - field_name', () => {
    const error = createPrismaError('P2003', {
      field_name: 'teste_ref_id_fkey (index)',
    })

    expect(() => handlePrismaError(error)).toThrow(BadRequestException)
    expect(() => handlePrismaError(error)).toThrow(
      /teste_ref_id_fkey \(index\)/,
    )
  })

  it('should throw BadRequestException for P2003 (foreign key)', () => {
    const error = createPrismaError('P2003')

    expect(() => handlePrismaError(error)).toThrow(BadRequestException)
    expect(() => handlePrismaError(error)).toThrow(
      'Foreign key constraint failed',
    )
  })

  it('should throw BadRequestException for P2000 (value too long)', () => {
    const error = createPrismaError('P2000')

    expect(() => handlePrismaError(error)).toThrow(BadRequestException)
    expect(() => handlePrismaError(error)).toThrow('Value too long for field')
  })

  it('should throw NotFoundException for P2001 (record not found with where)', () => {
    const error = createPrismaError('P2001')

    expect(() => handlePrismaError(error)).toThrow(NotFoundException)
    expect(() => handlePrismaError(error)).toThrow(
      'Record not found with the specified condition',
    )
  })

  it('should throw InternalServerErrorException for unknown Prisma error code', () => {
    const error = createPrismaError('UNKNOWN')

    expect(() => handlePrismaError(error)).toThrow(InternalServerErrorException)
    expect(() => handlePrismaError(error)).toThrow(
      /Prisma error: Mocked Prisma error/,
    )
  })

  it('should rethrow non-Prisma errors', () => {
    const genericError = new Error('Generic failure')

    expect(() => handlePrismaError(genericError)).toThrow(Error)
    expect(() => handlePrismaError(genericError)).toThrow('Generic failure')
  })
})
