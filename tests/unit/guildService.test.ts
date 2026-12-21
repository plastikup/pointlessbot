import { beforeEach, describe, expect, it } from 'vitest'
import { GuildRepoFake } from '../fakes/guildRepo.fake'
import { GuildService } from '@/core/guilds/guildService'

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

	describe('getGuildSettings', () => {
		it('returns existing toggle settings without creating a duplicate guild', async () => {
			await repo.addGuild({
				id: 'guild-1',
				icebreakersEnabled: true,
				communityIcebreakerSubmissionsEnabled: false,
			})

			const settings = await service.getGuildSettings('guild-1')

			expect(settings).toMatchObject({
				icebreakersEnabled: true,
				communityIcebreakerSubmissionsEnabled: false,
			})
			expect(repo.guilds.size).toBe(1)
		})

		it('lazily creates the guild in the repository when it does not exist yet', async () => {
			const settings = await service.getGuildSettings('new-guild')

			expect(settings).toMatchObject({
				icebreakersEnabled: false,
				communityIcebreakerSubmissionsEnabled: false,
				icebreakersDmRemindersList: [],
			})
			expect(repo.guilds.has('new-guild')).toBe(true)
		})
	})

	describe('setGuildSettings', () => {
		it('updates only the specified toggle fields and returns updated settings', async () => {
			await service.addGuild('guild-1', {
				icebreakersEnabled: false,
				communityIcebreakerSubmissionsEnabled: false,
			})

			const updated = await service.setGuildSettings('guild-1', {
				icebreakersEnabled: true,
			})

			expect(updated).toMatchObject({
				icebreakersEnabled: true,
				communityIcebreakerSubmissionsEnabled: false,
			})
			expect(repo.updateCalls).toBe(1)

			const persisted = await service.getGuildSettings('guild-1')
			expect(persisted).toMatchObject({
				icebreakersEnabled: true,
				communityIcebreakerSubmissionsEnabled: false,
			})
		})

		it('initializes the guild if setGuildSettings is called on an unknown guild', async () => {
			const updated = await service.setGuildSettings('unseen-guild', {
				icebreakersEnabled: true,
			})

			expect(updated.icebreakersEnabled).toBe(true)
			expect(repo.guilds.has('unseen-guild')).toBe(true)
		})
	})

	describe('addUsersToIcebreakersDmRemindersList', () => {
		it('appends new users, deduplicates entries, and strips empty values', async () => {
			await service.addGuild('guild-1', {
				icebreakersDmRemindersList: ['user-1'],
			})

			const updated = await service.addUsersToIcebreakersDmRemindersList('guild-1', [
				'user-2',
				'user-1',
				'',
				'  ',
				'user-2',
			])

			expect(updated.icebreakersDmRemindersList).toEqual(['user-1', 'user-2'])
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
			const updated = await service.addUsersToIcebreakersDmRemindersList('brand-new-guild', [
				'user-1',
			])

			expect(updated.icebreakersDmRemindersList).toEqual(['user-1'])
			expect(repo.guilds.has('brand-new-guild')).toBe(true)
		})
	})

	describe('removeUsersFromIcebreakersDmRemindersList', () => {
		it('removes matching users while preserving order of remaining users', async () => {
			await service.addGuild('guild-1', {
				icebreakersDmRemindersList: ['user-1', 'user-2', 'user-3'],
			})

			const updated = await service.removeUsersFromIcebreakersDmRemindersList('guild-1', [
				'user-2',
			])

			expect(updated.icebreakersDmRemindersList).toEqual(['user-1', 'user-3'])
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
