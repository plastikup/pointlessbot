import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js'
import { Command } from '@/types/command.type'
import { fail, success } from '@/utils/failable'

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
		if (!interaction.guildId) return fail({ body: 'This command is only available in a server.' })
		return success()
	},

	subcommands: {
		'submit': async (interaction, context) => {
			// verify if user has submitted a prompt
			const prompt = interaction.options.getString('prompt')
			if (!prompt) return fail({ body: 'You must provide a prompt to submit an icebreaker/QotD.' })

			// verify if community-submitted icebreakers are enabled
			const guildSettings = await context.guildService.getGuildSettings(interaction.guildId!)
			if (!guildSettings.communityIcebreakerSubmissionsEnabled && !interaction.memberPermissions?.has(PermissionFlagsBits.Administrator)) {
				return fail({ body: 'Sorry, your admin has disabled community-driven icebreakers for this server.' })
			}

			// attempt to submit the icebreaker
			const res = await context.icebreakerService.addQuestion(interaction.guildId!, prompt)
			if (res.fail) return res

			// reply with success message
			return success(`Thank you for submitting the icebreaker/QotD: ${prompt}`)
		},
	}
}
