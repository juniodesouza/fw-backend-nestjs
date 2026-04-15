import { ApiProperty } from '@nestjs/swagger'
import { Expose } from 'class-transformer'

export abstract class ResponseDto {
  @Expose()
  @ApiProperty()
  id: number

  @Expose()
  @ApiProperty()
  createdAt: Date

  @Expose()
  @ApiProperty()
  updatedAt: Date
}
