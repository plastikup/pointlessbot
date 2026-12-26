import { Action } from '@/types/action.type'
import { Command } from '@/types/command.type'
import { adminAction, adminCommand } from './admin'
import { icebreakerCommand } from './icebreakers'
import { pingCommand } from './ping'
import { pendingIcebreakerAction } from './icebreakers/pendingIcebreaker'

export const commands: Record<string, Command> = {
	[pingCommand.data.name]: pingCommand,
	[icebreakerCommand.data.name]: icebreakerCommand,
	[adminCommand.data.name]: adminCommand,
}

export const actions: Record<string, Action> = {
	[adminAction.data.namespace]: adminAction,
	[pendingIcebreakerAction.data.namespace]: pendingIcebreakerAction,
}
