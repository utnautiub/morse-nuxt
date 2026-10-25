export type PracticePlanSource = 'user' | 'ai'
export type PracticePlanKind = 'reflex' | 'adaptive' | 'learn' | 'speed' | 'farnsworth' | 'koch'

export interface PracticePlanStep {
  id: string
  title: string
  minutes: number
  kind: PracticePlanKind
  goal: string
  focusCharacters: string[]
  waterfall?: boolean
}

export interface PracticePlan {
  id: string
  title: string
  description: string
  source: PracticePlanSource
  steps: PracticePlanStep[]
  createdAt: number
  updatedAt: number
}

export type PracticePlanInput = Omit<PracticePlan, 'id' | 'createdAt' | 'updatedAt'>
