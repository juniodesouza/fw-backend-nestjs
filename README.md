# fw — Framework compartilhado

Camada técnica reutilizada pelas features do backend. Contém blocos genéricos (entidade base, repositório, casos de uso CRUD, Prisma, presenters, helpers de Swagger). Não contém regra de negócio.

## Fluxo de alteração

`fw` é um submódulo git (`src/fw` → `nestjs-framework-core`). Toda alteração no fw segue estes passos:

1. Atualizar o fw para a versão mais recente, a partir da raiz do backend:

```bash
npm run fw:update
```

2. Realizar as modificações em `src/fw`.

3. Commitar dentro do submódulo (`src/fw`), não no repositório do backend.

4. Enviar o commit para a branch `main` do submódulo:

```bash
git push origin HEAD:main
```

## Estrutura

```
fw/
├── prisma.module.ts                       # PrismaService e ReplicaPrismaService (global)
├── application/
│   ├── dtos/
│   │   ├── list-all.dto.ts                # query de listagem paginada
│   │   └── autocomplete.dto.ts            # query de autocomplete (search)
│   └── usecases/
│       ├── use-case.ts                    # interface UseCase<Input, Output>
│       ├── create.usecase.ts
│       ├── find-by-id.usecase.ts
│       ├── list-all.usecase.ts
│       ├── update.usecase.ts
│       └── delete.usecase.ts
├── domain/
│   ├── entities/entity.ts                 # classe base Entity<T>
│   └── repositories/repository.ts         # porta Repository<T> (contrato de persistência)
└── infrastructure/
    ├── database/prisma/
    │   ├── prisma.service.ts              # PrismaService (primário) e ReplicaPrismaService
    │   └── prisma.service.factory.ts
    ├── repositories/
    │   ├── prisma.repository.ts           # PrismaRepository<T>: implementação genérica da porta
    │   └── handle-prisma-error.ts         # erro do Prisma -> exceção HTTP
    └── http/
        ├── docs/
        │   ├── doc.ts                     # decorators de Swagger por operação
        │   └── swagger.ts                 # setupSwagger(app)
        ├── presenters/presenter.ts        # Presenter.toResponse / toResponseList
        └── responses/
            ├── response.dto.ts            # ResponseDto (id, createdAt, updatedAt)
            ├── list-all.dto.ts            # ListAllResponseDto<T>
            └── autocomplete.dto.ts        # AutocompleteResponseDto (id, label)
```

Testes ficam ao lado do código, em `__tests__/unit` e `__tests__/integration`.

## Domínio

### `Entity<T>`

Base de toda entidade. Recebe `props` e preenche `createdAt` / `updatedAt` com `new Date()` quando ausentes.

```typescript
export type ShippingMethodEntityProps = EntityProps & { name: string }

export class ShippingMethodEntity extends Entity<ShippingMethodEntityProps> {}
```

- `props.id` é opcional (`EntityProps.id?: number`).
- `relations` guarda entidades relacionadas carregadas via `include`.

### `Repository<T>`

Porta abstrata. A feature declara um repositório abstrato que estende esta classe, e a implementação Prisma fica em `infrastructure`.

| Método                                             | Uso                                                       |
| -------------------------------------------------- | --------------------------------------------------------- |
| `create(entity)`                                   | Persiste nova entidade                                    |
| `findById(id, filters?, options?)`                 | Busca por id ou `null`                                    |
| `findAll(options, filters?)`                       | Lista paginada com `{ data, total }`                      |
| `update(entity)`                                   | Atualiza pelo `props.id`                                  |
| `delete(id)`                                       | Remove por id                                             |
| `count(filters?, options?)`                        | Conta registros                                           |
| `findForAutocomplete(query, options?)`             | Busca para autocomplete (até 10 itens)                    |
| `findInIds(ids, options?)`                         | Busca por lista de ids                                    |
| `find({ where, ... })` / `findOne({ where, ... })` | Consulta livre no formato Prisma                          |
| `getEntityType()`                                  | Retorna a classe da entidade (usada pelo `CreateUseCase`) |

