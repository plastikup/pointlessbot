import { ChatInputCommandInteraction, Interaction, MessageFlags } from 'discord.js'
import { AppContext } from '@/types/context.type'
import { Command } from '@/types/command.type'
import { Action, ActionInteraction } from '@/types/action.type'
import { parseCustomId } from '@/core/customId'
import { CommandResult, internalFail, isSuccess, StatusFlags } from '@/utils/failable'


export class InteractionRouter {
	constructor(
		private readonly context: AppContext,
		private readonly commands: Record<string, Command>,
		private readonly actions: Record<string, Action>,
	) { }

	public async handleInteractionCreate(interaction: Interaction) {
		let result: CommandResult
		try {
			result = await this.dispatchInteraction(interaction)
		} catch (error) {
			result = internalFail({ body: 'Internal error', stack: error })
		}
		try {
			await this.interpretCommandResult(interaction, result)
		} catch (error) {
			console.error(`Failed to interpret command result for interaction ${interaction.id}:`, error)
		}
	}

	public async dispatchInteraction(interaction: Interaction): Promise<CommandResult> {
		if (interaction.isChatInputCommand()) return this.handleChatInputCommands(interaction)
		else if ('customId' in interaction) return this.handleInteractionsWithCustomId(interaction)
		else return internalFail({ body: 'Unsupported interaction type', log: interaction.toString() })
	}


	public async interpretCommandResult(interaction: Interaction, result: CommandResult): Promise<void> {
		// get content to reply with
		const content = (() => {
			switch (result.flags) {
				case StatusFlags.Success:
					return result.body
				case StatusFlags.Fail:
					return result.fail.body
				case StatusFlags.InternalFail:
					console.error('Internal fail result', result)
					return result.fail.body
			}
		})()
		if (!content) return

		if (result.fail?.stack) console.error('Error stack', result.fail.stack)

		// check if interaction supports responses
		if (!interaction.isRepliable()) {
			console.warn('No reply method available for result', result)
			return
		}

		// reply with content
		if (interaction.deferred) {
			await interaction.editReply({ content })
		} else if (interaction.replied) {
			await interaction.followUp({ content, flags: [MessageFlags.Ephemeral] })
		} else {
			await interaction.reply({ content, flags: [MessageFlags.Ephemeral] })
		}
	}


	private async handleChatInputCommands(interaction: ChatInputCommandInteraction): Promise<CommandResult> {
		// attempt to get the command object
		const command = this.commands[interaction.commandName]
		if (!command) return internalFail({ body: 'Could not route the interaction correctly.', log: `No chat input handler found for ${interaction.commandName}` })

		// execute if there is no nested subcommand
		if ('execute' in command) return await command.execute(interaction, this.context)

		// attempt to get the subcommand object
		const subcommand = interaction.options.getSubcommand(false)
		if (!subcommand) return internalFail({ body: 'Could not route the interaction correctly.', log: `No chat input handler function found for ${interaction.commandName}` })
		const execute = command.subcommands[subcommand]
		if (!execute) return internalFail({ body: 'Could not route the interaction correctly.', log: `No chat input subcommand handler function found for ${interaction.commandName} ${subcommand}` })

		// preflight
		if (command.beforeAll) {
			const res = await command.beforeAll(interaction, this.context)
			if (!isSuccess(res)) return res
		}

		// exec and return
		return await execute(interaction, this.context)
	}

	private async handleInteractionsWithCustomId(interaction: ActionInteraction): Promise<CommandResult> {
		// attempt to parse the customId
		const res = parseCustomId(interaction.customId)
		if (!isSuccess(res)) return res
		const { body: customId } = res

		// attempt to get the action object
		const action = this.actions[customId.namespace]
		if (!action) return internalFail({ body: 'Could not route the interaction correctly.', log: `No action namespace found for ${customId.namespace}` })

		// attempt to get the action handler
		const execute = action.actions[customId.action]
		if (!execute) return internalFail({ body: 'Could not route the interaction correctly.', log: `No action handler found for ${customId.action}` })

		// preflight
		if (action.beforeAll) {
			const res = await action.beforeAll(interaction, this.context, customId.data)
			if (!isSuccess(res)) return res
		}

		// exec and return
		return await execute(interaction, this.context, customId.data)
	}
}
