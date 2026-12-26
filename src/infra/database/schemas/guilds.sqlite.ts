import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'

export const guildsTable = sqliteTable('guilds', {
	id: text('id').primaryKey(),
	icebreakersEnabled: integer('icebreakers_enabled', { mode: 'boolean' }).notNull().default(false),
	icebreakersChannel: text('icebreakers_channel'),
	adminIcebreakersReviewChannel: text('admin_icebreakers_review_channel'),
	communityIcebreakerSubmissionsEnabled: integer('community_icebreaker_submissions_enabled', { mode: 'boolean' }).notNull().default(false),
	icebreakersDmRemindersList: text('icebreakers_reminders_wishlist', { mode: 'json' }).$type<string[]>().notNull().default([]),
	createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull().$defaultFn(() => new Date()),
	updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull().$defaultFn(() => new Date()).$onUpdate(() => new Date()),
})

export type Guild = typeof guildsTable.$inferSelect
export type NewGuild = typeof guildsTable.$inferInsert
