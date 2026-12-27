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

/** Lời thoại của một nhân vật. pitch là giọng máy cao hay thấp; không ghi thì app tự chọn theo nhân vật. */
const spokenLineSchema = utteranceSchema.extend({ pitch: z.number().min(0.7).max(1.3).optional() })

const roleSchema = z.object({ id: idSchema, name: z.string().min(1) }).strict()

const dialogueSchema = z
  .object({
    title: z.string().min(1),
    situation: z.string().min(1),
    roles: z.array(roleSchema).length(2),
    learnerRole: idSchema,
    lines: z.array(spokenLineSchema.extend({ role: idSchema }).strict()).min(2),
  })
  .strict()

const exampleSchema = z
  .object({
    hanzi: z.string().min(1),
    pinyin: z.string().min(1),
    sandhi: z.array(sandhiSchema),
    meaning: z.string().min(1),
    audio: audioSchema,
  })
  .strict()

const introCardSchema = z
  .object({ title: z.string().min(1), body: z.string().min(1), examples: z.array(exampleSchema) })
  .strict()

/** Chữ phiên âm mà người Việt hay đọc theo kiểu tiếng Việt. Xếp chữ dễ sai nhất lên trước. */
export const lettersSchema = z
  .array(
    z
      .object({
        id: idSchema,
        letters: z.string().min(1),
        /** Biểu thức chính quy, khớp với một âm tiết viết thường không dấu thanh. */
        match: z.string().min(1),
        /** Đọc gần giống âm nào của tiếng Việt. */
        sound: z.string().min(1),
        how: z.string().min(1).nullable(),
        examples: z.array(exampleSchema).min(1),
      })
      .strict(),
  )
  .min(1)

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

export const LEG_COUNT = 3
export const PLACES = ['gap-mat', 'tau', 'quang-truong', 'quan-an', 'cho-dem', 'pho', 'hoi-cho', 'van-phong', 'khach-san', 'hieu-thuoc', 'quan-ca-phe', 'san-bay', 'phong-ngu', 'can-ho', 'cua-nha', 'phong-khach', 'ga-tau', 'nha-xuong', 'phong-hop', 'bo-song', 'tien-loi', 'tiem-ao', 'tiem-toc', 'ngan-hang'] as const
const PARTNERS = ['lan', 'khach', 'phuc-vu', 'nguoi-ban', 'tai-xe', 'vuong', 'le-tan', 'duoc-si', 'nhan-vien', 'tran'] as const

const storyLegSchema = z
  .object({
    title: z.string().min(1),
    opening: z.string().min(1),
    /** Vị trí các mẹo trong `intro` của bài, dạy trong chặng này. */
    tips: z.array(z.number().int().nonnegative()),
    phrases: z.array(idSchema).min(3).max(4),
  })
  .strict()

/** Cốt truyện: mỗi bài là một tập, chia thành các chặng ngắn rồi tới màn đóng vai. */
export const storySchema = z
  .array(
    z
      .object({
        lesson: idSchema,
        title: z.string().min(1),
        place: z.enum(PLACES),
        partner: z.enum(PARTNERS),
        legs: z.array(storyLegSchema).length(LEG_COUNT),
        ending: z.string().min(1),
        /** Nhá hàng tập sau. null ở tập cuối. */
        teaser: z.string().min(1).nullable(),
      })
      .strict(),
  )
  .min(1)

/** Người ta nói một câu, người học đáp lại. Mã trỏ tới câu học hoặc lời thoại đã có, nên không phải thu âm thêm. */
export const repliesSchema = z
  .array(
    z
      .object({
        prompt: idSchema,
        reply: idSchema,
        /** Các câu chắc chắn không hợp để đáp lại. */
        wrong: z.array(idSchema).length(2),
      })
      .strict(),
  )
  .min(1)

/** Tình huống bằng tiếng Việt, người học chọn câu tiếng Trung hợp nhất. */
export const situationsSchema = z
  .array(
    z
      .object({
        phrase: idSchema,
        text: z.string().min(1),
        /** Các câu khác nói ra cũng hợp lý, nên không được dùng làm đáp án nhiễu. */
        alsoFits: z.array(idSchema),
      })
      .strict(),
  )
  .min(1)

const SPEAKERS = ['a', 'b'] as const
const speakerSchema = z.object({ id: z.enum(SPEAKERS), character: z.enum([...PARTNERS, 'minh']), name: z.string().min(1) }).strict()

const wordSchema = z.object({ hanzi: z.string().min(1), pinyin: z.string().min(1), meaning: z.string().min(1) }).strict()

/** Đoạn hội thoại để nghe hiểu cả đoạn, dùng lại câu và từ của bài. */
export const overheardSchema = z
  .array(
    z
      .object({
        /** Chỉ tin nhắn, loa và nhật ký mới có. Đoạn hội thoại thì mỗi bài một đoạn, dùng luôn mã bài. */
        id: idSchema.optional(),
        kind: z.enum(['hoi-thoai', 'tin-nhan', 'loa', 'nhat-ky']).default('hoi-thoai'),
        /** Học xong bài này thì đoạn mới mở. */
        lesson: idSchema,
        title: z.string().min(1),
        speakers: z.array(speakerSchema).min(1).max(SPEAKERS.length),
        /** Từ chưa dạy trong các tập, cho nghe trước để đoạn dài không bị rối. */
        words: z.array(wordSchema).max(4).optional(),
        lines: z.array(spokenLineSchema.extend({ speaker: z.enum(SPEAKERS) }).strict()).min(3),
        questions: z
          .array(
            z
              .object({
                text: z.string().min(1),
                answer: z.string().min(1),
                wrong: z.array(z.string().min(1)).length(2),
                /** Câu trong đoạn có đáp án, để trả lời xong thì nghe lại đúng câu đó. */
                line: idSchema,
              })
              .strict(),
          )
          .min(2),
      })
      .strict(),
  )
  .min(1)

