const prefix = {
	noDiff: '  | ',
	removed: '- | ',
	added: '+ | ',
}

export function diff(original: string, updated: string): string {
	const originalLines = original.split('\n')
	const updatedLines = updated.split('\n')
	const diffLines: string[] = []
	for (let i = 0; i < Math.max(originalLines.length, updatedLines.length); i++) {
		const originalLine = originalLines[i]
		const updatedLine = updatedLines[i]
		if (originalLine === updatedLine) {
			diffLines.push(`${prefix.noDiff}${originalLine}`)
		} else {
			if (originalLine) diffLines.push(`${prefix.removed}${originalLine}`)
			if (updatedLine) diffLines.push(`${prefix.added}${updatedLine}`)
		}
	}
	return diffLines.join('\n')
}
