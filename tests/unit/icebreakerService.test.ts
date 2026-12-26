
import { beforeEach, describe, expect, it } from 'vitest'
import { GuildService } from '@/core/guilds/guildService'
import { IcebreakerService } from '@/core/icebreaker/icebreakerService'
import { NewIcebreaker } from '@/infra/database/schema'
import { GuildRepoFake } from '../fakes/guildRepo.fake'
import { InMemoryIcebreakerRepository } from '../fakes/icebreakerRepo.fake'
import { IcebreakerPromptStatus } from '@/types/icebreaker.type'
import { StatusFlags } from '@/utils/failable'

describe('IcebreakerService Unit Tests', () => {
	let repo: InMemoryIcebreakerRepository
	let guildRepo: GuildRepoFake
	let guildService: GuildService
	let service: IcebreakerService

	const guildId = '000'
	const moderator = 'moderator-123'

	const createQuestion = async (
		overrides: Partial<NewIcebreaker> = {},
	) => repo.addQuestion({
		guildId,
		body: 'A perfectly valid icebreaker question',
		originalBody: 'A perfectly valid icebreaker question',
		author: 'user-123',
		status: IcebreakerPromptStatus.PENDING,
		...overrides,
	})

	beforeEach(() => {
		repo = new InMemoryIcebreakerRepository()
		guildRepo = new GuildRepoFake()
		guildService = new GuildService(guildRepo)
		service = new IcebreakerService(repo, guildService)
	})

	describe('addQuestion', () => {
		const validQuestion = {
			guildId,
			status: IcebreakerPromptStatus.PENDING,
			body: 'A perfectly valid icebreaker question',
			title: 'Test title',
			author: 'user-123',
		}

		it('should fail when icebreakers are not enabled for the guild', async () => {
			const result = await service.addQuestion(validQuestion)

			expect(result.flags).toBe(StatusFlags.Fail)
			expect(result.fail?.body).toBe('Icebreakers are not enabled for this guild.')
			expect(repo.questions).toHaveLength(0)
		})

		it('should successfully add a valid new icebreaker question', async () => {
			await guildService.setGuildSettings(guildId, { icebreakersEnabled: true })

			const result = await service.addQuestion(validQuestion)

			expect(result.flags).toBe(StatusFlags.Success)
			expect(result.body).toMatchObject({
				...validQuestion,
				originalBody: validQuestion.body,
			})
		})

		it('should fail when the icebreaker status is invalid', async () => {
			await guildService.setGuildSettings(guildId, { icebreakersEnabled: true })

			const result = await service.addQuestion({
				...validQuestion,
				status: IcebreakerPromptStatus.POSTED,
			})

			expect(result.flags).toBe(StatusFlags.Fail)
			expect(repo.questions).toHaveLength(0)
		})

		it('should fail when the title exceeds 100 characters', async () => {
			await guildService.setGuildSettings(guildId, { icebreakersEnabled: true })

			const result = await service.addQuestion({
				...validQuestion,
				title: 'a'.repeat(101),
			})

			expect(result.flags).toBe(StatusFlags.Fail)
		})

		it('should accept a title of exactly 100 characters', async () => {
			await guildService.setGuildSettings(guildId, { icebreakersEnabled: true })

			const result = await service.addQuestion({
				...validQuestion,
				title: 'a'.repeat(100),
			})

			expect(result.flags).toBe(StatusFlags.Success)
		})

		it('should fail when the prompt is shorter than 10 characters', async () => {
			await guildService.setGuildSettings(guildId, { icebreakersEnabled: true })

			const result = await service.addQuestion({
				...validQuestion,
				body: 'Too short',
			})

			expect(result.flags).toBe(StatusFlags.Fail)
		})

		it('should accept a prompt of exactly 10 characters', async () => {
			await guildService.setGuildSettings(guildId, { icebreakersEnabled: true })

			const result = await service.addQuestion({
				...validQuestion,
				body: '1234567890',
			})

			expect(result.flags).toBe(StatusFlags.Success)
		})

		it('should fail when the prompt exceeds 1000 characters', async () => {
			await guildService.setGuildSettings(guildId, { icebreakersEnabled: true })

			const result = await service.addQuestion({
				...validQuestion,
				body: 'a'.repeat(1001),
			})

			expect(result.flags).toBe(StatusFlags.Fail)
		})

		it('should accept a prompt of exactly 1000 characters', async () => {
			await guildService.setGuildSettings(guildId, { icebreakersEnabled: true })

			const result = await service.addQuestion({
				...validQuestion,
				body: 'a'.repeat(1000),
			})

			expect(result.flags).toBe(StatusFlags.Success)
		})
	})

	describe('getQuestion', () => {
		it('should successfully retrieve an existing question', async () => {
			const question = await createQuestion()

			const result = await service.getQuestion(question.id)

			expect(result.flags).toBe(StatusFlags.Success)
			expect(result.body).toEqual(question)
		})

		it('should fail when the question does not exist', async () => {
			const result = await service.getQuestion(999)

			expect(result.flags).toBe(StatusFlags.Fail)
			expect(result.fail?.body).toBe('Icebreaker not found')
		})
	})

	describe('updateQuestion', () => {
		it('should successfully update a question body', async () => {
			const question = await createQuestion()
			const newBody = 'An updated and perfectly valid question'

			const result = await service.updateQuestion({
				questionId: question.id,
				body: newBody,
			})

			expect(result.flags).toBe(StatusFlags.Success)
			expect(result.body?.body).toBe(newBody)
		})

		it('should successfully update a question title', async () => {
			const question = await createQuestion()

			const result = await service.updateQuestion({
				questionId: question.id,
				title: 'Updated title',
			})

			expect(result.flags).toBe(StatusFlags.Success)
			expect(result.body?.title).toBe('Updated title')
		})

		it('should successfully update both body and title', async () => {
			const question = await createQuestion()

			const result = await service.updateQuestion({
				questionId: question.id,
				body: 'An updated and perfectly valid question',
				title: 'Updated title',
			})

			expect(result.flags).toBe(StatusFlags.Success)
			expect(result.body).toMatchObject({
				body: 'An updated and perfectly valid question',
				title: 'Updated title',
			})
		})

		it('should fail when the question does not exist', async () => {
			const result = await service.updateQuestion({
				questionId: 999,
				body: 'An updated and perfectly valid question',
			})

			expect(result.flags).toBe(StatusFlags.Fail)
			expect(result.fail?.body).toBe('Icebreaker not found')
		})

		it('should fail when neither body nor title is provided', async () => {
			const question = await createQuestion()

			const result = await service.updateQuestion({
				questionId: question.id,
			})

			expect(result.flags).toBe(StatusFlags.Fail)
			expect(result.fail?.body).toBe('No new body nor new title provided')
		})

		it('should fail when the new body is too short', async () => {
			const question = await createQuestion()

			const result = await service.updateQuestion({
				questionId: question.id,
				body: 'Too short',
			})

			expect(result.flags).toBe(StatusFlags.Fail)
		})

		it('should fail when the new body is too long', async () => {
			const question = await createQuestion()

			const result = await service.updateQuestion({
				questionId: question.id,
				body: 'a'.repeat(1001),
			})

			expect(result.flags).toBe(StatusFlags.Fail)
		})

		it('should fail when the new title is too long', async () => {
			const question = await createQuestion()

			const result = await service.updateQuestion({
				questionId: question.id,
				title: 'a'.repeat(101),
			})

			expect(result.flags).toBe(StatusFlags.Fail)
		})
	})

	describe('getQueuedQuestions', () => {
		it('should retrieve only queued questions belonging to the guild', async () => {
			const queuedQuestions = [
				await createQuestion({ body: 'First queued question', status: IcebreakerPromptStatus.QUEUED }),
				await createQuestion({ body: 'Second queued question', status: IcebreakerPromptStatus.QUEUED }),
			]

			await createQuestion({
				guildId: '111',
				status: IcebreakerPromptStatus.QUEUED,
			})

			await createQuestion({
				guildId: '222',
				status: IcebreakerPromptStatus.QUEUED,
			})

			await createQuestion({
				status: IcebreakerPromptStatus.PENDING,
			})

			const result = await service.getQueuedQuestions(guildId)

			expect(result).toHaveLength(2)
			expect(result).toEqual(expect.arrayContaining(queuedQuestions))
		})

		it('should return an empty list when no questions are queued', async () => {
			await createQuestion({ guildId: '111', status: IcebreakerPromptStatus.QUEUED })

			const result = await service.getQueuedQuestions(guildId)

			expect(result).toEqual([])
		})
	})

	describe('markQuestionAsQueued', () => {
		it('should successfully queue a pending question', async () => {
			const question = await createQuestion()

			const result = await service.markQuestionAsQueued(question.id, moderator)

			expect(result.flags).toBe(StatusFlags.Success)
			expect(result.body).toMatchObject({
				status: IcebreakerPromptStatus.QUEUED,
				moderator,
			})
		})

		it('should fail when the question does not exist', async () => {
			const result = await service.markQuestionAsQueued(999, moderator)

			expect(result.flags).toBe(StatusFlags.Fail)
		})

		it('should fail when the question is already queued', async () => {
			const question = await createQuestion({ status: IcebreakerPromptStatus.QUEUED })

			const result = await service.markQuestionAsQueued(question.id, moderator)

			expect(result.flags).toBe(StatusFlags.Fail)
		})

		it('should fail when trying to queue a posted question', async () => {
			const question = await createQuestion({ status: IcebreakerPromptStatus.POSTED })

			const result = await service.markQuestionAsQueued(question.id, moderator)

			expect(result.flags).toBe(StatusFlags.Fail)
		})

		it('should fail when trying to queue an archived question', async () => {
			const question = await createQuestion({ status: IcebreakerPromptStatus.ARCHIVED })

			const result = await service.markQuestionAsQueued(question.id, moderator)

			expect(result.flags).toBe(StatusFlags.Fail)
		})
	})

	describe('markQuestionAsPosted', () => {
		it('should successfully mark a queued question as posted', async () => {
			const question = await createQuestion({ status: IcebreakerPromptStatus.QUEUED })

			const result = await service.markQuestionAsPosted(question.id, moderator)

			expect(result.flags).toBe(StatusFlags.Success)
			expect(result.body).toMatchObject({
				status: IcebreakerPromptStatus.POSTED,
				moderator,
			})
		})

		it('should fail when the question does not exist', async () => {
			const result = await service.markQuestionAsPosted(999, moderator)

			expect(result.flags).toBe(StatusFlags.Fail)
		})

		it('should fail when the question is already posted', async () => {
			const question = await createQuestion({ status: IcebreakerPromptStatus.POSTED })

			const result = await service.markQuestionAsPosted(question.id, moderator)

			expect(result.flags).toBe(StatusFlags.Fail)
		})

		it('should fail when trying to post an archived question', async () => {
			const question = await createQuestion({ status: IcebreakerPromptStatus.ARCHIVED })

			const result = await service.markQuestionAsPosted(question.id, moderator)

			expect(result.flags).toBe(StatusFlags.Fail)
		})

		it('should fail when trying to post a pending question', async () => {
			const question = await createQuestion({
				status: IcebreakerPromptStatus.PENDING,
			})

			const result = await service.markQuestionAsPosted(question.id, moderator)

			expect(result.flags).toBe(StatusFlags.Fail)
			expect(result.fail?.body).toBe('Question is still pending approval.')
			expect(question.status).toBe(IcebreakerPromptStatus.PENDING)
		})
	})

	describe('markQuestionAsArchived', () => {
		it('should successfully archive a pending question', async () => {
			const question = await createQuestion()

			const result = await service.markQuestionAsArchived(question.id, moderator)

			expect(result.flags).toBe(StatusFlags.Success)
			expect(result.body).toMatchObject({
				status: IcebreakerPromptStatus.ARCHIVED,
				moderator,
			})
		})

		it('should successfully archive a queued question', async () => {
			const question = await createQuestion({ status: IcebreakerPromptStatus.QUEUED })

			const result = await service.markQuestionAsArchived(question.id, moderator)

			expect(result.flags).toBe(StatusFlags.Success)
			expect(result.body?.status).toBe(IcebreakerPromptStatus.ARCHIVED)
		})

		it('should successfully archive a question without a moderator', async () => {
			const question = await createQuestion()

			const result = await service.markQuestionAsArchived(question.id)

			expect(result.flags).toBe(StatusFlags.Success)
			expect(result.body?.status).toBe(IcebreakerPromptStatus.ARCHIVED)
		})

		it('should fail when the question does not exist', async () => {
			const result = await service.markQuestionAsArchived(999, moderator)

			expect(result.flags).toBe(StatusFlags.Fail)
		})

		it('should fail when the question is already archived', async () => {
			const question = await createQuestion({ status: IcebreakerPromptStatus.ARCHIVED })

			const result = await service.markQuestionAsArchived(question.id, moderator)

			expect(result.flags).toBe(StatusFlags.Fail)
		})

		it('should fail when trying to archive a posted question', async () => {
			const question = await createQuestion({ status: IcebreakerPromptStatus.POSTED })

			const result = await service.markQuestionAsArchived(question.id, moderator)

			expect(result.flags).toBe(StatusFlags.Fail)
		})
	})
})
