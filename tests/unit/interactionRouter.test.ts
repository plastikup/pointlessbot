import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MessageFlags, type ChatInputCommandInteraction, type Interaction } from 'discord.js'
import type { AppContext } from '@/types/context.type'
import type { Command } from '@/types/command.type'
import type { Action } from '@/types/action.type'
import { buildCustomId } from '@/core/customId'
import { fail, StatusFlags, success } from '@/utils/failable'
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

	const reply = vi.fn()
	const editReply = vi.fn()
	const followUp = vi.fn()

	const makeRepliableInteraction = (overrides: Record<string, unknown> = {}) => ({
		id: 'interaction-1',
		isChatInputCommand: () => false,
		isRepliable: () => true,
		deferred: false,
		replied: false,
		reply,
		editReply,
		followUp,
		toString: () => 'MockInteraction',
		...overrides,
	})

	beforeEach(() => {
		vi.clearAllMocks()

		commandBeforeAll.mockResolvedValue(success())
		actionBeforeAll.mockResolvedValue(success())

		execute.mockResolvedValue(success('Command ok'))
		subexecute.mockResolvedValue(success('Subcommand ok'))
		actionExecute.mockResolvedValue(success('Action ok'))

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
		it('finds, executes a command, and replies with the result body', async () => {
			const interaction = makeRepliableInteraction({
				commandName: 'ping',
				isChatInputCommand: () => true,
			})

			await router.handleInteractionCreate(interaction as unknown as ChatInputCommandInteraction)

			expect(execute).toHaveBeenCalledOnce()
			expect(execute).toHaveBeenCalledWith(interaction, context)
			expect(reply).toHaveBeenCalledWith({
				content: 'Command ok',
				flags: [MessageFlags.Ephemeral],
			})
		})

		it('runs beforeAll and executes a subcommand when allowed', async () => {
			const interaction = makeRepliableInteraction({
				commandName: 'settings',
				isChatInputCommand: () => true,
				options: { getSubcommand: () => 'subexecute' },
			})

			await router.handleInteractionCreate(interaction as unknown as ChatInputCommandInteraction)

			expect(commandBeforeAll).toHaveBeenCalledOnce()
			expect(commandBeforeAll).toHaveBeenCalledWith(interaction, context)
			expect(subexecute).toHaveBeenCalledOnce()
			expect(subexecute).toHaveBeenCalledWith(interaction, context)
			expect(doNotCall).not.toHaveBeenCalled()
			expect(reply).toHaveBeenCalledWith({
				content: 'Subcommand ok',
				flags: [MessageFlags.Ephemeral],
			})
		})

		it('skips subcommand execution and replies with failure when beforeAll fails', async () => {
			commandBeforeAll.mockResolvedValue(fail({ body: 'Not allowed', log: 'forbidden' }))

			const interaction = makeRepliableInteraction({
				commandName: 'settings',
				isChatInputCommand: () => true,
				options: { getSubcommand: () => 'subexecute' },
			})

			await router.handleInteractionCreate(interaction as unknown as ChatInputCommandInteraction)

			expect(commandBeforeAll).toHaveBeenCalledOnce()
			expect(subexecute).not.toHaveBeenCalled()
			expect(reply).toHaveBeenCalledWith({
				content: 'Not allowed',
				flags: [MessageFlags.Ephemeral],
			})
		})

		it('returns an internal failure reply for an unknown command', async () => {
			const interaction = makeRepliableInteraction({
				commandName: 'unknown',
				isChatInputCommand: () => true,
			})

			await router.handleInteractionCreate(interaction as unknown as ChatInputCommandInteraction)

			expect(execute).not.toHaveBeenCalled()
			expect(subexecute).not.toHaveBeenCalled()
			expect(doNotCall).not.toHaveBeenCalled()
			expect(reply).toHaveBeenCalledWith({
				content: 'No chat input handler found for unknown',
				flags: [MessageFlags.Ephemeral],
			})
		})

		it('returns an internal failure reply for an unknown subcommand', async () => {
			const interaction = makeRepliableInteraction({
				commandName: 'settings',
				isChatInputCommand: () => true,
				options: { getSubcommand: () => 'unknown' },
			})

			await router.handleInteractionCreate(interaction as unknown as ChatInputCommandInteraction)

			expect(commandBeforeAll).not.toHaveBeenCalled()
			expect(subexecute).not.toHaveBeenCalled()
			expect(doNotCall).not.toHaveBeenCalled()
			expect(reply).toHaveBeenCalledWith({
				content: 'No chat input subcommand handler function found for settings unknown',
				flags: [MessageFlags.Ephemeral],
			})
		})
	})

	describe('CustomId actions', () => {
		it('parses customId, runs beforeAll, and executes the matching action', async () => {
			const data = ['guild-1']
			const interaction = makeRepliableInteraction({
				customId: buildCustomId({ namespace: 'icebreaker', action: 'toggle', data }),
			})

			await router.handleInteractionCreate(interaction as unknown as Interaction)

			expect(actionBeforeAll).toHaveBeenCalledOnce()
			expect(actionBeforeAll).toHaveBeenCalledWith(interaction, context, data)
			expect(actionExecute).toHaveBeenCalledOnce()
			expect(actionExecute).toHaveBeenCalledWith(interaction, context, data)
			expect(reply).toHaveBeenCalledWith({
				content: 'Action ok',
				flags: [MessageFlags.Ephemeral],
			})
		})

		it('skips action execution and replies with failure when beforeAll fails', async () => {
			actionBeforeAll.mockResolvedValue(fail({ body: 'Action blocked', log: 'blocked' }))

			const interaction = makeRepliableInteraction({
				customId: buildCustomId({ namespace: 'icebreaker', action: 'toggle', data: ['guild-1'] }),
			})

			await router.handleInteractionCreate(interaction as unknown as Interaction)

			expect(actionBeforeAll).toHaveBeenCalledOnce()
			expect(actionExecute).not.toHaveBeenCalled()
			expect(reply).toHaveBeenCalledWith({
				content: 'Action blocked',
				flags: [MessageFlags.Ephemeral],
			})
		})

		it('replies with internal failure for an unknown action namespace', async () => {
			const interaction = makeRepliableInteraction({
				customId: buildCustomId({ namespace: 'nope', action: 'toggle', data: [] }),
			})

			await router.handleInteractionCreate(interaction as unknown as Interaction)

			expect(actionBeforeAll).not.toHaveBeenCalled()
			expect(actionExecute).not.toHaveBeenCalled()
			expect(reply).toHaveBeenCalledWith({
				content: 'No action namespace found for nope',
				flags: [MessageFlags.Ephemeral],
			})
		})

		it('replies with internal failure for an unknown action name', async () => {
			const interaction = makeRepliableInteraction({
				customId: buildCustomId({ namespace: 'icebreaker', action: 'missing', data: [] }),
			})

			await router.handleInteractionCreate(interaction as unknown as Interaction)

			expect(actionBeforeAll).not.toHaveBeenCalled()
			expect(actionExecute).not.toHaveBeenCalled()
			expect(reply).toHaveBeenCalledWith({
				content: 'No action handler found for missing',
				flags: [MessageFlags.Ephemeral],
			})
		})

		it('replies with failure when customId cannot be parsed', async () => {
			const interaction = makeRepliableInteraction({
				customId: 'not-a-valid-custom-id',
			})

			await router.handleInteractionCreate(interaction as unknown as Interaction)

			expect(actionBeforeAll).not.toHaveBeenCalled()
			expect(actionExecute).not.toHaveBeenCalled()
			expect(reply).toHaveBeenCalledOnce()
		})
	})

	describe('Result interpretation and error handling', () => {
		it('edits a deferred interaction instead of replying', async () => {
			const interaction = makeRepliableInteraction({
				commandName: 'ping',
				isChatInputCommand: () => true,
				deferred: true,
			})

			await router.handleInteractionCreate(interaction as unknown as ChatInputCommandInteraction)

			expect(editReply).toHaveBeenCalledWith({ content: 'Command ok' })
			expect(reply).not.toHaveBeenCalled()
			expect(followUp).not.toHaveBeenCalled()
		})

		it('follows up ephemerally when interaction is already replied', async () => {
			const interaction = makeRepliableInteraction({
				commandName: 'ping',
				isChatInputCommand: () => true,
				replied: true,
			})

			await router.handleInteractionCreate(interaction as unknown as ChatInputCommandInteraction)

			expect(followUp).toHaveBeenCalledWith({
				content: 'Command ok',
				flags: [MessageFlags.Ephemeral],
			})
			expect(reply).not.toHaveBeenCalled()
			expect(editReply).not.toHaveBeenCalled()
		})

		it('converts thrown dispatch errors into an InternalFail reply', async () => {
			execute.mockRejectedValueOnce(new Error('boom'))
			const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

			const interaction = makeRepliableInteraction({
				commandName: 'ping',
				isChatInputCommand: () => true,
			})

			await router.handleInteractionCreate(interaction as unknown as ChatInputCommandInteraction)

			expect(reply).toHaveBeenCalledWith({
				content: 'Internal error',
				flags: [MessageFlags.Ephemeral],
			})
			expect(errorSpy).toHaveBeenCalledWith(
				'Internal fail result',
				expect.objectContaining({ flags: StatusFlags.InternalFail }),
			)
			errorSpy.mockRestore()
		})

		it('skips replying when interaction is not repliable', async () => {
			const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
			const interaction = makeRepliableInteraction({
				commandName: 'ping',
				isChatInputCommand: () => true,
				isRepliable: () => false,
			})

			await router.handleInteractionCreate(interaction as unknown as ChatInputCommandInteraction)

			expect(reply).not.toHaveBeenCalled()
			expect(warnSpy).toHaveBeenCalledOnce()
			warnSpy.mockRestore()
		})

		it('swallows errors thrown while replying', async () => {
			reply.mockRejectedValueOnce(new Error('discord api down'))
			const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

			const interaction = makeRepliableInteraction({
				commandName: 'ping',
				isChatInputCommand: () => true,
			})

			await expect(
				router.handleInteractionCreate(interaction as unknown as ChatInputCommandInteraction),
			).resolves.toBeUndefined()

			expect(errorSpy).toHaveBeenCalledWith(
				'Failed to interpret command result for interaction interaction-1:',
				expect.any(Error),
			)
			errorSpy.mockRestore()
		})

		it('handles unsupported interactions with a fail result', async () => {
			const interaction = makeRepliableInteraction()

			await router.handleInteractionCreate(interaction as unknown as Interaction)

			expect(execute).not.toHaveBeenCalled()
			expect(subexecute).not.toHaveBeenCalled()
			expect(actionExecute).not.toHaveBeenCalled()
			expect(reply).toHaveBeenCalledWith({
				content: 'Unsupported interaction type',
				flags: [MessageFlags.Ephemeral],
			})
		})
	})
})
