import { guildsTable } from "../infra/database/schema"

export type GuildToggleSettings = 'icebreakersEnabled' | 'communityIcebreakerSubmissionsEnabled'
export type GuildToggleSettingsObject = Pick<typeof guildsTable.$inferSelect, GuildToggleSettings>
