import { Action } from "@/types/action.type"
import { adminOnly } from "../../utils/adminOnly"
import { fail, isSuccess, success } from "@/utils/failable"
import { buildEditIcebreakerModal, buildPendingReviewIcebreakerComponents } from "./buildPendingComponents"
import { IcebreakerPromptStatus } from "@/types/icebreaker.type"
import { ComponentType } from "discord.js"


export const PENDING_ICEBREAKER_NAMESPACE = 'pending-icebreaker' as const
export enum PendingIcebreakerAction {
	Reject = 'reject',
	Edit = 'edit',
	Save = 'save',
	Approve = 'approve',
	SwitchView = 'switch-view',
}

/** Use this to transform a view string into a {@link DiffView}. When no input is provided, or the provided view is not recognized, {@link DiffView.Unified} becomes the default view. */
export const applyView = (view?: string | undefined) => view === DiffView.Split ? DiffView.Split : DiffView.Unified
export enum DiffView {
	Unified = 'unified',
	Split = 'split',
}


export const pendingIcebreakerAction: Action = {
	data: { namespace: PENDING_ICEBREAKER_NAMESPACE },

	beforeAll: async (interaction, context, [target]) => {
		// verify if is admin
		const adminRes = await adminOnly(interaction)
		if (!isSuccess(adminRes)) return adminRes

		// verify target existence
		if (!target) return fail({ body: 'No icebreaker was provided' })
		const icebreakerId = Number(target)
		const icebreakerRes = await context.icebreakerService.getQuestion(icebreakerId)
		if (!isSuccess(icebreakerRes)) return icebreakerRes
		const { body: icebreaker } = icebreakerRes

		// verify icebreaker status
		if (icebreaker.status !== IcebreakerPromptStatus.PENDING) return fail({ body: 'This icebreaker is no longer pending for review.' })

		return success()
	},

	actions: {
		[PendingIcebreakerAction.Reject]: async (interaction, context, [target, view]) => {
			const icebreakerId = Number(target)

			// verify interaction type
			if (!interaction.isButton()) return fail({ body: 'This action is only available in a button interaction.' })

			// reject the icebreaker
			const updatedIcebreakerRes = await context.icebreakerService.markQuestionAsArchived(icebreakerId, interaction.user.id)
			if (!isSuccess(updatedIcebreakerRes)) return updatedIcebreakerRes
			const { body: updatedIcebreaker } = updatedIcebreakerRes

			// update parent message
			const components = buildPendingReviewIcebreakerComponents(interaction, updatedIcebreaker, applyView(view))
			await interaction.update({ components })

			return success()
		},
		[PendingIcebreakerAction.Edit]: async (interaction, context, [target, view]) => {
			const icebreakerId = Number(target)
			const icebreaker = (await context.icebreakerService.getQuestion(icebreakerId)).body! // already guaranteed to exist due to beforeAll

			// verify interaction type
			if (!interaction.isButton()) return fail({ body: 'This action is only available in a button interaction.' })

			// bring up icebreaker editing modal
			const modal = buildEditIcebreakerModal(icebreaker, applyView(view))
			await interaction.showModal(modal)

			return success()
		},
		[PendingIcebreakerAction.Approve]: async (interaction, context, [target, view]) => {
			const icebreakerId = Number(target)

			// verify interaction type
			if (!interaction.isButton()) return fail({ body: 'This action is only available in a button interaction.' })

			// approve the icebreaker
			const updatedIcebreakerRes = await context.icebreakerService.markQuestionAsQueued(icebreakerId, interaction.user.id)
			if (!isSuccess(updatedIcebreakerRes)) return updatedIcebreakerRes
			const { body: updatedIcebreaker } = updatedIcebreakerRes

			// update parent message
			const components = buildPendingReviewIcebreakerComponents(interaction, updatedIcebreaker, applyView(view))
			await interaction.update({ components })

			return success()
		},
		[PendingIcebreakerAction.Save]: async (interaction, context, [target, view]) => {
			const icebreakerId = Number(target)

			// verify interaction type
			if (!interaction.isModalSubmit()) return fail({ body: 'This action is only available in a modal submit interaction.' })
			if (!interaction.isFromMessage()) return fail({ body: 'Parent message not found' })

			// extract
			const { title, body } = Object.fromEntries(interaction.fields.fields)
			if (!title) return fail({ body: 'Title not found' })
			if (!body) return fail({ body: 'Body not found' })
			if (title.type !== ComponentType.TextInput) return fail({ body: 'Cannot parse title' })
			if (body.type !== ComponentType.TextInput) return fail({ body: 'Cannot parse body' })

			// save the edited icebreaker
			const newIcebreakerConfig = { questionId: icebreakerId, body: body.value, title: title.value }
			const newIcebreakerRes = await context.icebreakerService.updateQuestion(newIcebreakerConfig)
			if (!isSuccess(newIcebreakerRes)) return newIcebreakerRes
			const { body: newIcebreaker } = newIcebreakerRes

			// update parent message
			const components = buildPendingReviewIcebreakerComponents(interaction, newIcebreaker, applyView(view))
			await interaction.update({ components })

			return success()
		},
		[PendingIcebreakerAction.SwitchView]: async (interaction, context, [target, view]) => {
			const icebreakerId = Number(target)
			const icebreaker = (await context.icebreakerService.getQuestion(icebreakerId)).body! // already guaranteed to exist due to beforeAll

			// verify interaction type
			if (!interaction.isButton()) return fail({ body: 'This action is only available in a button interaction.' })

			// flip view mode
			const newView = view === DiffView.Unified ? DiffView.Split : DiffView.Unified
			const components = buildPendingReviewIcebreakerComponents(interaction, icebreaker, newView)
			await interaction.update({ components })

			return success()
		},
	},
}
