import { MessageFlags, SlashCommandBuilder } from 'discord.js'
import { Command } from '../../../types/command.type'
import { genericMessages } from '../../ui/genericMessageBuilder'

export const pingCommand: Command = {
	data: new SlashCommandBuilder()
		.setName('ping')
		.setDescription('Play a quick game of pong!'),

	execute: async (interaction) => {
		//* Send initial response
		const interactionCallbackResponse = await interaction.reply({
			components: genericMessages.info('Calculating...'),
			flags: MessageFlags.IsComponentsV2,
			withResponse: true,
		})

		//* Update message content with latency
		const roundtrip = interactionCallbackResponse.resource && interactionCallbackResponse.resource.message
			? interactionCallbackResponse.resource?.message?.createdTimestamp - interaction.createdTimestamp
			: undefined

		await interaction.editReply({ components: genericMessages.info(roundtrip ? `The roundtrip took ${roundtrip}ms.` : '...and I lost the ball.') })
	},
}
