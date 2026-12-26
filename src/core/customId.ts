import { fail, Failable, internalFail, success } from "@/utils/failable"

const SEPARATOR = ':'

export interface ParsedCustomId {
	namespace: string
	action: string
	data: string[]
}
type PermissiveParsedCustomId = Omit<ParsedCustomId, 'data'> & { data?: (string| number)[] }

export function buildCustomId({ namespace, action, data }: PermissiveParsedCustomId) {
	const customId = ['v1', namespace, action, ...(data ?? [])].join(SEPARATOR)
	if (customId.length > 100) throw new Error(`CustomId too long: ${customId}`) // 100 is the discord-established limit
	return customId
}

export function parseCustomId(customId: string): Failable<ParsedCustomId> {
	const [version, namespace, action, ...data] = customId.split(SEPARATOR)

	if (version === 'v1') {
		if (!namespace) return fail({ body: 'Corrupted message data: missing namespace in customId' })
		if (!action) return fail({ body: 'Corrupted message data: missing action in customId' })
		return success({ namespace, action, data })
	}

	return internalFail({ body: 'Corrupted message data.', log: `Invalid customId version: ${version}` })
}
