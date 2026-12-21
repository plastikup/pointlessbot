import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ChatInputCommandInteraction, Interaction } from 'discord.js'
import type { AppContext } from '@/types/context.type'
import type { Command } from '@/types/command.type'
import type { Action, ActionInteraction } from '@/types/action.type'
import { buildCustomId } from '@/core/customId'
import { InteractionRouter } from '@/bot/events/interactionRouter'

describe('InteractionRouter', () => {
	let context: AppContext
	let commands: Record<string, Command>
	let actions: Record<string, Action>
	let router: InteractionRouter

	const execute = vi.fn()
	const subexecute = vi.fn()
	const doNotCall = vi.fn()
	const commandBeforeAll = vi.fn()

	const actionExecute = vi.fn()
	const actionBeforeAll = vi.fn()

	beforeEach(() => {
		vi.clearAllMocks()

		commandBeforeAll.mockResolvedValue(true)
		actionBeforeAll.mockResolvedValue(true)

		context = {} as AppContext
		commands = {
			ping: { execute } as unknown as Command,
			settings: {
				subcommands: { subexecute, doNotCall },
				beforeAll: commandBeforeAll,
			} as unknown as Command,
		}
		actions = {
			icebreaker: {
				beforeAll: actionBeforeAll,
				actions: {
					toggle: actionExecute,
				},
			} as unknown as Action,
		}
		router = new InteractionRouter(context, commands, actions)
	})

	describe('ChatInputCommands', () => {
		it('finds and executes a command', async () => {
			const interaction = {
				commandName: 'ping',
				isChatInputCommand: () => true,
			}

			await router.handleInteractionCreate(interaction as unknown as ChatInputCommandInteraction)

			expect(execute).toHaveBeenCalledOnce()
			expect(execute).toHaveBeenCalledWith(interaction, context)
		})

		it('runs beforeAll and executes a subcommand when allowed', async () => {
			const interaction = {
				commandName: 'settings',
				isChatInputCommand: () => true,
				options: { getSubcommand: () => 'subexecute' },
			}

			await router.handleInteractionCreate(interaction as unknown as ChatInputCommandInteraction)

			expect(commandBeforeAll).toHaveBeenCalledOnce()
			expect(commandBeforeAll).toHaveBeenCalledWith(interaction, context)
			expect(subexecute).toHaveBeenCalledOnce()
			expect(subexecute).toHaveBeenCalledWith(interaction, context)
			expect(doNotCall).not.toHaveBeenCalled()
		})

		it('skips subcommand execution when beforeAll returns false', async () => {
			commandBeforeAll.mockResolvedValue(false)

			const interaction = {
				commandName: 'settings',
				isChatInputCommand: () => true,
				options: { getSubcommand: () => 'subexecute' },
			}

			await router.handleInteractionCreate(interaction as unknown as ChatInputCommandInteraction)

			expect(commandBeforeAll).toHaveBeenCalledOnce()
			expect(subexecute).not.toHaveBeenCalled()
		})

		it('does not execute a handler for an unknown command', async () => {
			const interaction = {
				commandName: 'unknown',
				isChatInputCommand: () => true,
			}

			await router.handleInteractionCreate(interaction as unknown as ChatInputCommandInteraction)

			expect(execute).not.toHaveBeenCalled()
			expect(subexecute).not.toHaveBeenCalled()
			expect(doNotCall).not.toHaveBeenCalled()
		})

		it('does not execute a handler for an unknown subcommand', async () => {
			const interaction = {
				commandName: 'settings',
				isChatInputCommand: () => true,
				options: { getSubcommand: () => 'unknown' },
			}

			await router.handleInteractionCreate(interaction as unknown as ChatInputCommandInteraction)

			expect(commandBeforeAll).not.toHaveBeenCalled()
			expect(subexecute).not.toHaveBeenCalled()
			expect(doNotCall).not.toHaveBeenCalled()
		})
	})

	describe('CustomId actions', () => {
		it('parses customId, runs beforeAll, and executes the matching action', async () => {
			const data = ['guild-1']
			const interaction = {
				customId: buildCustomId({ namespace: 'icebreaker', action: 'toggle', data }),
				isChatInputCommand: () => false,
			}

			await router.handleInteractionCreate(interaction as unknown as Interaction)

			expect(actionBeforeAll).toHaveBeenCalledOnce()
			expect(actionBeforeAll).toHaveBeenCalledWith(interaction, context, data)
			expect(actionExecute).toHaveBeenCalledOnce()
			expect(actionExecute).toHaveBeenCalledWith(interaction, context, data)
		})

		it('skips action execution when beforeAll returns false', async () => {
			actionBeforeAll.mockResolvedValue(false)

			const interaction = {
				customId: buildCustomId({ namespace: 'icebreaker', action: 'toggle', data: ['guild-1'] }),
				isChatInputCommand: () => false,
			}

			await router.handleInteractionCreate(interaction as unknown as Interaction)

			expect(actionBeforeAll).toHaveBeenCalledOnce()
			expect(actionExecute).not.toHaveBeenCalled()
		})

		it('does nothing for an unknown action namespace', async () => {
			const interaction = {
				customId: buildCustomId({ namespace: 'nope', action: 'toggle', data: [] }),
				isChatInputCommand: () => false,
			}

			await router.handleInteractionCreate(interaction as unknown as Interaction)

			expect(actionBeforeAll).not.toHaveBeenCalled()
			expect(actionExecute).not.toHaveBeenCalled()
		})

		it('does nothing for an unknown action name', async () => {
			const interaction = {
				customId: buildCustomId({ namespace: 'icebreaker', action: 'missing', data: [] }),
				isChatInputCommand: () => false,
			}

			await router.handleInteractionCreate(interaction as unknown as Interaction)

			expect(actionBeforeAll).not.toHaveBeenCalled()
			expect(actionExecute).not.toHaveBeenCalled()
		})
	})

	it('ignores interactions that are neither chat input commands nor customId actions', async () => {
		const interaction = {
			isChatInputCommand: () => false,
		}

		await router.handleInteractionCreate(interaction as unknown as Interaction)

		expect(execute).not.toHaveBeenCalled()
		expect(subexecute).not.toHaveBeenCalled()
		expect(actionExecute).not.toHaveBeenCalled()
	})
})
