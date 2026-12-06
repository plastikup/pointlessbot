import { ComponentsV2Builder } from './componentsV2Builder'
import colorPalette from './colorPalette.json'

const buildGenericMessage = (accent_color: number, ...contents: string[]) => ComponentsV2Builder()
	.container(
		{ accent_color },
		(c) => contents.forEach((content) => c.textDisplay({ content })),
	).toJSON()

export const genericMessages = {
	info: (...contents: string[]) => buildGenericMessage(Number(colorPalette.primary), ...contents),
	err: (...contents: string[]) => buildGenericMessage(Number(colorPalette.error), ...contents),
}
