import { APIMessageTopLevelComponent } from 'discord.js'
import { DiscordComponents, ImplementationExclusiveComponents } from './componentTypes'
import { componentsSchema, DiscordPropertySource, PropertiesMap } from './componentsSchema'


// typed interface that wraps ComponentsV2Builder
export type ComponentBuilder<
	C extends DiscordComponents | ImplementationExclusiveComponents
> = { toJSON: () => APIMessageTopLevelComponent[] } & {
	[K in typeof componentsSchema[C]['components'][number] as typeof componentsSchema[K]['name']]: ( // loop through available children
		options?: PropertiesMap<K & keyof DiscordPropertySource>, // CHILD customization
		configurator?: (childBuilder: ComponentBuilder<K>) => unknown,	// CHILD builder callback
	) => ComponentBuilder<C> // PARENT builder chaining
}
