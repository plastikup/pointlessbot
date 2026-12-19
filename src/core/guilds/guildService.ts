import { Guild, NewGuild } from '@/infra/database/schema'
import { GuildSettingsObject } from '@/types/guildSettings.type'
import { IGuildRepository } from './guildRepo.interface'

export class GuildService {
	constructor(private readonly repo: IGuildRepository) { }

	/** Adds a new guild to the database */
	public async addGuild(guildId: string, options?: Omit<NewGuild, 'id'>): Promise<Guild> {
		return this.repo.addGuild({ id: guildId, ...options } satisfies NewGuild)
	}

	/** Ensures a guild record exists before reading or mutating guild-scoped data */
	private async ensureGuild(guildId: string): Promise<void> {
		const existing = await this.repo.getGuildSettings(guildId)
		if (!existing) await this.repo.addGuild({ id: guildId })
	}

	/** Returns the toggleable guild features settings for the given guild. Creates a new guild in the database if it does not exist. */
	public async getGuildSettings(guildId: string): Promise<GuildSettingsObject> {
		await this.ensureGuild(guildId)
		const guildSettings = await this.repo.getGuildSettings(guildId) // guaranteed to exist (ran .ensureGuild())
		return guildSettings!
	}

	/** Toggles one or multiple guild settings. */
	public async setGuildSettings(guildId: string, set: Partial<GuildSettingsObject>): Promise<GuildSettingsObject> {
		await this.ensureGuild(guildId)
		const guildSettings = await this.repo.setGuildSettings(guildId, set) // guaranteed to exist (ran .ensureGuild())
		return guildSettings!
	}

	/** Adds users to the list of DM reminders for icebreakers in the given guild. */
	public async addUsersToIcebreakersDmRemindersList(guildId: string, users: string[]): Promise<GuildSettingsObject> {
    const guildSettings = await this.getGuildSettings(guildId)

		const existingUsers = guildSettings.icebreakersDmRemindersList
		const sanitized = users.map(u => u.trim()).filter(Boolean)
		const updatedUsers = [...new Set([...existingUsers, ...sanitized])]

		if (updatedUsers.length === existingUsers.length) return guildSettings

		const newGuildSettings = await this.repo.setGuildSettings(guildId, { icebreakersDmRemindersList: updatedUsers })
		return newGuildSettings!
	}

	/** Removes users from the list of DM reminders for icebreakers in the given guild. */
	public async removeUsersFromIcebreakersDmRemindersList(guildId: string, users: string[]): Promise<GuildSettingsObject> {
    const guildSettings = await this.getGuildSettings(guildId)
		const existingUsers = guildSettings.icebreakersDmRemindersList
		if (!existingUsers || existingUsers.length === 0) return guildSettings

		const updatedUsers = existingUsers.filter(user => !users.includes(user))
		if (updatedUsers.length === existingUsers.length) return guildSettings

		const newGuildSettings = await this.repo.setGuildSettings(guildId, { icebreakersDmRemindersList: updatedUsers })
		return newGuildSettings!
	}
}
