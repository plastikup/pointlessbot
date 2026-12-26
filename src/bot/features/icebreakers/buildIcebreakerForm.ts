import { ComponentsV2Builder } from "@/bot/ui/componentsV2Builder"
import { ICEBREAKER_NAMESPACE, IcebreakerAction } from "."
import { buildCustomId } from "@/core/customId"
import { TextInputStyle } from "discord.js"

export const buildEditIcebreakerModal = () => ComponentsV2Builder('modal')
	.setProperties({
		title: 'Submit an icebreaker question for QotD',
		custom_id: buildCustomId({ namespace: ICEBREAKER_NAMESPACE, action: IcebreakerAction.Submit })
	})
	.label({ label: 'Enter your icebreaker title (optional)' }, c => c
		.textInput({
			required: false,
			custom_id: 'title',
			style: TextInputStyle.Short,
			max_length: 100, // arbitrary reasonable limits
		})
	)
	.label({ label: 'Enter your icebreaker question' }, c => c
		.textInput({
			required: true,
			custom_id: 'body',
			style: TextInputStyle.Paragraph,
			placeholder: 'What is one thing you love the most in life?',
			min_length: 10,
			max_length: 1000, // arbitrary reasonable limits
		})
	)
	.toJSON()
