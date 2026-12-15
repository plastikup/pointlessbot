import { IGuildRepository } from '../../src/core/guilds/guildRepo.interface'
import { Guild, NewGuild } from '../../src/infra/database/schema'
import { GuildToggleSettingsObject } from '../../src/types/guildSettings.type'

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

	public async getGuildToggleSettings(guildId: string): Promise<GuildToggleSettingsObject> {
		const guild = this.guilds.get(guildId)
		if (!guild) return

		return {
			icebreakersEnabled: guild.icebreakersEnabled,
			communityIcebreakerSubmissionsEnabled: guild.communityIcebreakerSubmissionsEnabled,
		}
	}

	public async setGuildToggleSettings(guildId: string, set: Partial<GuildToggleSettingsObject>): Promise<GuildToggleSettingsObject> {
		const guild = this.guilds.get(guildId)!

		this.updateCalls++
		this.guilds.set(guildId, { ...guild, ...set })

		return {
			icebreakersEnabled: guild.icebreakersEnabled,
			communityIcebreakerSubmissionsEnabled: guild.communityIcebreakerSubmissionsEnabled,
		}
	}

	public async getIcebreakersDmRemindersList(guildId: string): Promise<string[]> {
		const guild = this.guilds.get(guildId)
		return guild ? [...guild.icebreakersDmRemindersList] : []
	}

	public async updateIcebreakersDmRemindersList(guildId: string, users: string[]): Promise<void> {
		const guild = this.guilds.get(guildId)
		if (!guild) return

		this.updateCalls++
		guild.icebreakersDmRemindersList = [...users]
	}
}
