import { Icebreaker, NewIcebreaker } from '@/infra/database/schema'
import { IcebreakerPromptStatus } from '@/types/icebreaker.type'

export interface IIcebreakerRepository {
	/** Adds a new question to the queue */
	addQuestion(question: NewIcebreaker): Promise<Icebreaker>
	/** Gets a question by its ID */
	getQuestionById(questionId: number): Promise<Icebreaker | undefined>
	/** Gets queued questions for a guild */
	getQuestions(guildId: string, { status, limit }: { status?: IcebreakerPromptStatus, limit?: number }): Promise<Icebreaker[]>
	/** Update a prompt status */
	updateQuestion(questionId: number, fields: Partial<Icebreaker>): Promise<Icebreaker | undefined>
}
