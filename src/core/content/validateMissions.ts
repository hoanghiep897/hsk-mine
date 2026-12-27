import { reachable, stepsToEnd } from '../practice/missions'
import type { Call, Mission } from './schema'
import { findDuplicates, type Issue } from './validate'

function validateMission(mission: Mission, known: ReadonlySet<string>): Issue[] {
  const error = (message: string): Issue => ({ level: 'error', where: `missions/${mission.id}`, message })
  const { steps, ends } = mission
  const ids = [...steps, ...ends].map(({ id }) => id)
  const choices = steps.flatMap((step) => step.choices)
  const lines = [...steps, ...ends].flatMap(({ them }) => them ?? [])
  const reached = reachable(mission, steps[0].id)
  return [
    ...findDuplicates(ids).map((id) => error(`mã "${id}" dùng hai lần`)),
    ...[...lines, ...choices.map(({ say }) => say)].filter((id) => !known.has(id)).map((id) => error(`câu "${id}" không tồn tại`)),
    ...choices.filter(({ to }) => !ids.includes(to)).map(({ to }) => error(`"${to}" không phải lượt hay kết cục nào`)),
    ...ids.filter((id) => !reached.includes(id)).map((id) => error(`không có đường nào tới "${id}"`)),
    ...steps.filter(({ id }) => stepsToEnd(mission, id) === Infinity).map(({ id }) => error(`từ "${id}" không ra được kết cục`)),
    ...steps.filter(({ note, them }) => !note && !them).map(({ id }) => error(`lượt "${id}" không có lời kể lẫn lời thoại`)),
    ...steps.flatMap(({ id, choices: own }) =>
      findDuplicates(own.map(({ say }) => say)).map((say) => error(`lượt "${id}" có hai lựa chọn cùng câu "${say}"`)),
    ),
  ]
}

export function validateMissions(missions: readonly Mission[], lineIds: readonly string[]): Issue[] {
  const known = new Set(lineIds)
  return [
    ...missions.flatMap((mission) => validateMission(mission, known)),
    ...findDuplicates(missions.map(({ id }) => id)).map((id): Issue => ({ level: 'error', where: `missions/${id}`, message: 'mã bị trùng' })),
  ]
}

export function validateCalls(calls: readonly Call[], lineIds: readonly string[]): Issue[] {
  const known = new Set(lineIds)
  const unknown = calls.flatMap(({ id, turns }) =>
    turns
      .flatMap(({ them, say }) => [them, say])
      .filter((line) => !known.has(line))
      .map((line): Issue => ({ level: 'error', where: `calls/${id}`, message: `câu "${line}" không tồn tại` })),
  )
  return [
    ...unknown,
    ...findDuplicates(calls.map(({ id }) => id)).map((id): Issue => ({ level: 'error', where: `calls/${id}`, message: 'mã bị trùng' })),
  ]
}
