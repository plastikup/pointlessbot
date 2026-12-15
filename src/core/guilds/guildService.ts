import { Guild, NewGuild } from '../../infra/database/schema'
import { GuildToggleSettingsObject } from '../../types/guildSettings.type'
import { IGuildRepository } from './guildRepo.interface'

export class GuildService {
	constructor(private readonly repo: IGuildRepository) { }

	/** Adds a new guild to the database */
	public async addGuild(guildId: string, options?: Omit<NewGuild, 'id'>): Promise<Guild> {
		return this.repo.addGuild({ id: guildId, ...options } satisfies NewGuild)
	}

	/** Ensures a guild record exists before reading or mutating guild-scoped data */
	private async ensureGuild(guildId: string): Promise<void> {
		const existing = await this.repo.getGuildToggleSettings(guildId)
		if (!existing) await this.repo.addGuild({ id: guildId })
	}

	/** Returns the toggleable guild features settings for the given guild. Creates a new guild in the database if it does not exist */
	public async getGuildToggleSettings(guildId: string): Promise<GuildToggleSettingsObject> {
		await this.ensureGuild(guildId)
		const { communityIcebreakerSubmissionsEnabled, icebreakersEnabled } = await this.repo.getGuildToggleSettings(guildId)

		return { communityIcebreakerSubmissionsEnabled, icebreakersEnabled }
	}

	/** Toggles one or multiple guild settings. */
	public async setGuildToggleSettings(guildId: string, set: Partial<GuildToggleSettingsObject>): Promise<void> {
		if (Object.keys(set).length === 0) return
		await this.ensureGuild(guildId)
		await this.repo.setGuildToggleSettings(guildId, set)
	}

	/** Adds users to the list of DM reminders for icebreakers in the given guild */
	public async addUsersToIcebreakersDmRemindersList(guildId: string, users: string[]): Promise<void> {
		await this.ensureGuild(guildId)

		const existingUsers = await this.repo.getIcebreakersDmRemindersList(guildId)
		const sanitized = users.map(u => u.trim()).filter(Boolean)
		const updatedUsers = [...new Set([...existingUsers, ...sanitized])]

		if (updatedUsers.length === existingUsers.length) return

		await this.repo.updateIcebreakersDmRemindersList(guildId, updatedUsers)
	}

	/** Removes users from the list of DM reminders for icebreakers in the given guild */
	public async removeUsersFromIcebreakersDmRemindersList(guildId: string, users: string[]): Promise<void> {
		await this.ensureGuild(guildId)

		const existingUsers = await this.repo.getIcebreakersDmRemindersList(guildId)
		if (!existingUsers || existingUsers.length === 0) return

		const updatedUsers = existingUsers.filter(user => !users.includes(user))
		if (updatedUsers.length === existingUsers.length) return

		await this.repo.updateIcebreakersDmRemindersList(guildId, updatedUsers)
	}
}
