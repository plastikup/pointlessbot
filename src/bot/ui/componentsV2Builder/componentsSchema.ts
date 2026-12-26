import { APIActionRowComponent, APIButtonComponent, APIChannelSelectComponent, APICheckboxComponent, APICheckboxGroupComponent, APIComponentInActionRow, APIContainerComponent, APIFileComponent, APIFileUploadComponent, APILabelComponent, APIMediaGalleryComponent, APIMentionableSelectComponent, APIRadioGroupComponent, APIRoleSelectComponent, APISectionComponent, APISeparatorComponent, APIStringSelectComponent, APITextDisplayComponent, APITextInputComponent, APIThumbnailComponent, APIUserSelectComponent, ComponentType } from 'discord.js'

// Structural constraints
// Unlike DiscordPropertySource, this needs MANUAL updates if discord changes their api
export const componentsSchema = {
	root:                               { name: 'root', type: 'root', components: [ComponentType.ActionRow, ComponentType.Section, ComponentType.TextDisplay, ComponentType.MediaGallery, ComponentType.File, ComponentType.Separator, ComponentType.Container] },
	modalRoot:                          { name: 'root', type: 'root', components: [ComponentType.Label, ComponentType.TextDisplay] },
	accessory:                        	{ name: 'accessory', type: 'accessory', components: [ComponentType.Button, ComponentType.Thumbnail] },
	[ComponentType.ActionRow]:        	{ name: 'actionRow', type: ComponentType.ActionRow, components: [ComponentType.Button, ComponentType.ChannelSelect, ComponentType.StringSelect, ComponentType.UserSelect, ComponentType.RoleSelect, ComponentType.MentionableSelect] },
	[ComponentType.Button]:           	{ name: 'button', type: ComponentType.Button, components: [] },
	[ComponentType.StringSelect]:     	{ name: 'stringSelect', type: ComponentType.StringSelect, components: [] },
	[ComponentType.TextInput]:        	{ name: 'textInput', type: ComponentType.TextInput, components: [] },
	[ComponentType.UserSelect]:       	{ name: 'userSelect', type: ComponentType.UserSelect, components: [] },
	[ComponentType.RoleSelect]:       	{ name: 'roleSelect', type: ComponentType.RoleSelect, components: [] },
	[ComponentType.MentionableSelect]:	{ name: 'mentionableSelect', type: ComponentType.MentionableSelect, components: [] },
	[ComponentType.ChannelSelect]:    	{ name: 'channelSelect', type: ComponentType.ChannelSelect, components: [] },
	[ComponentType.Section]:          	{ name: 'section', type: ComponentType.Section, components: [ComponentType.TextDisplay, 'accessory', ComponentType.Thumbnail, ComponentType.Separator] },
	[ComponentType.TextDisplay]:      	{ name: 'textDisplay', type: ComponentType.TextDisplay, components: [] },
	[ComponentType.Thumbnail]:        	{ name: 'thumbnail', type: ComponentType.Thumbnail, components: [] },
	[ComponentType.MediaGallery]:     	{ name: 'mediaGallery', type: ComponentType.MediaGallery, components: [] },
	[ComponentType.File]:             	{ name: 'file', type: ComponentType.File, components: [] },
	[ComponentType.Separator]:        	{ name: 'separator', type: ComponentType.Separator, components: [] },
	[ComponentType.Container]:        	{ name: 'container', type: ComponentType.Container, components: [ComponentType.ActionRow, ComponentType.TextDisplay, ComponentType.Section, ComponentType.MediaGallery, ComponentType.Separator, ComponentType.File] },
	[ComponentType.Label]:            	{ name: 'label', type: ComponentType.Label, components: [ComponentType.TextInput, ComponentType.StringSelect, ComponentType.UserSelect, ComponentType.RoleSelect, ComponentType.MentionableSelect, ComponentType.ChannelSelect, ComponentType.FileUpload, ComponentType.RadioGroup, ComponentType.CheckboxGroup, ComponentType.Checkbox] },
	[ComponentType.FileUpload]:       	{ name: 'fileUpload', type: ComponentType.FileUpload, components: [] },
	[ComponentType.RadioGroup]:       	{ name: 'radioGroup', type: ComponentType.RadioGroup, components: [] },
	[ComponentType.CheckboxGroup]:    	{ name: 'checkboxGroup', type: ComponentType.CheckboxGroup, components: [] },
	[ComponentType.Checkbox]:         	{ name: 'checkbox', type: ComponentType.Checkbox, components: [] },
} as const


// Name to ComponentType enum lookup table
export const nameToComponentType = Object.values(componentsSchema).reduce(
	(acc, { name, type }) => {
		acc[name] = type
		return acc
	},
	{} as Record<
		typeof componentsSchema[keyof typeof componentsSchema]['name'],
		typeof componentsSchema[keyof typeof componentsSchema]['type']
	>
)


// Apply Omit<> to each branch of a union individually
type DistributeOmit<T, K extends keyof any> = T extends any ? Omit<T, K> : never
// Components property tree
export type DiscordPropertySource = {
	root:                             	{}
	modalRoot:                         	{ title: string, custom_isd: string }
	accessory:                        	{}
	[ComponentType.ActionRow]:        	DistributeOmit<APIActionRowComponent<APIComponentInActionRow>, 'type' | 'components'>
	[ComponentType.Button]:           	DistributeOmit<APIButtonComponent, 'type'>
	[ComponentType.StringSelect]:     	DistributeOmit<APIStringSelectComponent, 'type'>
	[ComponentType.TextInput]:        	DistributeOmit<APITextInputComponent, 'type'>
	[ComponentType.UserSelect]:       	DistributeOmit<APIUserSelectComponent, 'type'>
	[ComponentType.RoleSelect]:       	DistributeOmit<APIRoleSelectComponent, 'type'>
	[ComponentType.MentionableSelect]:	DistributeOmit<APIMentionableSelectComponent, 'type'>
	[ComponentType.ChannelSelect]:    	DistributeOmit<APIChannelSelectComponent, 'type'>
	[ComponentType.Section]:          	DistributeOmit<APISectionComponent, 'type' | 'components' | 'accessory'>
	[ComponentType.TextDisplay]:      	DistributeOmit<APITextDisplayComponent, 'type'>
	[ComponentType.Thumbnail]:        	DistributeOmit<APIThumbnailComponent, 'type'>
	[ComponentType.MediaGallery]:     	DistributeOmit<APIMediaGalleryComponent, 'type'>
	[ComponentType.File]:             	DistributeOmit<APIFileComponent, 'type'>
	[ComponentType.Separator]:        	DistributeOmit<APISeparatorComponent, 'type'>
	[ComponentType.Container]:        	DistributeOmit<APIContainerComponent, 'type' | 'components'>
	[ComponentType.Label]:            	DistributeOmit<APILabelComponent, 'type' | 'component'>
	[ComponentType.FileUpload]:       	DistributeOmit<APIFileUploadComponent, 'type'>
	[ComponentType.RadioGroup]:       	DistributeOmit<APIRadioGroupComponent, 'type'>
	[ComponentType.CheckboxGroup]:    	DistributeOmit<APICheckboxGroupComponent, 'type'>
	[ComponentType.Checkbox]:         	DistributeOmit<APICheckboxComponent, 'type'>
}


// Type getter
export type PropertiesMap<C extends keyof DiscordPropertySource> = DiscordPropertySource[C]
