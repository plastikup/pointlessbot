import { GuildToggleSettings } from '../../../types/guildSettings.type'

interface Description {
	body: string
	emoji: string
	title: string
}

// a map allows keeping entries in the order of our liking
export const settingsDescriptions = new Map<GuildToggleSettings, Description>([
	['icebreakersEnabled', {
		body: 'Icebreakers/QotDs are a set of daily questions posted in your guild in order to spark conversations. This setting acts as a master switch to every other icebreaker-related settings.',
		emoji: '🧊',
		title: 'Icebreakers (Questions of the Day)',
	}],
	['communityIcebreakerSubmissionsEnabled', {
		body: 'Allow anybody in your guild to submit icebreaker questions, as opposed to admins-only.',
		emoji: '🧑‍🤝‍🧑',
		title: 'Community Icebreaker Submissions',
	}],
])
