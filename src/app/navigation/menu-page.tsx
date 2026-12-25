import { useState } from 'react'
import { useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { ScreenHeader } from '@/shared/screen-header'
import { FormField } from '@/shared/ui/form-field'
import { TaskList } from './task-list'
import { menuGroups } from './tasks'

export function MenuPage() {
  const { brand } = useCurrentStaff()
  const [wanted, setWanted] = useState('')
  const words = wanted.trim().toLowerCase()
  const groups = menuGroups(brand)
    .map(({ group, tasks }) => ({
      group,
      tasks: tasks.filter((task) => messages.task[task].toLowerCase().includes(words)),
    }))
    .filter(({ tasks }) => tasks.length > 0)

  return (
    <div className="flex flex-col gap-5 pb-6">
      <ScreenHeader title={messages.nav.menu} />
      <FormField
        label={messages.menu.search}
        type="search"
        value={wanted}
        onChange={(event) => setWanted(event.target.value)}
      />
      {groups.length > 0 ? (
        <div className="panel p-3">
          <TaskList groups={groups} />
        </div>
      ) : (
        <p className="text-muted-foreground">{messages.menu.nothing}</p>
      )}
    </div>
  )
}
