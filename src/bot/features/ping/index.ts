import { MessageFlags, SlashCommandBuilder } from 'discord.js'
import { Command } from '@/types/command.type'
import { success } from '@/utils/failable'
import { ComponentsV2Builder } from '@/bot/ui/componentsV2Builder'


const buildGenericMessage = (content: string) => ComponentsV2Builder('message')
	.container({}, c => c.textDisplay({ content }),
).toJSON()


export const pingCommand: Command = {
	data: new SlashCommandBuilder()
		.setName('ping')
		.setDescription('Play a quick game of pong!'),

	execute: async (interaction) => {
		//* Send initial response
		const interactionCallbackResponse = await interaction.reply({
			components: buildGenericMessage('Calculating...'),
			flags: MessageFlags.IsComponentsV2,
			withResponse: true,
		})

		//* Update message content with latency
		const roundtrip = interactionCallbackResponse.resource && interactionCallbackResponse.resource.message
			? interactionCallbackResponse.resource?.message?.createdTimestamp - interaction.createdTimestamp
			: undefined
		const message = roundtrip ? `The roundtrip took ${roundtrip}ms.` : '...and I lost the ball.'
		await interaction.editReply({ components: buildGenericMessage(message) })

		return success()
	},
}
