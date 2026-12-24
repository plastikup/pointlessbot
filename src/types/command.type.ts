import { ChatInputCommandInteraction, SlashCommandBuilder, SlashCommandSubcommandsOnlyBuilder } from 'discord.js'
import { AppContext } from './context.type'
import { CommandResult } from '@/utils/failable'

type CommandExecute = (interaction: ChatInputCommandInteraction, context: AppContext) => Promise<CommandResult>

interface SingleLayerCommand {
	data: SlashCommandBuilder
	execute: CommandExecute
}
interface MultiLayerCommand {
	data: SlashCommandSubcommandsOnlyBuilder
	beforeAll?: CommandExecute
	subcommands: Record<string, CommandExecute>
}

export type Command = SingleLayerCommand | MultiLayerCommand
