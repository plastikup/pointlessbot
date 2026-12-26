import { and, desc, eq } from 'drizzle-orm'
import { IIcebreakerRepository } from '@/core/icebreaker/icebreakerRepo.interface'
import { DatabaseInstance } from '../db'
import { Icebreaker, icebreakersTable, NewIcebreaker } from '../schema'
import { IcebreakerPromptStatus } from '@/types/icebreaker.type'

export class IcebreakerRepository implements IIcebreakerRepository {
	constructor(private readonly db: DatabaseInstance) { }

	public async addQuestion(question: NewIcebreaker): Promise<Icebreaker> {
		const [newQuestion] = await this.db.insert(icebreakersTable).values(question).returning().execute()
		return newQuestion!
	}

	public async getQuestionById(questionId: number): Promise<Icebreaker | undefined> {
		const [question] = await this.db
			.select()
			.from(icebreakersTable)
			.where(eq(icebreakersTable.id, questionId))
			.execute()
		return question
	}

	public async getQuestions(guildId: string, { status, limit }: { status?: IcebreakerPromptStatus, limit?: number }): Promise<Icebreaker[]> {
		const condition = status
			? and(eq(icebreakersTable.guildId, guildId), eq(icebreakersTable.status, status))
			: eq(icebreakersTable.guildId, guildId)

		const query = this.db
			.select()
			.from(icebreakersTable)
			.where(condition)
			.orderBy(desc(icebreakersTable.createdAt))

		return limit !== undefined ? query.limit(limit).execute() : query.execute()
	}

	public async updateQuestion(questionId: number, fields: Partial<Icebreaker>): Promise<Icebreaker | undefined> {
		const [updatedQuestion] = await this.db
			.update(icebreakersTable)
			.set(fields)
			.where(eq(icebreakersTable.id, questionId))
			.returning()
			.execute()
		return updatedQuestion
	}
}
