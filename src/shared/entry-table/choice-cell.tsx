import { type KeyboardEvent, useId, useRef, useState } from 'react'
import { messages } from '@/shared/messages'
import { CellFrame, cellInputClasses } from './cell-frame'
import { ChoiceList } from './choice-list'
import type { Choice } from './directory'
import type { ChoiceColumn } from './entry-column'
import type { CellProps } from './entry-line'
import { focusNextEmpty, moveBetweenCells } from './move-between-cells'

type ChoiceCellProps = CellProps<ChoiceColumn> & { onChoose: (choice: Choice) => void }

export function ChoiceCell(props: ChoiceCellProps) {
  const { column, row, name, onType, onChoose, onPaste } = props
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  const [isOpen, setOpen] = useState(false)
  const [isTyping, setTyping] = useState(false)
  const [active, setActive] = useState(-1)
  const problem = isTyping ? undefined : props.problem
  const text = row[column.id] ?? ''
  const directory = column.directory(row)
  const detail = column.detail?.(row)
  const found = isOpen ? (directory?.search(text) ?? []) : []
  const shown = found.length === 1 && found[0]?.label === text ? [] : found

  function open() {
    setOpen(true)
    setActive(-1)
  }

  function close() {
    setOpen(false)
    setTyping(false)
  }

  function choose(choice: Choice) {
    close()
    onType(choice.label)
    onChoose(choice)
    focusNextEmpty(input.current?.closest('tr'))
  }

  function leave() {
    close()
    const known = directory?.find(text)
    if (known && known.label !== text) onType(known.label)
  }

  function press(event: KeyboardEvent<HTMLInputElement>) {
    const { key } = event
    if (key === 'Enter') setTyping(false)
    if (shown.length === 0 || event.ctrlKey || event.metaKey) {
      return moveBetweenCells(event)
    }
    if (key === 'Enter') event.stopPropagation()
    if (key === 'ArrowDown' || key === 'ArrowUp') {
      event.preventDefault()
      const step = key === 'ArrowDown' ? 1 : -1
      setActive((active + step + shown.length) % shown.length)
    }
    if (key === 'Escape') setOpen(false)
    if (key === 'Enter' || (key === 'Tab' && active >= 0)) {
      if (key === 'Enter') event.preventDefault()
      const choice = shown[active] ?? (shown.length === 1 ? shown[0] : undefined)
      if (choice) choose(choice)
      else if (key === 'Enter') setOpen(false)
    }
  }

  return (
    <CellFrame
      {...props.position}
      label={column.label}
      isWide={!column.isHalf}
      width={column.isShort ? 'xl:min-w-24' : undefined}
      problem={problem}
      noteId={`${id}-note`}
      list={
        <ChoiceList
          id={id}
          label={column.label}
          choices={shown}
          active={active}
          onChoose={choose}
        />
      }
    >
      <input
        ref={input}
        role="combobox"
        className={cellInputClasses}
        aria-label={name}
        aria-expanded={shown.length > 0}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${id}-${active}` : undefined}
        aria-invalid={problem !== undefined}
        aria-describedby={
          [detail && `${id}-detail`, problem && `${id}-note`].filter(Boolean).join(' ') ||
          undefined
        }
        data-column={column.id}
        data-typing={isTyping || undefined}
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        placeholder={
          props.isNew && props.position.isFirst ? messages.entryTable.newRow : ''
        }
        value={text}
        onFocus={open}
        onBlur={leave}
        onChange={({ target }) => {
          open()
          setTyping(true)
          onType(target.value)
        }}
        onPaste={onPaste}
        onKeyDown={press}
      />
      {detail ? (
        <p
          id={`${id}-detail`}
          className="pb-2 text-muted-foreground leading-snug xl:px-3"
        >
          {detail}
        </p>
      ) : null}
    </CellFrame>
  )
}
