/** Flags used to indicate the result of a command execution */
export enum StatusFlags { Success, Fail, InternalFail }

/** Represents the result of a command execution. */
export type CommandResult = Failable<string | void>

/** Represents a value that may or may not be an error. */
export type Failable<T = void> = Success<T> | Fail
interface Fail {
	readonly flags: StatusFlags.Fail | StatusFlags.InternalFail
	readonly body: null
	readonly fail: FailBody
}
interface FailBody {
	readonly body?: string,
	readonly log?: string
	readonly stack?: unknown,
}
interface Success<T> {
	readonly flags: StatusFlags.Success
	readonly body: T,
	readonly fail: null
}

/** Creates a fail result with the given body. */
export const fail = (fail: FailBody): Fail => ({ flags: StatusFlags.Fail, body: null, fail })
/** Creates an internal fail result with the given body. */
export const internalFail = (fail: FailBody): Fail => ({ flags: StatusFlags.InternalFail, body: null, fail })
/** Creates a success result with the given body. */
export function success(): Success<void>
export function success<T = string>(body: T): Success<T>
export function success<T = string>(body?: T): Success<T | void> {
	return { flags: StatusFlags.Success, body, fail: null }
}

/** Type guard for success results. */
export function isSuccess<T>(result: Failable<T>): result is Success<T> {
	return result.flags === StatusFlags.Success
}
