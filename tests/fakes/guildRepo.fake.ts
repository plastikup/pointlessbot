import { IGuildRepository } from '@/core/guilds/guildRepo.interface'
import { Guild, NewGuild } from '@/infra/database/schema'
import { GuildSettingsObject } from '@/types/guildSettings.type'

export class GuildRepoFake implements IGuildRepository {
	public guilds = new Map<string, Guild>()
	public updateCalls = 0

	public async addGuild(data: NewGuild): Promise<Guild> {
		const guild: Guild = {
			id: data.id,
			icebreakersEnabled: data.icebreakersEnabled ?? false,
			communityIcebreakerSubmissionsEnabled: data.communityIcebreakerSubmissionsEnabled ?? false,
			icebreakersDmRemindersList: data.icebreakersDmRemindersList ?? [],
		} as Guild

		this.guilds.set(guild.id, guild)
		return { ...guild }
	}

	public async getGuildSettings(guildId: string): Promise<GuildSettingsObject | undefined> {
		const guild = this.guilds.get(guildId)
		if (!guild) return

		return {
			icebreakersEnabled: guild.icebreakersEnabled,
      communityIcebreakerSubmissionsEnabled: guild.communityIcebreakerSubmissionsEnabled,
			icebreakersDmRemindersList: guild.icebreakersDmRemindersList,
		}
	}

	public async setGuildSettings(guildId: string, set: Partial<GuildSettingsObject>): Promise<GuildSettingsObject | undefined> {
		const guild = this.guilds.get(guildId)!

		this.updateCalls++
		this.guilds.set(guildId, { ...guild, ...set })

		return {
			icebreakersEnabled: guild.icebreakersEnabled,
			communityIcebreakerSubmissionsEnabled: guild.communityIcebreakerSubmissionsEnabled,
			icebreakersDmRemindersList: guild.icebreakersDmRemindersList,
		}
	}
}
