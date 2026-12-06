import { ComponentBuilder } from "./builderInterfaceWrapper"
import { createBuilder } from "./builderInternals"

export const ComponentsV2Builder = () => createBuilder() as unknown as ComponentBuilder<'root'> // Forcing typed interface over it
