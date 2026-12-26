import { ComponentsV2Builder } from '@/bot/ui/componentsV2Builder'
import { buildCustomId } from '@/core/customId'
import { GuildService } from '@/core/guilds/guildService'
import { GuildSettings, GuildSettingsObject } from '@/types/guildSettings.type'
import { APIMessageTopLevelComponent, ChannelType, SelectMenuDefaultValueType } from 'discord.js'
import { ADMIN_PANEL_NAMESPACE, AdminPanelAction } from '.'
import { fail, Failable, success } from '@/utils/failable'


export enum GuildSettingsDefinitionTypes {
	TOGGLE = 'toggle',
	PICK_CHANNEL = 'pick-channel',
}

interface ToggleableDefinition {
	type: GuildSettingsDefinitionTypes.TOGGLE
	body: string
	emoji: string
	title: string
	isToggled: (guildSettings: GuildSettingsObject, userId: string) => boolean
	toggle: (oldGuildSettings: GuildSettingsObject, guildService: GuildService, guildId: string, userId: string) => Promise<Failable<GuildSettingsObject>>
}

interface PickChannelDefinition {
	type: GuildSettingsDefinitionTypes.PICK_CHANNEL
	body: (guildSettings: GuildSettingsObject) => string
	emoji: string
	title: string
	picked: (guildSettings: GuildSettingsObject) => string | null
	getPickMenu: (guildSettings: GuildSettingsObject) => APIMessageTopLevelComponent[]
	pickNew: (guildService: GuildService, guildId: string, channel: string) => Promise<GuildSettingsObject>
}

// a map allows keeping entries in the order of our liking
export const guildSettingsDefinitions = new Map<GuildSettings, ToggleableDefinition | PickChannelDefinition>([
	['icebreakersEnabled', {
		type: GuildSettingsDefinitionTypes.TOGGLE,
		body: 'Icebreakers/QotDs are a set of daily questions posted in your guild in order to spark conversations. This setting acts as a master switch to every other icebreaker-related settings.',
		emoji: '🧊',
		title: 'Icebreakers (Questions of the Day)',
		isToggled: (guildSettings) => guildSettings.icebreakersEnabled,
		toggle: async (oldGuildSettings, guildService, guildId) => {
			if (oldGuildSettings.icebreakersChannel && oldGuildSettings.adminIcebreakersReviewChannel) {
				const guildSettings = await guildService.setGuildSettings(guildId!, { icebreakersEnabled: !oldGuildSettings.icebreakersEnabled })
				return success(guildSettings)
			} else return fail({ body: 'You must select both an icebreakers channel and a pending icebreakers channel before enabling icebreakers.' })
		},
	}],
	['icebreakersChannel', {
		type: GuildSettingsDefinitionTypes.PICK_CHANNEL,
		body: (guildSettings) => `The channel where icebreakers will be posted. Selected: <#${guildSettings.icebreakersChannel ?? 'none'}>`,
		emoji: '📢',
		title: 'Icebreakers Channel',
		picked: (guildSettings) => guildSettings.icebreakersChannel,
		getPickMenu: (guildSettings) => ComponentsV2Builder('message').container({}, c => c
			.textDisplay({ content: 'icebreakersChannel' })
			.actionRow({}, c => c
				.channelSelect({
					channel_types: [ChannelType.GuildText],
					custom_id: buildCustomId({ namespace: ADMIN_PANEL_NAMESPACE, action: AdminPanelAction.SelectChannel, data: ['icebreakersChannel'] }),
					default_values: guildSettings.icebreakersChannel
						? [{ id: guildSettings.icebreakersChannel, type: SelectMenuDefaultValueType.Channel }]
						: [],
				})
			)
		).toJSON(),
		pickNew: async (guildService, guildId, icebreakersChannel) => guildService.setGuildSettings(guildId, { icebreakersChannel }),
	}],
	['adminIcebreakersReviewChannel', {
		type: GuildSettingsDefinitionTypes.PICK_CHANNEL,
		body: (guildSettings) => `The channel where pending icebreaker submissions will be posted for admin review. Selected: <#${guildSettings.adminIcebreakersReviewChannel ?? 'none'}>`,
		emoji: '📢',
		title: 'Pending Icebreakers Channel',
		picked: (guildSettings) => guildSettings.adminIcebreakersReviewChannel,
		getPickMenu: (guildSettings) => ComponentsV2Builder('message').container({}, c => c
			.textDisplay({ content: 'adminIcebreakersReviewChannel' })
			.actionRow({}, c => c
				.channelSelect({
					channel_types: [ChannelType.GuildText],
					custom_id: buildCustomId({ namespace: ADMIN_PANEL_NAMESPACE, action: AdminPanelAction.SelectChannel, data: ['adminIcebreakersReviewChannel'] }),
					default_values: guildSettings.adminIcebreakersReviewChannel
						? [{ id: guildSettings.adminIcebreakersReviewChannel, type: SelectMenuDefaultValueType.Channel }]
						: [],
				})
			)
		).toJSON(),
		pickNew: async (guildService, guildId, adminIcebreakersReviewChannel) => guildService.setGuildSettings(guildId, { adminIcebreakersReviewChannel }),
	}],
	['communityIcebreakerSubmissionsEnabled', {
		type: GuildSettingsDefinitionTypes.TOGGLE,
		body: 'Allow anybody in your guild to submit icebreaker questions, as opposed to admins-only.',
		emoji: '🧑‍🤝‍🧑',
		title: 'Community Icebreaker Submissions',
		isToggled: (guildSettings) => guildSettings.communityIcebreakerSubmissionsEnabled,
		toggle: async (oldGuildSettings, guildService, guildId) => success(await guildService.setGuildSettings(guildId, { communityIcebreakerSubmissionsEnabled: !oldGuildSettings.communityIcebreakerSubmissionsEnabled })),
	}],
	['icebreakersDmRemindersList', {
		type: GuildSettingsDefinitionTypes.TOGGLE,
		body: 'Allow the bot to send you DM reminders when to post icebreakers. You must have DMs enabled for this to work.',
		emoji: '⏰',
		title: 'Icebreakers DM Reminders',
		isToggled: (guildSettings, userId) => guildSettings.icebreakersDmRemindersList.includes(userId as never),
		toggle: async (oldGuildSettings, guildService, guildId, userId) => {
			const inWishlist = oldGuildSettings.icebreakersDmRemindersList.includes(userId)
			if (inWishlist) return success(await guildService.removeUsersFromIcebreakersDmRemindersList(guildId, [userId]))
			else return success(await guildService.addUsersToIcebreakersDmRemindersList(guildId, [userId]))
		},
	}]
])
