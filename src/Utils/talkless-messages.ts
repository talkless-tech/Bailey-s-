/**
 * TALKLESS message builders, prompt parsers and incoming normalization.
 * Pure builders return proto-shaped content accepted by generateWAMessageContent;
 * senders are thin sock.sendMessage wrappers. No network calls of their own.
 */
import { unwrapViewOnce } from './talkless'

type Sock = { sendMessage: (jid: string, content: any, options?: any) => Promise<any> }

// ---------------------------------------------------------------- prompts
export type TalklessListRow = { id: string; title: string; description?: string }
export type TalklessListSection = { title?: string; rows: TalklessListRow[] }
export type TalklessListOptions = {
	title?: string
	description?: string
	buttonText?: string
	footer?: string
	sections: TalklessListSection[]
}

/** Legacy listMessage (single-select prompt). Rows capped at 10 per WhatsApp. */
export const buildListMessage = (options: TalklessListOptions) => {
	const rows = options.sections.flatMap(s => s.rows)
	if (!rows.length) throw new Error('list message needs at least one row')
	return {
		listMessage: {
			title: options.title || '',
			description: options.description || '',
			buttonText: options.buttonText || 'Select',
			listType: 1, // SINGLE_SELECT
			footerText: options.footer || '',
			sections: options.sections.map(section => ({
				title: section.title || '',
				rows: section.rows.slice(0, 10).map(row => ({
					rowId: row.id,
					title: row.title,
					description: row.description || ''
				}))
			}))
		}
	}
}
export const sendList = async (sock: Sock, jid: string, options: TalklessListOptions, sendOptions?: any) =>
	sock.sendMessage(jid, buildListMessage(options), sendOptions)

/** Native-flow single_select prompt (interactive list). */
export const buildSingleSelectMessage = (text: string, options: TalklessListOptions) => ({
	interactiveMessage: {
		body: { text },
		...(options.footer ? { footer: { text: options.footer } } : {}),
		...(options.title ? { header: { title: options.title, hasMediaAttachment: false } } : {}),
		nativeFlowMessage: {
			buttons: [
				{
					name: 'single_select',
					buttonParamsJson: JSON.stringify({
						title: options.buttonText || 'Select',
						sections: options.sections.map(section => ({
							title: section.title || '',
							rows: section.rows.slice(0, 10).map(row => ({
								header: '',
								title: row.title,
								description: row.description || '',
								id: row.id
							}))
						}))
					})
				}
			]
		}
	}
})
export const sendSingleSelect = async (
	sock: Sock,
	jid: string,
	text: string,
	options: TalklessListOptions,
	sendOptions?: any
) => sock.sendMessage(jid, buildSingleSelectMessage(text, options), sendOptions)

/** Generic native-flow interactive prompt (any button name/params). */
export const buildInteractiveMessage = (
	text: string,
	buttons: { name: string; params: Record<string, any> }[],
	options: { footer?: string; headerText?: string } = {}
) => ({
	interactiveMessage: {
		body: { text },
		...(options.footer ? { footer: { text: options.footer } } : {}),
		...(options.headerText ? { header: { title: options.headerText, hasMediaAttachment: false } } : {}),
		nativeFlowMessage: {
			buttons: buttons.map(b => ({ name: b.name, buttonParamsJson: JSON.stringify(b.params) }))
		}
	}
})
export const sendInteractive = async (
	sock: Sock,
	jid: string,
	text: string,
	buttons: { name: string; params: Record<string, any> }[],
	options: { footer?: string; headerText?: string } = {},
	sendOptions?: any
) => sock.sendMessage(jid, buildInteractiveMessage(text, buttons, options), sendOptions)

export type TalklessPromptResponse = {
	kind: 'button' | 'list' | 'interactive' | 'template'
	id: string
	text?: string
	params?: Record<string, any>
}