export type Overheard = z.infer<typeof overheardSchema>[number]

const choiceSchema = z
  .object({
    /** Ý muốn nói, viết bằng tiếng Việt, để người học tự nhớ ra câu tiếng Trung. */
    want: z.string().min(1),
    say: idSchema,
    /** Mã lượt kế tiếp hoặc mã kết cục. */
    to: idSchema,
  })
  .strict()

/** Cuộc gọi tới: người kia nói một câu, người học đáp một câu. Chỉ trỏ tới câu đã có. */
export const callsSchema = z
  .array(
    z
      .object({
        id: idSchema,
        caller: z.object({ character: z.enum(PARTNERS), name: z.string().min(1) }).strict(),
        turns: z
          .array(
            z
              .object({
                them: idSchema,
                /** Ý cần nói, bằng tiếng Việt. */
                want: z.string().min(1),
                say: idSchema,
              })
              .strict(),
          )
          .min(3)
          .max(6),
        /** Lời kể sau khi cúp máy. */
        after: z.string().min(1),
      })
      .strict(),
  )
  .min(1)

/** Hội thoại rẽ nhánh theo lựa chọn của người học. Chỉ trỏ tới câu đã có, nên không phải thu âm thêm. */
export const missionsSchema = z
  .array(
    z
      .object({
        id: idSchema,
        title: z.string().min(1),
        goal: z.string().min(1),
        place: z.enum(PLACES),
        partner: z.enum(PARTNERS),
        name: z.string().min(1),
        /** Lượt đầu tiên trong danh sách là lượt mở màn. */
        steps: z
          .array(
            z
              .object({
                id: idSchema,
                /** Lời kể trước khi người kia nói. */
                note: z.string().min(1).nullable(),
                /** Câu người kia nói. null thì người học mở lời. */
                them: idSchema.nullable(),
                choices: z.array(choiceSchema).min(1).max(3),
              })
              .strict(),
          )
          .min(2),
        ends: z
          .array(
            z
              .object({
                id: idSchema,
                /** Câu cuối của người kia, nếu có. */
                them: idSchema.nullable(),
                title: z.string().min(1),
                text: z.string().min(1),
                /** Kết cục như ý hay chưa. Chưa như ý thì mời thử cách khác. */
                isGood: z.boolean(),
              })
              .strict(),
          )
          .min(2),
      })
      .strict(),
  )
  .min(1)

const frameSchema = z.object({ hanzi: z.string(), pinyin: z.string(), sandhi: z.array(sandhiSchema) }).strict()

/** Khung câu lấy từ một câu đã học, chừa một chỗ trống để thay từ. */
export const patternsSchema = z
  .array(
    z
      .object({
        id: idSchema,
        /** Học xong câu này thì khung mới mở. */
        phrase: idSchema,
        /** Phần đứng trước và sau chỗ trống. Có thể rỗng. */
        before: frameSchema,
        after: frameSchema,
        /** Nghĩa cả câu, `{}` là chỗ của từ thay vào. */
        meaning: z.string().includes('{}'),
        words: z
          .array(wordSchema)
          .min(3),
      })
      .strict(),
  )
  .min(1)

/** Các câu của bài tự giới thiệu. `ask` là câu hỏi để người học chọn từ thay vào; null là câu ai cũng nói giống nhau. */
export const aboutSchema = z
  .array(
    z
      .object({
        id: idSchema,
        ask: z.string().min(1).nullable(),
        /** Câu tiếng Trung người khác hay hỏi để nghe câu này. null là câu không ai hỏi, như lời chào. */
        question: frameSchema.extend({ meaning: z.string().min(1) }).nullable(),
        before: frameSchema,
        after: frameSchema,
        meaning: z.string().min(1),
        words: z.array(wordSchema),
      })
      .strict()
      .refine(({ ask, words, meaning }) => (ask === null ? words.length === 0 : words.length > 2 && meaning.includes('{}')), 'câu có hỏi thì cần từ để chọn và chỗ trống'),
  )
  .min(1)

export type AboutLine = z.infer<typeof aboutSchema>[number]
export type Pattern = z.infer<typeof patternsSchema>[number]
export type PatternWord = Pattern['words'][number]
export type Situation = z.infer<typeof situationsSchema>[number]
export type Call = z.infer<typeof callsSchema>[number]
export type Mission = z.infer<typeof missionsSchema>[number]
export type MissionStep = Mission['steps'][number]
export type MissionChoice = MissionStep['choices'][number]
export type MissionEnd = Mission['ends'][number]
export type Reply = z.infer<typeof repliesSchema>[number]
export type Episode = z.infer<typeof storySchema>[number]
export type StoryLeg = Episode['legs'][number]
export type Place = Episode['place']
export type Partner = Episode['partner']
export type Lesson = z.infer<typeof lessonSchema>
export type Phrase = z.infer<typeof phraseSchema>
export type Utterance = z.infer<typeof utteranceSchema>
export type Dialogue = z.infer<typeof dialogueSchema>
export type DialogueLine = Dialogue['lines'][number]
export type LetterRule = z.infer<typeof lettersSchema>[number]
export type IntroCard = z.infer<typeof introCardSchema>
export type Stage = z.infer<typeof stagesSchema>[number]
export type Sandhi = z.infer<typeof sandhiSchema>
export type AudioRef = z.infer<typeof audioSchema>
export type DrillSound = z.infer<typeof drillSoundSchema>
export type ToneSet = z.infer<typeof toneDrillSchema>[number]
export type PairSet = z.infer<typeof pairDrillSchema>[number]
