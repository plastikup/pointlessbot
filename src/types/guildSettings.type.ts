import { guildsTable } from "@/infra/database/schema"
import { getTableColumns } from "drizzle-orm"

export const guildSettings = Object.keys(getTableColumns(guildsTable))
export const toggleableGuildSettings = ['icebreakersEnabled', 'communityIcebreakerSubmissionsEnabled'] as const satisfies readonly GuildSettings[]

export type GuildSettingsObject = Omit<typeof guildsTable.$inferSelect, 'id'>
export type GuildSettings = keyof GuildSettingsObject
