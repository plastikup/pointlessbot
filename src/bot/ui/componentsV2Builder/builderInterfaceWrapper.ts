import type { APIMessageTopLevelComponent, APIModalInteractionResponseCallbackComponent } from 'discord.js'
import type { componentsSchema, DiscordPropertySource, PropertiesMap } from './componentsSchema'

type RootProperties<M extends ComponentBuilderMode> = M extends 'modal' ? { title: string, custom_id: string } : {}

export type ComponentBuilderMode = 'message' | 'modal'

export type ComponentBuilderOutput<M extends ComponentBuilderMode> =
	M extends 'message'
		? APIMessageTopLevelComponent[]
		: {
			title: string
			custom_id: string
			components: APIModalInteractionResponseCallbackComponent[]
		}


// All keys in the structural schema, including implementation-exclusive keys
type ComponentSchemaKey = keyof typeof componentsSchema

// Resolve the available child keys of a given parent
type ChildrenOf<C extends ComponentSchemaKey> = Extract<
	(typeof componentsSchema)[C]['components'][number],
	ComponentSchemaKey
>

// Resolve the actual Discord ComponentType associated with a schema key
type ComponentTypeOf<K extends ComponentSchemaKey> =
	(typeof componentsSchema)[K]['type']


export type ComponentBuilder<C extends ComponentSchemaKey, M extends ComponentBuilderMode> = {
	toJSON: () => ComponentBuilderOutput<M>
} & {
	[K in ChildrenOf<C> as (typeof componentsSchema)[K]['name']]: (
		options?: PropertiesMap<ComponentTypeOf<K> & keyof DiscordPropertySource>,
		configurator?: (childBuilder: ComponentBuilder<K, M>) => unknown,
	) => ComponentBuilder<C, M>
} & (C extends 'modalRoot' ? { setProperties: (options: RootProperties<M>) => ComponentBuilder<C, M> } : {})


// Resolve the root and output type from the requested mode
export type ComponentBuilderForMode<M extends ComponentBuilderMode> =
	M extends 'message'
		? ComponentBuilder<'root', 'message'>
		: ComponentBuilder<'modalRoot', 'modal'>
