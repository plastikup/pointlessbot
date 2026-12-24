import { beforeEach, describe, expect, it } from 'vitest'
import { GuildService } from '@/core/guilds/guildService'
import { IcebreakerService } from '@/core/icebreaker/icebreakerService'
import { NewIcebreaker } from '@/infra/database/schema'
import { GuildRepoFake } from '../fakes/guildRepo.fake'
import { InMemoryIcebreakerRepository } from '../fakes/icebreakerRepo.fake'
import { StatusFlags } from '@/utils/failable'

describe('IcebreakerService Unit Tests', () => {
	let repo: InMemoryIcebreakerRepository
	let guildRepo: GuildRepoFake
	let guildService: GuildService
	let service: IcebreakerService

	beforeEach(() => {
		repo = new InMemoryIcebreakerRepository()
		guildRepo = new GuildRepoFake()
		guildService = new GuildService(guildRepo)
		service = new IcebreakerService(repo, guildService)
	})

	describe('addQuestion', () => {
		it('should fail when icebreakers are not enabled for the guild', async () => {
			const result = await service.addQuestion('000', 'Perfectly valid test body', 'Test title')

			expect(result.flags).toBe(StatusFlags.Fail)
		})

		it('should successfully queue a valid new icebreaker question', async () => {
			await guildService.setGuildSettings('000', { icebreakersEnabled: true })

			const question = { title: 'Test title', body: 'Perfectly valid test body', guildId: '000' }
			const result = await service.addQuestion(question.guildId, question.body, question.title)

			expect(result.flags).toBe(StatusFlags.Success)
			expect(result.body).toMatchObject(question)
		})

		it('should fail queuing icebreakers when titles are too long', async () => {
			await guildService.setGuildSettings('000', { icebreakersEnabled: true })

			const question = {
				title: 'Way too long title'.repeat(10),
				body: 'Perfectly valid test body',
				guildId: '000',
			}
			const result = await service.addQuestion(question.guildId, question.body, question.title)

			expect(result.flags).toBe(StatusFlags.Fail)
		})

		it('should fail queuing icebreakers when prompts are too short', async () => {
			await guildService.setGuildSettings('000', { icebreakersEnabled: true })

			const question = { title: 'Test title', body: 'Too short', guildId: '000' }
			const result = await service.addQuestion(question.guildId, question.body, question.title)

			expect(result.flags).toBe(StatusFlags.Fail)
		})

		it('should fail queuing icebreakers when prompts are too long', async () => {
			await guildService.setGuildSettings('000', { icebreakersEnabled: true })

			const question = {
				title: 'Test title',
				body: 'Way too long prompt'.repeat(100),
				guildId: '000',
			}
			const result = await service.addQuestion(question.guildId, question.body, question.title)

			expect(result.flags).toBe(StatusFlags.Fail)
		})
	})

	describe('getQueuedQuestions', () => {
		it('should successfully retrieve queued icebreaker questions in the guild', async () => {
			const currentGuildIcebreakers: NewIcebreaker[] = [
				{ body: 'Icebreaker body', guildId: '000' },
				{ body: 'Another icebreaker body', guildId: '000' },
			]
			const otherGuildIcebreakers: NewIcebreaker[] = [
				{ body: 'Icebreaker body', guildId: '111' },
				{ body: 'Another icebreaker body', guildId: '222' },
			]

			for (const question of [...currentGuildIcebreakers, ...otherGuildIcebreakers]) {
				await repo.addQuestion(question)
			}

			const result = await service.getQueuedQuestions('000')
			expect(result).toEqual(
				expect.arrayContaining(
					currentGuildIcebreakers.map(question => expect.objectContaining(question)),
				),
			)
		})

		it('should retrieve an empty list when no icebreaker questions are queued in the guild', async () => {
			const otherGuildIcebreakers: NewIcebreaker[] = [
				{ body: 'Icebreaker body', guildId: '111' },
				{ body: 'Another icebreaker body', guildId: '222' },
			]

			for (const question of otherGuildIcebreakers) {
				await repo.addQuestion(question)
			}

			const result = await service.getQueuedQuestions('000')
			expect(result).toEqual([])
		})
	})

	describe('markQuestionAsPosted', () => {
		it('should successfully mark the next icebreaker in queue as posted and remove it from the guild queue', async () => {
			const oldIcebreaker: NewIcebreaker = { body: 'Icebreaker body', guildId: '000' }
			const recentIcebreaker: NewIcebreaker = { body: 'Recent icebreaker body', guildId: '000' }

			await repo.addQuestion(oldIcebreaker)
			await new Promise(resolve => setTimeout(resolve, 10))
			await repo.addQuestion(recentIcebreaker)

			const result = await service.markQuestionAsPosted('NEXT_IN_QUEUE', '000')
			const newQueue = await service.getQueuedQuestions('000')

			expect(result.flags).toBe(StatusFlags.Success)
			expect(newQueue).toEqual([expect.objectContaining(oldIcebreaker)])
		})

		it('should return failure when trying to mark the next icebreaker in queue when queue is empty', async () => {
			const result = await service.markQuestionAsPosted('NEXT_IN_QUEUE', '000')
			expect(result.flags).toBe(StatusFlags.Fail)
		})

		it('should successfully mark an icebreaker as posted by its ID and remove it from the guild queue', async () => {
			const question = await repo.addQuestion({ body: 'Icebreaker body', guildId: '000' })

			const result = await service.markQuestionAsPosted(question.id)
			const newQueue = await service.getQueuedQuestions('000')

			expect(result.flags).toBe(StatusFlags.Success)
			expect(newQueue).toEqual([])
		})

		it('should return failure when trying to mark a non-existing icebreaker as posted', async () => {
			const result = await service.markQuestionAsPosted(0)
			expect(result.flags).toBe(StatusFlags.Fail)
		})
	})
})
