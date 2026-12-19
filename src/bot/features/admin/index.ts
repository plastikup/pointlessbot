import { ButtonStyle, ChatInputCommandInteraction, MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js'
import { Command } from '@/types/command.type'
import { genericMessages } from '@/bot/ui/genericMessageBuilder'
import { ComponentsV2Builder } from '@/bot/ui/componentsV2Builder'
import { Action, ActionInteraction } from '@/types/action.type'
import { buildCustomId } from '@/core/customId'
import { GuildSettings, GuildSettingsObject } from '@/types/guildSettings.type'
import { guildSettingsDefinitions } from './settingsDescriptions'


const beforeAll = async (interaction: ChatInputCommandInteraction | ActionInteraction) => {
	// double check only the admin is running the command, and if it's being done in a guild
	const isAdmin = interaction.memberPermissions?.has(PermissionFlagsBits.Administrator) ?? false
	if (isAdmin && !!interaction.guildId) return true

	await interaction.reply({
		components: genericMessages.err(
			!interaction.guildId
				? 'This command is only available in a server.'
				: 'Non-admins are not permitted to run this command.'
		),
		flags: [MessageFlags.IsComponentsV2, MessageFlags.Ephemeral],
	})
	return false
}

const serverSettingsPanelBuilder = (guildSettings: GuildSettingsObject, userId: string) => ComponentsV2Builder().container({}, c => {
	// title
	c.textDisplay({ content: '### ⚙️ Server Settings' })
	// toggle settings
	for (const [settingName, { body, emoji, title, isToggled }] of guildSettingsDefinitions) {
		c.section({}, c => c
			.textDisplay({ content: `${title}\n-# ${body}` })
			.accessory({}, c => c.button({
				style: isToggled(guildSettings, userId) ? ButtonStyle.Primary : ButtonStyle.Secondary,
				label: emoji,
				custom_id: buildCustomId({ namespace: adminAction.data.namespace, action: 'toggle', data: [settingName] }),
			}))
		)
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
		}
	}
}


export const adminAction: Action = {
	data: { namespace: 'admin-panel' },

	beforeAll,

	actions: {
		'toggle': async (interaction, context, [target]) => {
			if (!interaction.isButton()) return
			// ensure the target setting is an existing guild setting
			const definition = guildSettingsDefinitions.get(target as GuildSettings)
			if (!definition) return
			// update target setting
			const oldGuildSettings = await context.guildService.getGuildSettings(interaction.guildId!)
			const newGuildSettings = await definition.toggle(oldGuildSettings, context.guildService, interaction.guildId!, interaction.user.id)
			// edit original message
			const components = serverSettingsPanelBuilder(newGuildSettings, interaction.user.id)
			await interaction.update({ components, flags: [MessageFlags.IsComponentsV2] })
		},
	},
}
