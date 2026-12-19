import { GuildService } from '@/core/guilds/guildService'
import { GuildSettings, GuildSettingsObject } from '@/types/guildSettings.type'

type Toggle = (oldGuildSettings: GuildSettingsObject, guildService: GuildService, guildId: string, userId: string) => Promise<GuildSettingsObject>
const boolToggle: (setting: GuildSettings) => Toggle = (setting) => async (oldGuildSettings, guildService, guildId) => guildService.setGuildSettings(guildId!, { [setting]: !oldGuildSettings[setting] })

interface Definition {
	body: string
	emoji: string
	title: string
	isToggled: (guildSettings: GuildSettingsObject, userId: string) => boolean
	toggle: Toggle
}

// a map allows keeping entries in the order of our liking
export const guildSettingsDefinitions = new Map<GuildSettings, Definition>([
	['icebreakersEnabled', {
		body: 'Icebreakers/QotDs are a set of daily questions posted in your guild in order to spark conversations. This setting acts as a master switch to every other icebreaker-related settings.',
		emoji: '🧊',
		title: 'Icebreakers (Questions of the Day)',
		isToggled: (guildSettings) => guildSettings.icebreakersEnabled,
		toggle: boolToggle('icebreakersEnabled'),
	}],
	['communityIcebreakerSubmissionsEnabled', {
		body: 'Allow anybody in your guild to submit icebreaker questions, as opposed to admins-only.',
		emoji: '🧑‍🤝‍🧑',
		title: 'Community Icebreaker Submissions',
		isToggled: (guildSettings) => guildSettings.communityIcebreakerSubmissionsEnabled,
		toggle: boolToggle('communityIcebreakerSubmissionsEnabled'),
	}],
	['icebreakersDmRemindersList', {
		body: 'Allow the bot to send you DM reminders when to post icebreakers. You must have DMs enabled for this to work.',
		emoji: '⏰',
		title: 'Icebreakers DM Reminders',
		isToggled: (guildSettings, userId) => guildSettings.icebreakersDmRemindersList.includes(userId as never),
		toggle: async (oldGuildSettings, guildService, guildId, userId) => {
			const inWishlist = oldGuildSettings.icebreakersDmRemindersList.includes(userId)
			if (inWishlist) return await guildService.removeUsersFromIcebreakersDmRemindersList(guildId, [userId])
			else return await guildService.addUsersToIcebreakersDmRemindersList(guildId, [userId])
		},
	}]
])