`options.replica: true` direciona leituras para o banco réplica.

## Casos de uso

Classes abstratas genéricas. A feature estende e informa a entidade e o repositório:

```typescript
@Injectable()
export class CreateShippingMethodUseCase extends CreateUseCase<
  ShippingMethodEntity,
  ShippingMethodRepository
> {
  constructor(repository: ShippingMethodRepository) {
    super(repository)
  }
}
```

| Use case          | Entrada                     | Comportamento                                                                  | Erro                |
| ----------------- | --------------------------- | ------------------------------------------------------------------------------ | ------------------- |
| `CreateUseCase`   | `props`                     | Cria a entidade, relê por id e emite `entity.created`                          | —                   |
| `FindByIdUseCase` | `id, filters?, options?`    | Retorna a entidade                                                             | `NotFoundException` |
| `ListAllUseCase`  | `ListAllDto` + `filters?`   | Retorna `{ page, size, total, totalPages, data }`                              | —                   |
| `UpdateUseCase`   | `{ id, data }` + `filters?` | Faz merge de `data`, persiste, relê e emite `entity.updated` (com `oldEntity`) | `NotFoundException` |
| `DeleteUseCase`   | `id` + `filters?`           | Confirma existência, remove e emite `entity.deleted`                           | `NotFoundException` |

Eventos são emitidos com `EventEmitter2` (`@nestjs/event-emitter`), registrado em `app.module.ts` via `EventEmitterModule.forRoot()`.

Defaults de `ListAllUseCase`: `page = 1`, `size = 15`, `sort = 'id'`, `order = 'desc'`.

### `ListAllDto` (query string)

| Parâmetro      | Tipo                       | Exemplo                       |
| -------------- | -------------------------- | ----------------------------- |
| `page`         | número ≥ 1                 | `page=2`                      |
| `size`         | número ≥ 1                 | `size=20`                     |
| `sort`         | string                     | `sort=name`                   |
| `order`        | `asc` \| `desc`            | `order=asc`                   |
| `search`       | string                     | `search=abc`                  |
| `searchFields` | lista separada por vírgula | `searchFields=name,email`     |
| `filters`      | JSON em string             | `filters={"status":"ACTIVE"}` |

`filters` inválido vira `{}` em vez de erro.

## Infraestrutura

### `PrismaRepository<T>`

Implementação genérica de `Repository<T>`. A feature estende e passa a entidade, o delegate do modelo primário, o delegate da réplica e as relações:

```typescript
@Injectable()
export class ShippingMethodPrismaRepository
  extends PrismaRepository<ShippingMethodEntity>
  implements ShippingMethodRepository
{
  constructor(
    private readonly prisma: PrismaService,
    private readonly replicaPrisma: ReplicaPrismaService,
  ) {
    super(ShippingMethodEntity, prisma.shippingMethod, replicaPrisma.shippingMethod, {})
  }
}
```

Comportamentos a conhecer:

- **Escrita** (`create`, `update`, `delete`) sempre usa o primário.
- **Leitura** usa a réplica só com `replica: true`.
- **Filtros** em `findAll`:
  - Valor array vira `{ in: [...] }`.
  - String no formato `%texto%` vira `contains` case-insensitive.
  - Chaves `AND`, `OR` e `NOT` passam direto.
- **Ordenação**: `sort` aceita string ou array. O `id desc` é sempre o último critério.
- **Busca textual** (`search` + `searchFields`): `OR` com `contains` case-insensitive.
- **`findForAutocomplete`**: `searchFields` padrão `['name']`, `take: 10`, ordenado pelo primeiro campo de busca.
- **BigInt** de campos de primeiro nível é convertido para `number` (`sanitizeBigInts`). Campos aninhados não passam por essa conversão.

### `handlePrismaError`

Chamado no `catch` de cada operação. Converte erros conhecidos do Prisma em exceções HTTP com `code`:

