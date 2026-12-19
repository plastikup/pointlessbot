import { Guild, NewGuild } from "@/infra/database/schema"
import { GuildSettingsObject } from "@/types/guildSettings.type"

export interface IGuildRepository {
	/** Adds a new guild to the repository */
	addGuild(options: NewGuild): Promise<Guild>
	/** Gets the guild settings for the given guild */
	getGuildSettings(guildId: string): Promise<GuildSettingsObject | undefined>
	/** Sets the guild settings for the given guild */
	setGuildSettings(guildId: string, set: Partial<GuildSettingsObject>): Promise<GuildSettingsObject | undefined>
}
