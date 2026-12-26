import { fail, Failable, success } from "@/utils/failable"
import { Message, MessageComponentInteraction, ModalSubmitInteraction } from "discord.js"

export async function getMessageReference(interaction: MessageComponentInteraction | ModalSubmitInteraction): Promise<Failable<Message>> {
	if (!interaction.message || !interaction.message.reference) return fail({ body: 'Parent message not found.' })
	const parentMessage = await interaction.message.fetchReference().catch(() => null)
	if (!parentMessage) return fail({ body: 'Parent message not found.' })
	return success(parentMessage)
}
