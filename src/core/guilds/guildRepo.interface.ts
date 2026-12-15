import { Guild, NewGuild } from "../../infra/database/schema"
import { GuildToggleSettingsObject } from "../../types/guildSettings.type"

export interface IGuildRepository {
	/** Adds a new guild to the repository */
	addGuild(options: NewGuild): Promise<Guild>
	/** Returns the toggleable guild features settings for the given guild */
	getGuildToggleSettings(guildId: string): Promise<GuildToggleSettingsObject>
	/** Toggles settings for the given guild */
	setGuildToggleSettings(guildId: string, set: Partial<GuildToggleSettingsObject>): Promise<GuildToggleSettingsObject>
	/** Returns the list of subscribed admin members for Dm icebreaker reminders for the given guild */
	getIcebreakersDmRemindersList(guildId: string): Promise<string[]>
	/** Updates the list of subscribed admin members for Dm icebreaker reminders for the given guild */
	updateIcebreakersDmRemindersList(guildId: string, users: string[]): Promise<void>
}
