import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'
import { IcebreakerPromptStatus } from '@/types/icebreaker.type'
import { guildsTable } from './guilds.sqlite'

export const icebreakersTable = sqliteTable('icebreakers', {
	id: integer('id').primaryKey({ autoIncrement: true }),
	guildId: text('guild_id').notNull().references(() => guildsTable.id),
	author: text('author').notNull(),
	moderator: text('moderator'),
	title: text('title'),
	body: text('body').notNull(),
	originalBody: text('original_body').notNull(),
	// options: text('options', { mode: 'json' }).$type<string[]>().notNull().default([]),
	status: text('status', { enum: Object.values(IcebreakerPromptStatus) as [string, ...string[]] }).notNull().default(IcebreakerPromptStatus.PENDING),
	createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull().$defaultFn(() => new Date()),
	updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull().$defaultFn(() => new Date()).$onUpdate(() => new Date()),
})

export type Icebreaker = typeof icebreakersTable.$inferSelect
export type NewIcebreaker = typeof icebreakersTable.$inferInsert
