import { ApiProperty } from '@nestjs/swagger'
import { Expose } from 'class-transformer'

export class AutocompleteResponseDto {
  @Expose()
  @ApiProperty({ oneOf: [{ type: 'number' }, { type: 'string' }] })
  id: number | string

  @Expose()
  @ApiProperty()
  label: string
}
