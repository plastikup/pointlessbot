import { ComponentType } from 'discord.js'
import { nameToComponentType } from './componentsSchema'
import { DiscordComponents, ImplementationExclusiveComponents } from './componentTypes'


// shape of carried data by the builder
interface BuilderData {
	components: Record<string, unknown>[]
	parentProperties: {
		modalRoot?: {
			title: string
			custom_id: string
		}
		accessory?: Record<string, unknown>
	}
}


export function createBuilder() {
  const state: BuilderData = {
    components: [],
    parentProperties: {}
  }

  return new Proxy(state, {
    get(target, prop: keyof typeof nameToComponentType | 'components' | 'parentProperties' | 'toJSON' | 'setProperties', receiver) {
      //* early exit
			if (prop === 'toJSON') {
				if (!target.parentProperties.modalRoot) return () => target.components
				else return () => ({
					...target.parentProperties.modalRoot,
					components: target.components
				})
      }
      if (prop === 'components') return target.components
			if (prop === 'parentProperties') return target.parentProperties
			if (prop === 'setProperties') {
				return (options: { title: string; custom_id: string }) => {
					target.parentProperties.modalRoot = options
					return receiver
				}
			}

			if (!(prop in nameToComponentType)) throw new Error(`Unknown \`${prop}\` proxy prop caught by ComponentsV2Builder — aborting.`)

      //* return builder function
      return (
        options: Record<string, unknown> = {},
        configurator?: (childBuilder: BuilderData) => void
      ) => {
        //* chain child proxy
        const childBuilder = createBuilder()
        if (configurator) configurator(childBuilder)

        const type = nameToComponentType[prop]

        if (type in attachImplementationExclusiveComponentDataToParent) {
					//* 'type' is part of ImplementationExclusiveComponents
					attachImplementationExclusiveComponentDataToParent[type as ImplementationExclusiveComponents](childBuilder, target, options)
				} else {
					//* 'type' is part of DiscordComponents
					attachDiscordComponentsDataToParent(type as DiscordComponents, childBuilder, target, options)
				}

        return receiver
      }
    }
  })
}


const attachImplementationExclusiveComponentDataToParent: Record<
	ImplementationExclusiveComponents,
	(childBuilder: BuilderData, target: BuilderData, options: Record<string, unknown>) => void
> = {
	root: () => {}, // safely do nothing (even if root would never reach this code)
	accessory: (childBuilder, target) => {
		// accessory can only hold one child by design
		if (childBuilder.components.length === 0) throw new Error(`Expected one child for accessory components, received none.`)
		if (childBuilder.components.length > 1) throw new Error(`Expected no more than one child for accessory components, received ${childBuilder.components.length}.`)

		// accessory has no option because the option is among the child
		target.parentProperties['accessory'] = childBuilder.components[0]
	},
}


const attachDiscordComponentsDataToParent = (type: DiscordComponents, childBuilder: BuilderData, target: BuilderData, options: Record<string, unknown>) => {
	// build ordinary component
	const component: Record<string, unknown> = {
		type,
		...options,
		...childBuilder.parentProperties // attach modifier properties brought by children (i.e., accessory)
	}

	// labels contain exactly one child under `component` whereas ordinary layout components use `components`
	if (type === ComponentType.Label) {
		component.component = childBuilder.components[0]
	} else if (childBuilder.components.length > 0) {
		component.components = childBuilder.components
	}

	target.components.push(component)
}
