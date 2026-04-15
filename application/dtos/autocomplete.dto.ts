import { IsString, IsOptional } from 'class-validator'
import { Expose } from 'class-transformer'
import { ApiPropertyOptional } from '@nestjs/swagger'

export class AutocompleteDto {
  @IsOptional()
  @ApiPropertyOptional()
  @IsString()
  @Expose()
  search?: string
}
