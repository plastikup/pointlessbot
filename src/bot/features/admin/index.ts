import { ButtonStyle, MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js'
import { Command } from '../../../types/command.type'
import { genericMessages } from '../../ui/genericMessageBuilder'
import { ComponentsV2Builder } from '../../ui/componentsV2Builder'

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
		// double check only the admin is running the command
		const isAdmin = interaction.memberPermissions?.has(PermissionFlagsBits.Administrator) ?? false
		if (!isAdmin) await interaction.reply({
			components: genericMessages.err('Non-admins are not permitted to run this command.'),
			flags: [MessageFlags.IsComponentsV2, MessageFlags.Ephemeral],
		})
		return isAdmin
	},

	subcommands: {
		'icebreakers': async (interaction, context) => {
			// show to admin the current guild settings related to QotDs
			const guildSettings = await context.guildService.getGuildFeaturesSettings(interaction.guildId!)
			// TODO: FORMATTING, ADD BUTTONS, AND ADD CONFIRMATION FLOW
			await interaction.reply({
				components: ComponentsV2Builder().container({}, c => c
					.section({}, c => c
						.textDisplay({ content: `### Icebreakers (Questions of the Day)\nIcebreakers/QotDs are a set of daily questions posted in your guild in order to spark conversations. Choose whether to toggle them on or not.` })
						.accessory({}, c => c.button({ style: ButtonStyle.Primary, label: guildSettings.icebreakersEnabled ? `On` : `Off`, custom_id: 'custom_ids_are_to_be_done' }))
					)
					.section({}, c => c)
				).toJSON(),
				flags: [MessageFlags.IsComponentsV2],
			})
		}
	}
}
