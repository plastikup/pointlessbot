import { ActionInteraction } from "@/types/action.type"
import { CommandResult, fail, success } from "@/utils/failable"
import { ChatInputCommandInteraction, PermissionFlagsBits } from "discord.js"

/** Checks if the interaction is being run by a guild admin. */
export const adminOnly = async (interaction: ChatInputCommandInteraction | ActionInteraction): Promise<CommandResult> => {
	if (!interaction.inGuild()) return fail({ body: 'This command is only available in a server.' })
	const isAdmin = interaction.memberPermissions?.has(PermissionFlagsBits.Administrator) ?? false
	if (!isAdmin) return fail({ body: 'Non-admins are not permitted to run this command.' })
	return success()
}