| Código Prisma | HTTP | `code`                                          |
| ------------- | ---- | ----------------------------------------------- |
| `P2002`       | 409  | `UNIQUE_CONSTRAINT_VIOLATION`                   |
| `P2025`       | 404  | `ENTITY_NOT_FOUND`                              |
| `P2001`       | 404  | `RECORD_NOT_FOUND_WITH_THE_SPECIFIED_CONDITION` |
| `P2003`       | 400  | `FOREIGN_KEY_CONSTRAINT_FAILED`                 |
| `P2000`       | 400  | `VALUE_TOO_LONG_FOR_FIELD`                      |
| outros        | 500  | `PRISMA_ERROR`                                  |

Erros que não são do Prisma são relançados sem alteração.

### Prisma

`PrismaModule` é global e exporta:

- `PrismaService`: cliente primário. Conecta no `onModuleInit`.
- `ReplicaPrismaService`: cliente da réplica, usando `DATABASE_URL_REPLICA`.

Logs de query ativam com `DATABASE_LOGS=TRUE`.

### Presenter

```typescript
Presenter.toResponse(ShippingMethodResponseDto, entity)
Presenter.toResponseList(ShippingMethodResponseDto, entities)
```

Usa `plainToInstance` sobre `entity.props` com `excludeExtraneousValues: true`. Por isso, todo campo exposto no DTO precisa de `@Expose()`.

### Respostas base

- `ResponseDto`: classe abstrata com `id`, `createdAt` e `updatedAt`. Os DTOs de resposta da feature estendem esta classe.
- `ListAllResponseDto<T>`: formato `{ page, size, total, totalPages, data }`.
- `AutocompleteResponseDto`: `{ id, label }`.

### Swagger

`setupSwagger(app)` monta a UI em `/docs`. É chamado em `main.ts` somente quando `APP_SWAGGER=TRUE`.

Decorators em `docs/doc.ts`, um por operação:

| Decorator                 | Operação                                      |
| ------------------------- | --------------------------------------------- |
| `ControllerDocs(...tags)` | Tags do controller                            |
| `CreateDoc(Dto)`          | `POST` (201, 422)                             |
| `FindByIdDoc(Dto)`        | `GET /:id` (200, 404)                         |
| `ListAllDoc(Dto)`         | `GET` paginado                                |
| `ListAsArrayDoc(Dto)`     | `GET` sem paginação                           |
| `UpdateDoc(Dto)`          | `PATCH /:id` (200, 422, 404 não documentado)  |
| `DeleteDoc()`             | `DELETE /:id` (204, 404)                      |
| `AutocompleteDoc()`       | `GET autocomplete/...` (`search` obrigatório) |

Todos incluem `Bearer` e as respostas `401` e `403`. `UnauthorizedResponse`, `ForbiddenResponse` e `UnprocessableResponse` também são exportados para uso avulso.

## Controller completo

```typescript
@ControllerDocs('ShippingMethods')
@Permission('shipping-methods')
@Controller('shipping-methods')
export class ShippingMethodController {
  // ...injeção dos use cases

  @ListAllDoc(ShippingMethodResponseDto)
  @Permission('view')
  @Get()
  async findAll(@Query() query?: ListAllDto) {
    const response = await this.listAllShippingMethodUseCase.execute(query)
    return {
      ...response,
      data: response.data.map(item => ShippingMethodPresenter.toHttp(item)),
    }
  }
}
```

## Regras de dependência

- `fw` não importa módulos de features. Features dependem de `fw`, nunca o contrário.
- DTOs de resposta específicos de uma feature ficam na própria feature (`infrastructure/http/responses/`).
- Use cases dependem das portas (`Repository<T>`), não das classes Prisma concretas.

## Para criar uma feature nova

Use o gerador: `npm run generate <Model>` (ou `npm run generate <Model> <Parent>`). Ele monta os arquivos seguindo os templates em `generate/template`.

## Testes

```bash
npm run test:unit   # use cases, presenter, handlePrismaError, entidades
npm run test:int    # PrismaRepository contra banco real
```