/** Parse any prompt tap: buttons, list, interactive native-flow, template. */
export const parsePromptResponse = (message: any): TalklessPromptResponse | null => {
	const msg = unwrapViewOnce(message?.message || message)
	if (!msg) return null
	const btn = msg.buttonsResponseMessage
	if (btn?.selectedButtonId) return { kind: 'button', id: btn.selectedButtonId, text: btn.selectedDisplayText }
	const tpl = msg.templateButtonReplyMessage
	if (tpl?.selectedId) return { kind: 'template', id: tpl.selectedId, text: tpl.selectedDisplayText }
	const list = msg.listResponseMessage
	if (list?.singleSelectReply?.selectedRowId) {
		return { kind: 'list', id: list.singleSelectReply.selectedRowId, text: list.title }
	}
	const paramsJson = msg.interactiveResponseMessage?.nativeFlowResponseMessage?.paramsJson
	if (paramsJson) {
		try {
			const params = JSON.parse(paramsJson)
			const id = params?.id || params?.selectedRowId || params?.row_id
			if (id) return { kind: 'interactive', id, text: params.display_text || params.title, params }
		} catch {
			/* not JSON params */
		}
	}
	return null
}

// ------------------------------------------------------------- rich types
export const buildLiveLocationMessage = (loc: {
	latitude: number
	longitude: number
	caption?: string
	accuracyInMeters?: number
	speedInMps?: number
	sequenceNumber?: number
}) => ({
	liveLocationMessage: {
		degreesLatitude: loc.latitude,
		degreesLongitude: loc.longitude,
		caption: loc.caption || '',
		accuracyInMeters: loc.accuracyInMeters,
		speedInMps: loc.speedInMps,
		sequenceNumber: loc.sequenceNumber ?? 0
	}
})
export const sendLiveLocation = async (sock: Sock, jid: string, loc: Parameters<typeof buildLiveLocationMessage>[0], sendOptions?: any) =>
	sock.sendMessage(jid, buildLiveLocationMessage(loc), sendOptions)

export const buildEventMessage = (event: {
	name: string
	description?: string
	startTime: number | Date
	endTime?: number | Date
	location?: { latitude: number; longitude: number; name?: string; address?: string }
	joinLink?: string
	isCanceled?: boolean
	extraGuestsAllowed?: boolean
}) => {
	const secs = (t: number | Date) => Math.floor((t instanceof Date ? t.getTime() : t) / (t instanceof Date || t > 1e12 ? 1000 : 1))
	return {
		eventMessage: {
			name: event.name,
			description: event.description || '',
			startTime: secs(event.startTime),
			...(event.endTime ? { endTime: secs(event.endTime) } : {}),
			...(event.location
				? {
						location: {
							degreesLatitude: event.location.latitude,
							degreesLongitude: event.location.longitude,
							name: event.location.name || '',
							address: event.location.address || ''
						}
					}
				: {}),
			joinLink: event.joinLink || '',
			isCanceled: !!event.isCanceled,
			extraGuestsAllowed: event.extraGuestsAllowed ?? true
		}
	}
}
export const sendEvent = async (sock: Sock, jid: string, event: Parameters<typeof buildEventMessage>[0], sendOptions?: any) =>
	sock.sendMessage(jid, buildEventMessage(event), sendOptions)

/** Album header; follow with the media messages themselves (associated via contextInfo in clients). */
export const buildAlbumMessage = (expectedImageCount = 0, expectedVideoCount = 0) => {
	if (expectedImageCount + expectedVideoCount < 1) throw new Error('album needs at least one item')
	return { albumMessage: { expectedImageCount, expectedVideoCount } }
}
export const sendAlbum = async (sock: Sock, jid: string, images: number, videos = 0, sendOptions?: any) =>
	sock.sendMessage(jid, buildAlbumMessage(images, videos), sendOptions)

export const buildStickerPackMessage = (pack: {
	name: string
	publisher?: string
	stickerPackId?: string
	caption?: string
	packDescription?: string
	stickers?: { fileName: string; emojis?: string[] }[]
}) => ({
	stickerPackMessage: {
		stickerPackId: pack.stickerPackId || '',
		name: pack.name,
		publisher: pack.publisher || 'TALKLESS TECH',
		caption: pack.caption || '',
		packDescription: pack.packDescription || '',
		stickers: (pack.stickers || []).map(s => ({ fileName: s.fileName, emojis: s.emojis || [] }))
	}
})
export const sendStickerPack = async (sock: Sock, jid: string, pack: Parameters<typeof buildStickerPackMessage>[0], sendOptions?: any) =>
	sock.sendMessage(jid, buildStickerPackMessage(pack), sendOptions)

