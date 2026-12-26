
import { Icebreaker, NewIcebreaker } from '@/infra/database/schema'
import { IIcebreakerRepository } from '@/core/icebreaker/icebreakerRepo.interface'
import { IcebreakerPromptStatus } from '@/types/icebreaker.type'

export class InMemoryIcebreakerRepository implements IIcebreakerRepository {
	public questions: Icebreaker[] = []
	private nextId = 1

	public async addQuestion(question: NewIcebreaker): Promise<Icebreaker> {
		const now = new Date()

		const newQuestion: Icebreaker = {
			id: this.nextId++,
			title: null,
			moderator: null,
			status: IcebreakerPromptStatus.PENDING,
			createdAt: now,
			updatedAt: now,
			...question,
		}

		this.questions.push(newQuestion)
		return newQuestion
	}

	public async getQuestionById(questionId: number): Promise<Icebreaker | undefined> {
		return this.questions.find(question => question.id === questionId)
	}

	public async getQuestions(
		guildId: string,
		{ status, limit }: { status?: IcebreakerPromptStatus; limit?: number } = {},
	): Promise<Icebreaker[]> {
		const filtered = this.questions
			.filter(question =>
				question.guildId === guildId &&
				(status === undefined || question.status === status),
			)
			.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())

		return limit !== undefined ? filtered.slice(0, limit) : filtered
	}

	public async updateQuestion(
		questionId: number,
		fields: Partial<Icebreaker>,
	): Promise<Icebreaker | undefined> {
		const question = await this.getQuestionById(questionId)
		if (!question) return undefined

		Object.assign(question, {
			...fields,
			updatedAt: new Date(),
		})

		return question
	}
}
