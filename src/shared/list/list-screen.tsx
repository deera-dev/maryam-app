import { ListFrame, type ListFrameProps } from './list-frame'
import { useListChoices } from './use-list-choices'

type ListScreenProps<
  Row extends { id: string },
  Sort extends string,
  FilterId extends string,
> = Omit<ListFrameProps<Row, Sort, FilterId>, 'choices'> & { screen: string }

export function ListScreen<
  Row extends { id: string },
  Sort extends string,
  FilterId extends string,
>({ screen, ...list }: ListScreenProps<Row, Sort, FilterId>) {
  const choices = useListChoices({
    screen,
    sorts: Object.keys(list.sorts) as Sort[],
    filters: list.filters,
  })
  return <ListFrame {...list} choices={choices} />
}