// ------------------------------------------------------- incoming parsing
export type TalklessIncoming = {
	kind: string
	text?: string
	media?: { type: string; caption?: string; mimetype?: string; fileName?: string }
	prompt?: TalklessPromptResponse
	protocol?: { type: string; key?: any; editedText?: string }
	reaction?: { emoji?: string; key?: any }
	poll?: { name?: string; options?: string[]; updateKey?: any }
	location?: { latitude?: number; longitude?: number; name?: string; live?: boolean }
	raw: any
}

const MEDIA_KINDS: Record<string, string> = {
	imageMessage: 'image',
	videoMessage: 'video',
	audioMessage: 'audio',
	documentMessage: 'document',
	stickerMessage: 'sticker',
	ptvMessage: 'video-note'
}

/** Normalize any incoming message into one shape bots can switch on. */
export const normalizeIncomingMessage = (message: any): TalklessIncoming => {
	const msg = unwrapViewOnce(message?.message || message) || {}
	const kind = Object.keys(msg)[0] || 'unknown'
	const inner = msg[kind] || {}
	const out: TalklessIncoming = { kind, raw: message }
	out.prompt = parsePromptResponse(msg) || undefined
	if (kind === 'conversation') out.text = msg.conversation
	else if (kind === 'extendedTextMessage') out.text = inner.text
	else if (MEDIA_KINDS[kind]) {
		out.media = {
			type: MEDIA_KINDS[kind]!,
			caption: inner.caption,
			mimetype: inner.mimetype,
			fileName: inner.fileName
		}
		out.text = inner.caption
	} else if (kind === 'locationMessage' || kind === 'liveLocationMessage') {
		out.location = {
			latitude: inner.degreesLatitude,
			longitude: inner.degreesLongitude,
			name: inner.name || inner.caption,
			live: kind === 'liveLocationMessage'
		}
	} else if (kind === 'reactionMessage') {
		out.reaction = { emoji: inner.text, key: inner.key }
	} else if (kind === 'protocolMessage') {
		const edited = unwrapViewOnce(inner.editedMessage)
		out.protocol = {
			type: String(inner.type),
			key: inner.key,
			editedText: edited?.conversation || edited?.extendedTextMessage?.text
		}
		out.text = out.protocol.editedText
	} else if (kind.startsWith('pollCreationMessage')) {
		out.poll = { name: inner.name, options: (inner.options || []).map((o: any) => o.optionName) }
		out.text = inner.name
	} else if (kind === 'pollUpdateMessage') {
		out.poll = { updateKey: inner.pollCreationMessageKey }
	} else if (kind === 'eventMessage') {
		out.text = inner.name
	} else if (kind === 'buttonsMessage') {
		out.text = inner.contentText
	} else if (kind === 'listMessage') {
		out.text = inner.description || inner.title
	} else if (kind === 'interactiveMessage') {
		out.text = inner.body?.text
	} else if (kind === 'templateMessage') {
		out.text = inner.hydratedTemplate?.hydratedContentText || inner.hydratedFourRowTemplate?.hydratedContentText
	} else if (kind === 'contactMessage') {
		out.text = inner.displayName
	} else if (kind === 'groupInviteMessage') {
		out.text = inner.caption
	}
	if (out.prompt && !out.text) out.text = out.prompt.text || out.prompt.id
	return out
}

/** Send any content to a channel you own/admin (text, media, poll, event...). */
export const sendChannelMessage = async (sock: Sock, channelJid: string, content: any, sendOptions?: any) => {
	if (!channelJid.endsWith('@newsletter')) throw new Error('channel JID must end with @newsletter')
	return sock.sendMessage(channelJid, content, sendOptions)
}
