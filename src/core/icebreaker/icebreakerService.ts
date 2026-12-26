import { Icebreaker } from '@/infra/database/schema'
import { IcebreakerPromptStatus } from '@/types/icebreaker.type'
import { fail, Failable, isSuccess, success } from '@/utils/failable'
import { GuildService } from '../guilds/guildService'
import { IIcebreakerRepository } from './icebreakerRepo.interface'


const checkIcebreakerConstraints = (body?: string, title?: string): Failable<void> => {
	// icebreaker title length is defined by Discord's thread title max length
	// whereas the icebreaker prompt length is purely arbitrary
	if (title && title.length > 100) return fail({ body: 'Icebreaker title must be 100 characters or less' })
	if (body && body.length < 10) return fail({ body: 'Icebreaker prompt must be at least 10 characters' })
	if (body && body.length > 1000) return fail({ body: 'Icebreaker prompt must be at most 1000 characters' })
	return success()
}

export class IcebreakerService {
	constructor(
		private readonly repo: IIcebreakerRepository,
		private readonly guildService: GuildService,
	) { }

	/** Adds a new icebreaker question to the queue. Verifies prompt validity and guild icebreaker settings. Posts prompt to the admin review queue */
	public async addQuestion({ guildId, status, body, title, author }: {
		guildId: string;
		status: IcebreakerPromptStatus;
		body: string;
		title?: string;
		author: string;
	}): Promise<Failable<Icebreaker>> {
		// verify with guild setup
		const guildSettings = await this.guildService.getGuildSettings(guildId)
		if (!guildSettings.icebreakersEnabled) return fail({ body: 'Icebreakers are not enabled for this guild.' })

		// verify status is valid
		if (status !== IcebreakerPromptStatus.PENDING && status !== IcebreakerPromptStatus.QUEUED) return fail({ body: 'Invalid icebreaker status' })

		// check for discord constraints
		const res = checkIcebreakerConstraints(body, title)
		if (!isSuccess(res)) return res

		const icebreaker = await this.repo.addQuestion({ guildId, body, originalBody: body, title, status, author })
		return success(icebreaker)
	}

	/** Retrieves a question by its ID */
	public async getQuestion(questionId: number): Promise<Failable<Icebreaker>> {
		const question = await this.repo.getQuestionById(questionId)
		if (!question) return fail({ body: 'Icebreaker not found' })
		return success(question)
	}

	public async updateQuestion({ questionId, body, title }: { questionId: number; body?: string; title?: string }): Promise<Failable<Icebreaker>> {
		const question = await this.repo.getQuestionById(questionId)
		if (!question) return fail({ body: 'Icebreaker not found' })

		// check for new body or title
		if (body === undefined && title === undefined) return fail({ body: 'No new body nor new title provided' })

		// check for discord constraints
		const res = checkIcebreakerConstraints(body, title)
		if (!isSuccess(res)) return res

		const updatedQuestion = await this.repo.updateQuestion(questionId, { body, title })
		if (!updatedQuestion) return fail({ body: 'Failed to update icebreaker' })
		return success(updatedQuestion)
	}

	/** Returns the queued icebreaker questions for a guild */
	public async getQueuedQuestions(guildId: string): Promise<Icebreaker[]> {
		const questions = await this.repo.getQuestions(guildId, { status: IcebreakerPromptStatus.QUEUED })
		return questions
	}

	/** Marks a question as queued */
	public async markQuestionAsQueued(questionId: number, moderator: string): Promise<Failable<Icebreaker>> {
		// check for existence
		const question = await this.repo.getQuestionById(questionId)
		if (!question) return fail({ body: 'Icebreaker question not found.' })
		// check for validity
		if (question.status === IcebreakerPromptStatus.QUEUED) return fail({ body: 'Question is already queued.' })
		if (question.status === IcebreakerPromptStatus.POSTED) return fail({ body: 'Cannot queue a posted question.' })
		if (question.status === IcebreakerPromptStatus.ARCHIVED) return fail({ body: 'Cannot queue an archived question.' })

		// update status
		const updatedQuestion = await this.repo.updateQuestion(questionId, { status: IcebreakerPromptStatus.QUEUED, moderator })
		if (!updatedQuestion) return fail({ body: 'Failed to update question status.' })
		return success(updatedQuestion)
	}

	/** Marks a question as posted */
	public async markQuestionAsPosted(questionId: number, moderator: string): Promise<Failable<Icebreaker>> {
		// check for existence
		const question = await this.repo.getQuestionById(questionId)
		if (!question) return fail({ body: 'Icebreaker question not found.' })
		// check for validity
		if (question.status === IcebreakerPromptStatus.PENDING) return fail({ body: 'Question is still pending approval.' })
		if (question.status === IcebreakerPromptStatus.POSTED) return fail({ body: 'Question is already posted.' })
		if (question.status === IcebreakerPromptStatus.ARCHIVED) return fail({ body: 'Cannot post an archived question.' })

		// update status
		const updatedQuestion = await this.repo.updateQuestion(questionId, { status: IcebreakerPromptStatus.POSTED, moderator })
		if (!updatedQuestion) return fail({ body: 'Failed to update question status.' })
		return success(updatedQuestion)
	}

	/** Marks a question as archived. Moderator is optional here because the system can auto-archive without a moderator. */
	public async markQuestionAsArchived(questionId: number, moderator?: string): Promise<Failable<Icebreaker>> {
		// check for existence
		const question = await this.repo.getQuestionById(questionId)
		if (!question) return fail({ body: 'Icebreaker question not found.' })
		// check for validity
		if (question.status === IcebreakerPromptStatus.ARCHIVED) return fail({ body: 'Question is already archived.' })
		if (question.status === IcebreakerPromptStatus.POSTED) return fail({ body: 'Cannot archive a posted question.' }) // todo: decide whether to allow archiving posted questions

		// update status
		const updatedQuestion = await this.repo.updateQuestion(questionId, { status: IcebreakerPromptStatus.ARCHIVED, moderator })
		if (!updatedQuestion) return fail({ body: 'Failed to update question status.' })
		return success(updatedQuestion)
	}
}
