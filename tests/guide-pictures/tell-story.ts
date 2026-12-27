import { readFileSync } from 'node:fs'
import { runSqlFile } from '../run-sql'

const chapters = ['people', 'work', 'shop']

export default function tellStory() {
  for (const chapter of chapters) {
    runSqlFile(readFileSync(`tests/guide-pictures/story-${chapter}.sql`, 'utf8'))
  }
}
