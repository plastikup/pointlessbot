import { ComponentType, MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js'
import { Command } from '@/types/command.type'
import { fail, isSuccess, success } from '@/utils/failable'
import { IcebreakerPromptStatus } from '@/types/icebreaker.type'
import { buildPendingReviewIcebreakerComponents } from './buildPendingComponents'
import { applyView } from './pendingIcebreaker'
import { Action } from '@/types/action.type'
import { buildEditIcebreakerModal } from './buildIcebreakerForm'

export const ICEBREAKER_NAMESPACE = 'icebreaker' as const
export enum IcebreakerAction {
	Submit = 'submit',
}


export const icebreakerCommand: Command = {
	data: new SlashCommandBuilder()
		.setName('icebreakers')
		.setDescription('Groups icebreaker/QotD related commands')
		.addSubcommand((s) => s
			.setName('submit')
			.setDescription('Suggest a new icebreaker/QotD question!')
		),

	beforeAll: async (interaction) => {
		// Globally verify whether command is being executed in a guild
		if (!interaction.guildId) return fail({ body: 'This command is only available in a server.' })
		return success()
	},

	subcommands: {
		'submit': async (interaction, context) => {
			// verify if community-submitted icebreakers are enabled
			const guildSettings = await context.guildService.getGuildSettings(interaction.guildId!)
			if (!guildSettings.communityIcebreakerSubmissionsEnabled && !interaction.memberPermissions?.has(PermissionFlagsBits.Administrator)) {
				return fail({ body: 'Sorry, your admin has disabled community-driven icebreakers for this server.' })
			}

			// verify if server admin review channel is set
			if (!guildSettings.adminIcebreakersReviewChannel) return fail({ body: 'Sorry, your admin did not configure an icebreaker review channel for this server yet.' })
			const adminReviewChannel = interaction.guild?.channels.cache.get(guildSettings.adminIcebreakersReviewChannel) ?? await interaction.guild?.channels.fetch(guildSettings.adminIcebreakersReviewChannel)
			if (!adminReviewChannel || !adminReviewChannel.isSendable()) return fail({ body: 'Sorry, your admin misconfigured the icebreaker review channel for this server.' })

			// bring up submission form
			const modal = buildEditIcebreakerModal()
			await interaction.showModal(modal)

			return success()
		},
	}
}


export const icebreakerAction: Action = {
	data: { namespace: ICEBREAKER_NAMESPACE },
	actions: {
		[IcebreakerAction.Submit]: async (interaction, context) => {
			// verify interaction type
			if (!interaction.isModalSubmit()) return fail({ body: 'This action is only available in a modal submit interaction.' })

			// verify if community-submitted icebreakers are enabled
			const guildSettings = await context.guildService.getGuildSettings(interaction.guildId!)
			if (!guildSettings.communityIcebreakerSubmissionsEnabled && !interaction.memberPermissions?.has(PermissionFlagsBits.Administrator)) {
				return fail({ body: 'Sorry, your admin has disabled community-driven icebreakers for this server.' })
			}

			// verify if server admin review channel is set
			if (!guildSettings.adminIcebreakersReviewChannel) return fail({ body: 'Sorry, your admin did not configure an icebreaker review channel for this server yet.' })
			const adminReviewChannel = interaction.guild?.channels.cache.get(guildSettings.adminIcebreakersReviewChannel) ?? await interaction.guild?.channels.fetch(guildSettings.adminIcebreakersReviewChannel)
			if (!adminReviewChannel || !adminReviewChannel.isSendable()) return fail({ body: 'Sorry, your admin misconfigured the icebreaker review channel for this server.' })

			// extract
			const { title, body } = Object.fromEntries(interaction.fields.fields)
			if (!title) return fail({ body: 'Title not found' })
			if (!body) return fail({ body: 'Body not found' })
			if (title.type !== ComponentType.TextInput) return fail({ body: 'Cannot parse title' })
			if (body.type !== ComponentType.TextInput) return fail({ body: 'Cannot parse body' })

			// attempt to submit the icebreaker
			const icebreakerStructure = {
				guildId: interaction.guildId!,
				status: IcebreakerPromptStatus.PENDING,
				title: title.value,
				body: body.value,
				author: interaction.user.id,
			}
			const res = await context.icebreakerService.addQuestion(icebreakerStructure)
			if (!isSuccess(res)) return res
			const { body: icebreaker } = res

			// add icebreaker to pending queue channel
			const components = buildPendingReviewIcebreakerComponents(interaction, icebreaker, applyView())
			try {
				await adminReviewChannel.send({ components, flags: [MessageFlags.IsComponentsV2] })
			} catch (e) {
				const res = await context.icebreakerService.markQuestionAsArchived(icebreaker.id)
				if (!isSuccess(res)) return res
				return fail({ body: 'Sorry, an error occurred. Please try again later.', stack: e })
			}

			// reply with success message
			return success(`Thank you for submitting an icebreaker question!\n\`\`\`\n${body.value}\n\`\`\`It has been added to the pending queue for review.`)
		},
	},
}
