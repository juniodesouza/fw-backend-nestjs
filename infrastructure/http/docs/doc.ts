import { applyDecorators, HttpCode, HttpStatus } from '@nestjs/common'
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiQuery,
  ApiResponse,
  ApiTags,
  ApiUnauthorizedResponse,
  ApiUnprocessableEntityResponse,
  getSchemaPath,
} from '@nestjs/swagger'
import { AutocompleteResponseDto } from '../responses/autocomplete.dto'

/**
 * @param tags - Tags to be used in the controller
 */
export function ControllerDocs(...tags: string[]) {
  return applyDecorators(ApiTags(...tags))
}

export const UnauthorizedResponse = ApiUnauthorizedResponse({
  description: 'Unauthorized',
  schema: {
    example: {
      message: 'Unauthorized',
      error: 'Unauthorized',
      statusCode: HttpStatus.UNAUTHORIZED,
    },
  },
})

export const ForbiddenResponse = ApiForbiddenResponse({
  description: 'Forbidden',
  schema: {
    example: {
      message: 'Not allowed to perform this action.',
      error: 'Forbidden',
      statusCode: HttpStatus.FORBIDDEN,
      code: 'PERMISSION_DENIED',
    },
  },
})

export const UnprocessableResponse = ApiUnprocessableEntityResponse({
  description: 'Unprocessable Entity',
  schema: {
    example: {
      statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
      message: [],
      error: 'Unprocessable Entity',
    },
  },
})

/**
 * @param ResponseDto - Response DTO class
 */
export function CreateDoc<T>(ResponseDto: new () => T) {
  return applyDecorators(
    ApiBearerAuth(),
    ApiResponse({
      status: HttpStatus.CREATED,
      description: 'Item created',
      type: ResponseDto,
    }),
    UnprocessableResponse,
    UnauthorizedResponse,
    ForbiddenResponse,
  )
}

/**
 * @param ResponseDto - Response DTO class
 */
export function FindByIdDoc<T>(ResponseDto: new () => T) {
  return applyDecorators(
    ApiBearerAuth(),
    ApiResponse({
      status: HttpStatus.OK,
      description: 'Item found',
      type: ResponseDto,
    }),
    ApiResponse({
      status: HttpStatus.NOT_FOUND,
      description: 'Item not found',
    }),
    UnauthorizedResponse,
    ForbiddenResponse,
  )
}

/**
 * @param ResponseDto - Response DTO class
 */
export function ListAsArrayDoc<T>(ResponseDto: new () => T) {
  return applyDecorators(
    ApiBearerAuth(),
    ApiResponse({
      status: HttpStatus.OK,
      description: 'Items retrieved (no pagination)',
      type: ResponseDto,
      isArray: true,
    }),
    UnauthorizedResponse,
    ForbiddenResponse,
  )
}

/**
 * @param ResponseDto - Response DTO class
 */
export function ListAllDoc<T>(ResponseDto: new () => T) {
  return applyDecorators(
    ApiBearerAuth(),
    ApiResponse({
      status: HttpStatus.OK,
      description: 'Itens retrieved',
      schema: {
        type: 'object',
        properties: {
          page: {
            type: 'number',
          },
          size: {
            type: 'number',
          },
          total: {
            type: 'number',
          },
          totalPages: {
            type: 'number',
          },
          data: {
            type: 'array',
            items: { $ref: getSchemaPath(ResponseDto) },
          },
        },
      },
    }),
    UnauthorizedResponse,
    ForbiddenResponse,
  )
}

/**
 * @param ResponseDto - Response DTO class
 */
export function UpdateDoc<T>(ResponseDto: new () => T) {
  return applyDecorators(
    ApiBearerAuth(),
    ApiResponse({
      status: HttpStatus.OK,
      description: 'Item updated',
      type: ResponseDto,
    }),
    UnprocessableResponse,
    UnauthorizedResponse,
    ForbiddenResponse,
  )
}

export function DeleteDoc() {
  return applyDecorators(
    ApiBearerAuth(),
    HttpCode(HttpStatus.NO_CONTENT),
    ApiResponse({
      status: HttpStatus.NO_CONTENT,
      description: 'Item deleted',
    }),
    ApiResponse({
      status: HttpStatus.NOT_FOUND,
      description: 'Item not found',
    }),
    UnauthorizedResponse,
    ForbiddenResponse,
  )
}

/**
 *
 * @param ResponseDto - Response DTO class
 * @returns
 */
export function AutocompleteDoc<
  T extends AutocompleteResponseDto = AutocompleteResponseDto,
>(ResponseDto?: new () => T) {
  const Dto = ResponseDto ?? (AutocompleteResponseDto as new () => T)
  return applyDecorators(
    ApiBearerAuth(),
    ApiQuery({
      name: 'search',
      required: true,
      type: String,
      description: 'Search term for autocomplete',
    }),
    ApiResponse({
      status: HttpStatus.OK,
      description: 'Autocomplete data retrieved',
      type: Dto,
      isArray: true,
    }),
    UnauthorizedResponse,
    ForbiddenResponse,
  )
}
