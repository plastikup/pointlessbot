import { CacheType, MessageComponentInteraction, ModalSubmitInteraction } from 'discord.js'
import { AppContext } from './context.type'

export type ActionInteraction<Cached extends CacheType = CacheType> = MessageComponentInteraction<Cached> | ModalSubmitInteraction<Cached>

type ActionExecute = (interaction: ActionInteraction, context: AppContext, data: string[]) => Promise<void>

interface ActionData {
	namespace: string
}

export interface Action {
	data: ActionData
	actions: Record<string, ActionExecute>
	beforeAll?: (interaction: ActionInteraction, context: AppContext, data: string[]) => Promise<boolean>
}
