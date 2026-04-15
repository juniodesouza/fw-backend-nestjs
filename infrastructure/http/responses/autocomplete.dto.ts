import { ApiProperty } from '@nestjs/swagger'
import { Expose } from 'class-transformer'

export class AutocompleteResponseDto {
  @Expose()
  @ApiProperty()
  id: number

  @Expose()
  @ApiProperty()
  label: string
}
