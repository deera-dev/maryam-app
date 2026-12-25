import { officeShapes } from './office-shapes'
import { workshopShapes } from './workshop-shapes'

export type Shape = { body: string[]; marks?: string[]; lines?: string[] }

export const shapes = { ...workshopShapes, ...officeShapes }

export type IconName = keyof typeof shapes
