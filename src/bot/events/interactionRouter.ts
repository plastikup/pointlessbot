import { ChatInputCommandInteraction, Interaction } from 'discord.js'
import { AppContext } from '@/types/context.type'
import { Command } from '@/types/command.type'
import { Action, ActionInteraction } from '@/types/action.type'
import { parseCustomId } from '@/core/customId'

export class InteractionRouter {
	constructor(
		private readonly context: AppContext,
		private readonly commands: Record<string, Command>,
		private readonly actions: Record<string, Action>,
	) { }

	public async handleInteractionCreate(interaction: Interaction) {
		if (interaction.isChatInputCommand()) return await this.handleChatInputCommands(interaction)
		else if ('customId' in interaction) return await this.handleInteractionsWithCustomId(interaction)
	}

	private async handleChatInputCommands(interaction: ChatInputCommandInteraction) {
		const command = this.commands[interaction.commandName]
		if (!command) return console.warn(`No chat input handler found for ${interaction.commandName}`)

		if ('execute' in command) return await command.execute(interaction, this.context)
		else {
			const subcommand = interaction.options.getSubcommand(false)
			if (!subcommand) return console.warn(`No chat input subcommand handler found for ${interaction.commandName}`)

			const execute = command.subcommands[subcommand]
			if (!execute) return console.warn(`No chat input subcommand handler found for ${interaction.commandName} ${subcommand}`)

			const allowedToContinue = await command.beforeAll?.(interaction, this.context) ?? true
			if (!allowedToContinue) return

			await execute(interaction, this.context)
		}
	}

	private async handleInteractionsWithCustomId(interaction: ActionInteraction) {
		const { body: customId, fail } = parseCustomId(interaction.customId)
		if (fail) return console.warn(`Invalid customId: ${customId.message}`)

		const action = this.actions[customId.namespace]
		if (!action) return console.warn(`No action namespace found for ${customId.namespace}`)

		const execute = action.actions[customId.action]
		if (!execute) return console.warn(`No action handler found for ${customId.action}`)

		const allowedToContinue = await action.beforeAll?.(interaction, this.context, customId.data) ?? true
		if (!allowedToContinue) return

		await execute(interaction, this.context, customId.data)
	}
}
