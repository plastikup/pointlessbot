import { eq } from 'drizzle-orm'
import { IGuildRepository } from '@/core/guilds/guildRepo.interface'
import { DatabaseInstance } from '../db'
import { Guild, guildsTable, NewGuild } from '../schema'
import { GuildSettingsObject } from '@/types/guildSettings.type'

export class GuildRepository implements IGuildRepository {
	constructor(private readonly db: DatabaseInstance) { }

	public async addGuild(options: NewGuild): Promise<Guild> {
		return await this.db
			.insert(guildsTable)
			.values(options)
			.returning()
			.execute()
			.then(([res]) => res!)
	}

	public async getGuildSettings(guildId: string): Promise<GuildSettingsObject | undefined> {
		return await this.db
			.select()
			.from(guildsTable)
			.where(eq(guildsTable.id, guildId))
			.execute()
			.then(([res]) => res)
	}

	public async setGuildSettings(guildId: string, set: Partial<GuildSettingsObject>): Promise<GuildSettingsObject | undefined> {
		return await this.db
			.update(guildsTable)
			.set(set)
			.where(eq(guildsTable.id, guildId))
			.returning({
				icebreakersEnabled: guildsTable.icebreakersEnabled,
				communityIcebreakerSubmissionsEnabled: guildsTable.communityIcebreakerSubmissionsEnabled,
				icebreakersDmRemindersList: guildsTable.icebreakersDmRemindersList,
			})
			.execute()
			.then(([res]) => res)
	}
}
