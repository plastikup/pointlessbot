const SEPARATOR = ':'

export interface ParsedCustomId {
	namespace: string
	action: string
	data: string[]
}

export function buildCustomId({ namespace, action, data }: ParsedCustomId) {
	const customId = ['v1', namespace, action, ...data].join(SEPARATOR)
	if (customId.length > 100) throw new Error(`CustomId too long: ${customId}`) // 100 is the discord-established limit
	return customId
}

export function parseCustomId(customId: string): ParsedCustomId {
	const [version, namespace, action, ...data] = customId.split(SEPARATOR)
	return { namespace, action, data }
}
