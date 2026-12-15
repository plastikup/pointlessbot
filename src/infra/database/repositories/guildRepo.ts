import { eq } from 'drizzle-orm'
import { IGuildRepository } from '../../../core/guilds/guildRepo.interface'
import { DatabaseInstance } from '../db'
import { Guild, guildsTable, NewGuild } from '../schema'
import { GuildToggleSettings, GuildToggleSettingsObject } from '../../../types/guildSettings.type'
import { SQLiteColumn } from 'drizzle-orm/sqlite-core'

export class GuildRepository implements IGuildRepository {
	constructor(private readonly db: DatabaseInstance) { }

	public async addGuild(options: NewGuild): Promise<Guild> {
		return await this.db
			.insert(guildsTable)
			.values(options)
			.returning()
			.execute()
			.then(([res]) => res)
	}

	public async getGuildToggleSettings(guildId: string): Promise<GuildToggleSettingsObject> {
		return await this.db
			.select({
				icebreakersEnabled: guildsTable.icebreakersEnabled,
				communityIcebreakerSubmissionsEnabled: guildsTable.communityIcebreakerSubmissionsEnabled,
			} satisfies Record<GuildToggleSettings, SQLiteColumn>)
			.from(guildsTable)
			.where(eq(guildsTable.id, guildId))
			.execute()
			.then(([res]) => res)
	}

	public async setGuildToggleSettings(guildId: string, set: Partial<GuildToggleSettingsObject>): Promise<GuildToggleSettingsObject> {
		return await this.db
			.update(guildsTable)
			.set(set)
			.where(eq(guildsTable.id, guildId))
			.returning({
				icebreakersEnabled: guildsTable.icebreakersEnabled,
				communityIcebreakerSubmissionsEnabled: guildsTable.communityIcebreakerSubmissionsEnabled,
			})
			.execute()
			.then(([res]) => res)
	}

	public async getIcebreakersDmRemindersList(guildId: string): Promise<string[]> {
		return await this.db
			.select({ icebreakersDmRemindersList: guildsTable.icebreakersDmRemindersList })
			.from(guildsTable)
			.where(eq(guildsTable.id, guildId))
			.execute()
			.then(([res]) => res.icebreakersDmRemindersList)
	}

	public async updateIcebreakersDmRemindersList(guildId: string, users: string[]): Promise<void> {
		await this.db
			.update(guildsTable)
			.set({ icebreakersDmRemindersList: users })
			.where(eq(guildsTable.id, guildId))
			.execute()
	}
}
