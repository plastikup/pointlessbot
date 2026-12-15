import { beforeEach, describe, expect, it } from 'vitest'
import { GuildRepoFake } from '../fakes/guildRepo.fake'
import { GuildService } from '../../src/core/guilds/guildService'

describe('GuildService', () => {
	let repo: GuildRepoFake
	let service: GuildService

	beforeEach(() => {
		repo = new GuildRepoFake()
		service = new GuildService(repo)
	})

	describe('addGuild', () => {
		it('creates a guild with default values when no options are passed', async () => {
			const created = await service.addGuild('guild-1')

			expect(created.id).toBe('guild-1')
			expect(created.icebreakersEnabled).toBe(false)
			expect(created.communityIcebreakerSubmissionsEnabled).toBe(false)
			expect(created.icebreakersDmRemindersList).toEqual([])
		})

		it('creates a guild with provided initial options', async () => {
			const created = await service.addGuild('guild-1', {
				icebreakersEnabled: true,
			})

			expect(created.icebreakersEnabled).toBe(true)
			expect(created.communityIcebreakerSubmissionsEnabled).toBe(false)
		})
	})

	describe('getGuildToggleSettings', () => {
		it('returns existing toggle settings without creating a duplicate guild', async () => {
			await repo.addGuild({
				id: 'guild-1',
				icebreakersEnabled: true,
				communityIcebreakerSubmissionsEnabled: false,
			})

			const settings = await service.getGuildToggleSettings('guild-1')

			expect(settings).toEqual({
				icebreakersEnabled: true,
				communityIcebreakerSubmissionsEnabled: false,
			})
		})

		it('lazily creates the guild in the repository when it does not exist yet', async () => {
			const settings = await service.getGuildToggleSettings('new-guild')

			expect(settings).toEqual({
				icebreakersEnabled: false,
				communityIcebreakerSubmissionsEnabled: false,
			})
			expect(repo.guilds.has('new-guild')).toBe(true)
		})
	})

	describe('setGuildToggleSettings', () => {
		it('updates only the specified toggle fields', async () => {
			await service.addGuild('guild-1', {
				icebreakersEnabled: false,
				communityIcebreakerSubmissionsEnabled: false,
			})

			await service.setGuildToggleSettings('guild-1', { icebreakersEnabled: true })

			const updated = await service.getGuildToggleSettings('guild-1')
			expect(updated).toEqual({
				icebreakersEnabled: true,
				communityIcebreakerSubmissionsEnabled: false,
			})
		})

		it('initializes the guild if setGuildToggleSettings is called on an unknown guild', async () => {
			await service.setGuildToggleSettings('unseen-guild', { icebreakersEnabled: true })

			const settings = await service.getGuildToggleSettings('unseen-guild')
			expect(settings.icebreakersEnabled).toBe(true)
		})

		it('skips repository writes when given an empty update object', async () => {
			await service.addGuild('guild-1')

			await service.setGuildToggleSettings('guild-1', {})

			expect(repo.updateCalls).toBe(0)
		})
	})

	describe('addUsersToIcebreakersDmRemindersList', () => {
		it('appends new users, deduplicates entries, and strips empty values', async () => {
			await service.addGuild('guild-1', {
				icebreakersDmRemindersList: ['user-1'],
			})

			await service.addUsersToIcebreakersDmRemindersList('guild-1', [
				'user-2',
				'user-1',
				'',
				'  ',
				'user-2',
			])

			const list = await repo.getIcebreakersDmRemindersList('guild-1')
			expect(list).toEqual(['user-1', 'user-2'])
			expect(repo.updateCalls).toBe(1)
		})

		it('skips repository update when all passed users are already subscribed', async () => {
			await service.addGuild('guild-1', {
				icebreakersDmRemindersList: ['user-1', 'user-2'],
			})

			await service.addUsersToIcebreakersDmRemindersList('guild-1', ['user-1'])

			expect(repo.updateCalls).toBe(0)
		})

		it('initializes the guild if adding reminders on a brand-new server', async () => {
			await service.addUsersToIcebreakersDmRemindersList('brand-new-guild', ['user-1'])

			const list = await repo.getIcebreakersDmRemindersList('brand-new-guild')
			expect(list).toEqual(['user-1'])
		})
	})

	describe('removeUsersFromIcebreakersDmRemindersList', () => {
		it('removes matching users while preserving order of remaining users', async () => {
			await service.addGuild('guild-1', {
				icebreakersDmRemindersList: ['user-1', 'user-2', 'user-3'],
			})

			await service.removeUsersFromIcebreakersDmRemindersList('guild-1', ['user-2'])

			const list = await repo.getIcebreakersDmRemindersList('guild-1')
			expect(list).toEqual(['user-1', 'user-3'])
			expect(repo.updateCalls).toBe(1)
		})

		it('skips repository update when none of the target users are in the list', async () => {
			await service.addGuild('guild-1', {
				icebreakersDmRemindersList: ['user-1'],
			})

			await service.removeUsersFromIcebreakersDmRemindersList('guild-1', ['user-99'])

			expect(repo.updateCalls).toBe(0)
		})
	})
})
