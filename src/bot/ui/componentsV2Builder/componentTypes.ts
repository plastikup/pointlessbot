import { ComponentType } from 'discord.js'

export type DiscordComponents = Exclude<ComponentType, ComponentType.ContentInventoryEntry>
export type ImplementationExclusiveComponents = 'root' | 'accessory'
// export type Components = DiscordComponents | ImplementationExclusiveComponents
