import { ComponentsV2Builder } from "@/bot/ui/componentsV2Builder"
import { buildCustomId } from "@/core/customId"
import { ButtonStyle, Interaction, TextInputStyle, time, TimestampStyles } from "discord.js"
import { DiffView, PENDING_ICEBREAKER_NAMESPACE, PendingIcebreakerAction } from "./pendingIcebreaker"
import { Icebreaker } from "@/infra/database/schema"
import { IcebreakerPromptStatus } from "@/types/icebreaker.type"
import { diff } from "@/utils/diff"


export const buildPendingReviewIcebreakerComponents = (interaction: Interaction, icebreaker: Icebreaker, view: DiffView) =>
	ComponentsV2Builder('message').container({}, c => c
		.section({}, c => {
			let header =
				  `### 🧊 New icebreaker submission`
				+ `\n**By**: <@${interaction.user.id}> (@${interaction.user.username})`
				+ `\n**Title**: ${icebreaker.title ?? '*None provided*'}`
				+ `\n**Status**: ${icebreaker.status}`
			if (icebreaker.moderator) {
				const action = icebreaker.status === IcebreakerPromptStatus.QUEUED ? 'Approved' : 'Rejected'
				header += `\n**${action} by <@${icebreaker.moderator}> on ${time(icebreaker.updatedAt, TimestampStyles.ShortDateMediumTime)}**`
			}
			c.textDisplay({ content: header })

			const unmodified = icebreaker.originalBody === icebreaker.body
			if (view === DiffView.Split) {
				c.textDisplay({ content: `Submitted version:\n\`\`\`diff\n${icebreaker.originalBody}\n\`\`\`` })
				c.textDisplay({ content: `Your modified version${unmodified ? ' (UNMODIFIED)' : ''}:\n\`\`\`diff\n${icebreaker.body}\n\`\`\`` })
			} else {
				c.textDisplay({ content: `\`\`\`diff\n${unmodified ? icebreaker.body : diff(icebreaker.originalBody, icebreaker.body)}\n\`\`\`` })
			}

			c.accessory({}, c => c.button({
				label: view === DiffView.Unified ? 'Unified' : 'Split',
				style: ButtonStyle.Secondary,
				disabled: icebreaker.status !== IcebreakerPromptStatus.PENDING,
				custom_id: buildCustomId({ namespace: PENDING_ICEBREAKER_NAMESPACE, action: PendingIcebreakerAction.SwitchView, data: [icebreaker.id, view] })
			}))
		})
		.actionRow({}, c => c
			.button({
				label: 'Reject',
				style: ButtonStyle.Danger,
				disabled: icebreaker.status !== IcebreakerPromptStatus.PENDING,
				custom_id: buildCustomId({ namespace: PENDING_ICEBREAKER_NAMESPACE, action: PendingIcebreakerAction.Reject, data: [icebreaker.id, view] })
			})
			.button({
				label: 'Edit',
				style: ButtonStyle.Secondary,
				disabled: icebreaker.status !== IcebreakerPromptStatus.PENDING,
				custom_id: buildCustomId({ namespace: PENDING_ICEBREAKER_NAMESPACE, action: PendingIcebreakerAction.Edit, data: [icebreaker.id, view] })
			})
			.button({
				label: 'Approve',
				style: ButtonStyle.Success,
				disabled: icebreaker.status !== IcebreakerPromptStatus.PENDING,
				custom_id: buildCustomId({ namespace: PENDING_ICEBREAKER_NAMESPACE, action: PendingIcebreakerAction.Approve, data: [icebreaker.id, view] })
			})
		)
	).toJSON()


export const buildEditIcebreakerModal = (icebreaker: Icebreaker, view: DiffView) => ComponentsV2Builder('modal')
	.setProperties({
		title: 'Edit icebreaker',
		custom_id: buildCustomId({ namespace: PENDING_ICEBREAKER_NAMESPACE, action: PendingIcebreakerAction.Save, data: [icebreaker.id, view] })
	})
	.label({ label: 'Edit the icebreaker title' }, c => c
		.textInput({
			required: false,
			custom_id: 'title',
			style: TextInputStyle.Short,
			value: icebreaker.title ?? '',
			placeholder: 'Enter the icebreaker title',
			max_length: 100, // arbitrary reasonable limits
		})
	)
	.label({ label: 'Edit the icebreaker question' }, c => c
		.textInput({
			required: true,
			custom_id: 'body',
			style: TextInputStyle.Paragraph,
			value: icebreaker.body,
			placeholder: 'Enter the icebreaker question',
			min_length: 10,
			max_length: 1000, // arbitrary reasonable limits
		})
	)
	.toJSON()
