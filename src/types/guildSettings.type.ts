import { guildsTable } from "../infra/database/schema"

export type GuildToggleSettings = 'icebreakersEnabled' | 'communityIcebreakerSubmissionsEnabled'
export const guildToggleSettings: GuildToggleSettings[] = ['icebreakersEnabled', 'communityIcebreakerSubmissionsEnabled'] as const
export type GuildToggleSettingsObject = Pick<typeof guildsTable.$inferSelect, GuildToggleSettings>
