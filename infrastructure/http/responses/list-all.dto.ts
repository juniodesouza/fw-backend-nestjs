export abstract class ListAllResponseDto<TResponseDto> {
  page: number
  size: number
  total: number
  totalPages: number
  data: TResponseDto[]
}
