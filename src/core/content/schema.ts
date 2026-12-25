import { z } from 'zod'

const idSchema = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'id chỉ gồm chữ thường không dấu, số và gạch nối')

const audioPathSchema = z
  .string()
  .regex(/^audio\/[\w/-]+\.(mp3|m4a)$/, 'đường dẫn phải có dạng audio/....mp3')
  .nullable()

const audioSchema = z.object({ normal: audioPathSchema, slow: audioPathSchema }).strict()

const reviewSchema = z.discriminatedUnion('status', [
  z.object({ status: z.literal('ok'), reason: z.null() }).strict(),
  z.object({ status: z.literal('can-kiem-tra'), reason: z.string().min(1) }).strict(),
])

const sandhiSchema = z
  .object({
    /** Vị trí âm tiết trong câu, tính từ 0. */
    index: z.number().int().nonnegative(),
    /** Cách đọc thật sau biến điệu. */
    spoken: z.string().min(1),
    rule: z.enum(['3-3', 'bu-4', 'yi-4', 'yi-123']),
  })
  .strict()

const hanvietSchema = z
  .object({ hanzi: z.string().min(1), reading: z.string().min(1), hint: z.string().min(1).optional() })
  .strict()

/** Phần chung của một câu nói: dùng cho câu trong bài và lời thoại. */
const utteranceSchema = z
  .object({
    id: idSchema,
    hanzi: z.string().min(1),
    pinyin: z.string().min(1),
    sandhi: z.array(sandhiSchema),
    meaning: z.string().min(1),
    audio: audioSchema,
    review: reviewSchema,
  })
  .strict()

const phraseSchema = utteranceSchema
  .extend({
    hanviet: z.array(hanvietSchema).min(1),
    topic: idSchema,
    stage: idSchema,
    note: z.string().min(1).nullable(),
  })
  .strict()

const roleSchema = z.object({ id: idSchema, name: z.string().min(1) }).strict()

const dialogueSchema = z
  .object({
    title: z.string().min(1),
    situation: z.string().min(1),
    roles: z.array(roleSchema).length(2),
    learnerRole: idSchema,
    lines: z.array(utteranceSchema.extend({ role: idSchema }).strict()).min(2),
  })
  .strict()

const introCardSchema = z
  .object({
    title: z.string().min(1),
    body: z.string().min(1),
    examples: z.array(
      z
        .object({
          hanzi: z.string().min(1),
          pinyin: z.string().min(1),
          sandhi: z.array(sandhiSchema),
          meaning: z.string().min(1),
          audio: audioSchema,
        })
        .strict(),
    ),
  })
  .strict()

export const lessonSchema = z
  .object({
    id: idSchema,
    stage: idSchema,
    order: z.number().int().positive(),
    title: z.string().min(1),
    goal: z.string().min(1),
    hasToneDrill: z.boolean(),
    intro: z.array(introCardSchema),
    phrases: z.array(phraseSchema).min(8).max(10),
    dialogue: dialogueSchema,
  })
  .strict()

export const stagesSchema = z
  .array(
    z
      .object({
        id: idSchema,
        title: z.string().min(1),
        summary: z.string().min(1),
        lessons: z.array(z.object({ id: idSchema, title: z.string().min(1) }).strict()).min(1),
      })
      .strict(),
  )
  .min(1)

const drillSoundSchema = z
  .object({
    id: idSchema,
    hanzi: z.string().min(1),
    pinyin: z.string().min(1),
    meaning: z.string().min(1),
    audio: audioSchema,
  })
  .strict()

export const toneDrillSchema = z
  .array(z.object({ id: idSchema, sounds: z.array(drillSoundSchema).length(4) }).strict())
  .min(1)

export const pairDrillSchema = z
  .array(
    z
      .object({
        id: idSchema,
        group: z.enum(['z / zh', 'c / ch', 's / sh', 'j / q / x']),
        tip: z.string().min(1),
        sounds: z.array(drillSoundSchema).min(2).max(3),
      })
      .strict(),
  )
  .min(1)

export type Lesson = z.infer<typeof lessonSchema>
export type Phrase = z.infer<typeof phraseSchema>
export type Utterance = z.infer<typeof utteranceSchema>
export type Dialogue = z.infer<typeof dialogueSchema>
export type DialogueLine = Dialogue['lines'][number]
export type IntroCard = z.infer<typeof introCardSchema>
export type Stage = z.infer<typeof stagesSchema>[number]
export type Sandhi = z.infer<typeof sandhiSchema>
export type AudioRef = z.infer<typeof audioSchema>
export type DrillSound = z.infer<typeof drillSoundSchema>
export type ToneSet = z.infer<typeof toneDrillSchema>[number]
export type PairSet = z.infer<typeof pairDrillSchema>[number]
