import { ButtonStyle, ChatInputCommandInteraction, MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js'
import { Command } from '@/types/command.type'
import { ComponentsV2Builder } from '@/bot/ui/componentsV2Builder'
import { Action, ActionInteraction } from '@/types/action.type'
import { buildCustomId } from '@/core/customId'
import { GuildSettings, GuildSettingsObject } from '@/types/guildSettings.type'
import { guildSettingsDefinitions, GuildSettingsDefinitionTypes } from './settingsDescriptions'
import { CommandResult, fail, internalFail, success } from '@/utils/failable'


export const ADMIN_PANEL_NAMESPACE = 'admin-panel' as const
export enum AdminPanelAction {
	SelectSetting = 'select-setting',
	SelectChannel = 'select-channel',
}


const beforeAll = async (interaction: ChatInputCommandInteraction | ActionInteraction): Promise<CommandResult> => {
	// double check only the admin is running the command, and if it's being done in a guild
	const isAdmin = interaction.memberPermissions?.has(PermissionFlagsBits.Administrator) ?? false
	if (isAdmin && !!interaction.guildId) return success()
	return fail({
		body: !interaction.guildId
			? 'This command is only available in a server.'
			: 'Non-admins are not permitted to run this command.'
	})
}


const serverSettingsPanelBuilder = (guildSettings: GuildSettingsObject, userId: string) => ComponentsV2Builder().container({}, c => {
	// title
	c.textDisplay({ content: '### ⚙️ Server Settings' })
	// toggle settings
	for (const [settingName, def] of guildSettingsDefinitions) {
		if (def.type === GuildSettingsDefinitionTypes.TOGGLE) {
			c.section({}, c => c
				.textDisplay({ content: `${def.title}\n-# ${def.body}` })
				.accessory({}, c => c.button({
					style: def.isToggled(guildSettings, userId) ? ButtonStyle.Success : ButtonStyle.Secondary,
					label: def.emoji,
					custom_id: buildCustomId({ namespace: adminAction.data.namespace, action: AdminPanelAction.SelectSetting, data: [settingName] }),
				}))
			)
		} else if (def.type === GuildSettingsDefinitionTypes.PICK_CHANNEL) {
			c.section({}, c => c
				.textDisplay({ content: `${def.title}\n-# ${def.body(guildSettings)}` })
				.accessory({}, c => c.button({
					style: def.picked(guildSettings) ? ButtonStyle.Success : ButtonStyle.Danger,
					label: def.emoji,
					custom_id: buildCustomId({ namespace: adminAction.data.namespace, action: AdminPanelAction.SelectSetting, data: [settingName] }),
				}))
			)
		}
	}
}).toJSON()


export const adminCommand: Command = {
	data: new SlashCommandBuilder()
		.setName('admin')
		.setDescription('Group of administrator related commands')
		.setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
		.addSubcommand((s) => s
			.setName('icebreakers')
			.setDescription('View and edit icebreaker/QotD settings')
		),

	beforeAll,

	subcommands: {
		'icebreakers': async (interaction, context) => {
			// show to admin the current guild settings related to QotDs
			const guildSettings = await context.guildService.getGuildSettings(interaction.guildId!)
			// build body
			const components = serverSettingsPanelBuilder(guildSettings, interaction.user.id)
			// reply
			await interaction.reply({
				components,
				flags: [MessageFlags.IsComponentsV2],
			})
			return success()
		}
	}
}


export const adminAction: Action = {
	data: { namespace: ADMIN_PANEL_NAMESPACE },

	beforeAll,

	actions: {
		[AdminPanelAction.SelectSetting]: async (interaction, context, [target]) => {
			if (!interaction.isButton()) return fail({ body: 'This action is only available in a button interaction.' })

			// ensure the target setting is an existing guild setting
			if (!target) return fail({ body: 'No setting specified.' })
			const definition = guildSettingsDefinitions.get(target as GuildSettings)
			if (!definition) return fail({ body: 'Unrecognized setting.', log: target })

			// execute code depending on the setting type
			const oldGuildSettings = await context.guildService.getGuildSettings(interaction.guildId!)
			if (definition.type === GuildSettingsDefinitionTypes.TOGGLE) {
				// update target setting
				const res = await definition.toggle(oldGuildSettings, context.guildService, interaction.guildId!, interaction.user.id)
				if (res.fail) return res
				const { body: newGuildSettings } = res
				// edit original message
				const components = serverSettingsPanelBuilder(newGuildSettings, interaction.user.id)
				await interaction.update({ components, flags: [MessageFlags.IsComponentsV2] })
			} else if (definition.type === GuildSettingsDefinitionTypes.PICK_CHANNEL) {
				// get reply body
				const components = definition.getPickMenu(oldGuildSettings)
				await interaction.reply({ components, flags: [MessageFlags.IsComponentsV2, MessageFlags.Ephemeral] })
			}

			return success()
		},
		[AdminPanelAction.SelectChannel]: async (interaction, context, [target]) => {
			if (!interaction.isChannelSelectMenu()) return fail({ body: 'This action is only available in a channel select menu.' })

			// ensure the target setting is an existing guild setting
			if (!target) return fail({ body: 'No setting specified.' })
			const definition = guildSettingsDefinitions.get(target as GuildSettings)
			if (!definition) return fail({ body: 'Unrecognized setting.', log: target })
			if (definition.type !== GuildSettingsDefinitionTypes.PICK_CHANNEL) return internalFail({ body: 'Invalid setting type.', log: target })

			// ensure parent message exists
			if (!interaction.message.reference) return fail({ body: 'Parent message not found.' })
			const parentMessage = await interaction.message.fetchReference().catch(() => null)
			if (!parentMessage) return fail({ body: 'Parent message not found.' })

			// ensure the picked channel is valid
			const pickedChannelId = interaction.values[0]
			if (!pickedChannelId) return fail({ body: 'No channel selected.' })
			const pickedChannel = interaction.guild?.channels.cache.get(pickedChannelId) ?? await interaction.guild?.channels.fetch(pickedChannelId)
			if (!pickedChannel) return fail({ body: 'Channel not found.' })

			// update target setting
			const newGuildSettings = await definition.pickNew(context.guildService, interaction.guildId!, pickedChannelId)

			// edit pick menu message
			const pickMenuComponents = definition.getPickMenu(newGuildSettings)
			await interaction.update({ components: pickMenuComponents })

			// edit parent message
			const components = serverSettingsPanelBuilder(newGuildSettings, interaction.user.id)
			await parentMessage.edit({ components })

			return success()
		},
	},
}
