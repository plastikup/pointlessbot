import type { ComponentBuilderForMode, ComponentBuilderMode } from './builderInterfaceWrapper'
import { createBuilder } from './builderInternals'

export const ComponentsV2Builder = <M extends ComponentBuilderMode>(mode: M): ComponentBuilderForMode<M> => {
	void mode // mode is intentionally type-level only
	return createBuilder() as unknown as ComponentBuilderForMode<M>
}
