export type EntityProps = {
  readonly id?: number
  createdAt?: Date
  updatedAt?: Date
}

export abstract class Entity<
  T extends EntityProps,
  R extends Record<string, Entity<any, any>> = Record<string, Entity<any, any>>,
> {
  props: T
  relations?: R

  constructor(props: T) {
    props.createdAt = props.createdAt || new Date()
    props.updatedAt = props.updatedAt || new Date()
    this.props = props
  }
}
