import { IGuildRepository } from '@/core/guilds/guildRepo.interface'
import { Guild, NewGuild } from '@/infra/database/schema'
import { GuildSettingsObject } from '@/types/guildSettings.type'

export class GuildRepoFake implements IGuildRepository {
	public guilds = new Map<string, Guild>()
	public updateCalls = 0

	public async addGuild(options: NewGuild): Promise<Guild> {
		const guild: Guild = {
			id: options.id,
			icebreakersEnabled: options.icebreakersEnabled ?? false,
			communityIcebreakerSubmissionsEnabled: options.communityIcebreakerSubmissionsEnabled ?? false,
			icebreakersDmRemindersList: options.icebreakersDmRemindersList ?? [],
		} as Guild

		this.guilds.set(guild.id, guild)
		return guild
	}

	public async getGuildSettings(guildId: string): Promise<GuildSettingsObject | undefined> {
		return this.guilds.get(guildId)
	}

	public async setGuildSettings(
		guildId: string,
		set: Partial<GuildSettingsObject>,
	): Promise<GuildSettingsObject | undefined> {
		const guild = this.guilds.get(guildId)
		if (!guild) return undefined

		const updated: Guild = { ...guild, ...set }
		this.updateCalls++
		this.guilds.set(guildId, updated)

		return updated
	}
}
