import { ButtonStyle, MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js'
import { Command } from '../../../types/command.type'
import { genericMessages } from '../../ui/genericMessageBuilder'
import { ComponentsV2Builder } from '../../ui/componentsV2Builder'
import { settingsDescriptions } from './settingsDescriptions'

export const adminCommand: Command = {
	data: new SlashCommandBuilder()
		.setName('admin')
		.setDescription('Group of administrator related commands')
		.setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
		.addSubcommand((s) => s
			.setName('icebreakers')
			.setDescription('View and edit icebreaker/QotD settings')
		),

	beforeAll: async (interaction) => {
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
	},

	subcommands: {
		'icebreakers': async (interaction, context) => {
			// show to admin the current guild settings related to QotDs
			const guildSettings = await context.guildService.getGuildToggleSettings(interaction.guildId!)

			// build body
			const components = ComponentsV2Builder().container({}, c => {
				// title
				c.textDisplay({ content: '### ⚙️ Server Settings' })
				// toggle settings
				for (const [settingName, { body, emoji, title }] of settingsDescriptions) {
					c.section({}, c => c
						.textDisplay({ content: `${title}\n-# ${body}` })
						.accessory({}, c => c.button({
							style: guildSettings[settingName] ? ButtonStyle.Primary : ButtonStyle.Secondary,
							label: emoji,
							custom_id: `toggle_${settingName}`,
						}))
					)
				}
			}).toJSON()

			// TODO: ADD CONFIRMATION FLOW
			await interaction.reply({
				components,
				flags: [MessageFlags.IsComponentsV2],
			})
		}
	}
}
