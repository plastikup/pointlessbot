import { MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js'
import { Command } from '../../../types/command.type'
import { genericMessages } from '../../ui/genericMessageBuilder'

export const icebreakerCommand: Command = {
	data: new SlashCommandBuilder()
		.setName('icebreakers')
		.setDescription('Groups icebreaker/QotD related commands')
		.addSubcommand((s) => s
			.setName('submit')
			.setDescription('Suggest a new icebreaker/QotD')
			.addStringOption((o) => o
				.setName('prompt')
				.setDescription('The content of the icebreaker/QotD')
				.setMinLength(10)
				.setRequired(true)
			)
		),

	beforeAll: async (interaction) => {
		// Globally verify whether command is being executed in a guild
		if (!interaction.guildId) await interaction.reply({
			components: genericMessages.err('This command is only available in a server.'),
			flags: [MessageFlags.IsComponentsV2, MessageFlags.Ephemeral],
		})
		return !!interaction.guildId
	},

	subcommands: {
		'submit': async (interaction, context) => {
			// Verify if user has submitted a prompt
			const prompt = interaction.options.getString('prompt')
			if (!prompt) return

			// Verify if community-submitted icebreakers are enabled
			const guildSettings = await context.guildService.getGuildFeaturesSettings(interaction.guildId!)
			if (!guildSettings.communityIcebreakerSubmissionsEnabled && !interaction.memberPermissions?.has(PermissionFlagsBits.Administrator)) {
				await interaction.reply({
					components: genericMessages.err(`Sorry, your admin has disabled community-driven icebreakers for this server.`),
					flags: [MessageFlags.IsComponentsV2, MessageFlags.Ephemeral],
				})
				return
			}

			// Attempt to submit the icebreaker
			const { body, fail } = await context.icebreakerService.addQuestion(interaction.guildId!, prompt)

			// Back to the user
			if (fail) await interaction.reply({
				components: genericMessages.err(`Failed to submit icebreaker/QotD:`, `\`\`\`\n${body.message}\n\`\`\``),
				flags: [MessageFlags.IsComponentsV2, MessageFlags.Ephemeral],
			})
			else await interaction.reply({
				components: genericMessages.info(`Thank you for submitting the icebreaker/QotD:`, `\`\`\`\n${prompt}\n\`\`\``),
				flags: [MessageFlags.IsComponentsV2, MessageFlags.Ephemeral],
			})
		},
	}
}
