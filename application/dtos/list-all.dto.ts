import {
  IsNumber,
  IsOptional,
  IsString,
  IsIn,
  Min,
  IsObject,
  IsArray,
} from 'class-validator'
import { Transform, Type } from 'class-transformer'
import { ApiPropertyOptional } from '@nestjs/swagger'

export class ListAllDto {
  @IsOptional()
  @ApiPropertyOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number

  @IsOptional()
  @ApiPropertyOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  size?: number

  @IsOptional()
  @ApiPropertyOptional()
  @IsString()
  sort?: string | string[]

  @IsOptional()
  @ApiPropertyOptional()
  @IsIn(['asc', 'desc'])
  order?: 'asc' | 'desc'

  @IsOptional()
  @ApiPropertyOptional()
  @IsObject()
  @Transform(({ value }) => {
    if (!value || value === '') {
      return {}
    }
    try {
      return JSON.parse(value)
    } catch (e) {
      return {}
    }
  })
  filters?: Record<string, any>

  @IsOptional()
  @ApiPropertyOptional()
  @IsString()
  search?: string

  @IsOptional()
  @ApiPropertyOptional({
    type: String,
    example: 'name,email',
  })
  @Transform(({ value }) => String(value).split(','))
  @IsArray()
  @IsString({ each: true })
  searchFields?: string[]
}
