import { Icebreaker, NewIcebreaker } from '@/infra/database/schema'
import { IIcebreakerRepository } from '@/core/icebreaker/icebreakerRepo.interface'
import { IcebreakerPromptStatus } from '@/types/icebreaker.type'

export class InMemoryIcebreakerRepository implements IIcebreakerRepository {
	public questions: Icebreaker[] = []
	private nextId = 1

	public async addQuestion(question: NewIcebreaker): Promise<Icebreaker> {
		const newQuestion: Icebreaker = {
			id: this.nextId++,
			title: null,
			options: [],
			status: IcebreakerPromptStatus.QUEUED,
			createdAt: new Date(),
			...question,
		}
		this.questions.push(newQuestion)
		return newQuestion
	}

	public async getQuestions(
		guildId: string,
		{ status, limit }: { status?: IcebreakerPromptStatus; limit?: number } = {},
	): Promise<Icebreaker[]> {
		const filtered = this.questions
			.filter(q => q.guildId === guildId && (status === undefined || q.status === status))
			.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())

		return limit !== undefined ? filtered.slice(0, limit) : filtered
	}

	public async updateQuestionStatus(
		questionId: number,
		status: IcebreakerPromptStatus,
	): Promise<Icebreaker | undefined> {
		const question = this.questions.find(q => q.id === questionId)
		if (!question) return undefined

		question.status = status
		return question
	}
}
