import { jest } from '@jest/globals'
import {
	buildAlbumMessage,
	buildEventMessage,
	buildInteractiveMessage,
	buildListMessage,
	buildLiveLocationMessage,
	buildSingleSelectMessage,
	buildStickerPackMessage,
	normalizeIncomingMessage,
	parsePromptResponse,
	sendChannelMessage,
	sendList
} from '../Utils/talkless-messages'
import { generateWAMessageContent } from '../Utils/messages'

const sections = [{ title: 'Menu', rows: [{ id: 'a', title: 'Alpha', description: 'first' }, { id: 'b', title: 'Beta' }] }]

describe('talkless prompt builders', () => {
	it('list message', () => {
		const m = buildListMessage({ title: 'T', description: 'D', buttonText: 'Open', sections })
		expect(m.listMessage.sections[0]!.rows[0]).toMatchObject({ rowId: 'a', title: 'Alpha' })
		expect(() => buildListMessage({ sections: [] })).toThrow()
	})
	it('single select + interactive', () => {
		const s = buildSingleSelectMessage('Pick', { sections })
		const params = JSON.parse(s.interactiveMessage.nativeFlowMessage.buttons[0]!.buttonParamsJson)
		expect(params.sections[0].rows[1].id).toBe('b')
		const i = buildInteractiveMessage('Hi', [{ name: 'quick_reply', params: { display_text: 'Yes', id: 'yes' } }])
		expect(i.interactiveMessage.nativeFlowMessage.buttons[0]!.name).toBe('quick_reply')
	})
	it('sendList uses sock', async () => {
		const sock: any = { sendMessage: jest.fn(async () => ({ key: { id: '1' } })) }
		await sendList(sock, '2547@s.whatsapp.net', { sections })
		expect(sock.sendMessage.mock.calls[0][1].listMessage).toBeTruthy()
	})
})

describe('talkless rich builders', () => {
	it('live location, event, album, sticker pack', () => {
		expect(buildLiveLocationMessage({ latitude: -1.29, longitude: 36.82 }).liveLocationMessage.degreesLatitude).toBeCloseTo(-1.29)
		const ev = buildEventMessage({ name: 'Launch', startTime: new Date('2027-01-01T10:00:00Z') })
		expect(ev.eventMessage.startTime).toBe(Math.floor(Date.parse('2027-01-01T10:00:00Z') / 1000))
		expect(buildAlbumMessage(3, 1).albumMessage).toEqual({ expectedImageCount: 3, expectedVideoCount: 1 })
		expect(() => buildAlbumMessage(0, 0)).toThrow()
		expect(buildStickerPackMessage({ name: 'Pack', stickers: [{ fileName: 'a.webp', emojis: ['🔥'] }] }).stickerPackMessage.name).toBe('Pack')
	})
	it('channel send validates jid', async () => {
		const sock: any = { sendMessage: jest.fn(async () => ({})) }
		await sendChannelMessage(sock, '120363@newsletter', { text: 'hi' })
		await expect(sendChannelMessage(sock, '2547@s.whatsapp.net', { text: 'hi' })).rejects.toThrow()
	})
})

describe('generateWAMessageContent passthrough', () => {
	it.each([
		['list', () => buildListMessage({ sections }), 'listMessage'],
		['liveLocation', () => buildLiveLocationMessage({ latitude: 1, longitude: 2 }), 'liveLocationMessage'],
		['event', () => buildEventMessage({ name: 'E', startTime: 1893456000 }), 'eventMessage'],
		['album', () => buildAlbumMessage(2), 'albumMessage'],
		['stickerPack', () => buildStickerPackMessage({ name: 'P' }), 'stickerPackMessage'],
		['interactive', () => buildSingleSelectMessage('x', { sections }), 'interactiveMessage']
	])('%s', async (_name, build, key) => {
		const content: any = await generateWAMessageContent(build() as any, {} as any)
		expect(content[key]).toBeTruthy()
	})
})

describe('prompt parsing + normalization', () => {
	it('parses button/list/interactive/template taps', () => {
		expect(parsePromptResponse({ buttonsResponseMessage: { selectedButtonId: 'a', selectedDisplayText: 'A' } })).toMatchObject({ kind: 'button', id: 'a' })
		expect(parsePromptResponse({ listResponseMessage: { title: 'T', singleSelectReply: { selectedRowId: 'b' } } })).toMatchObject({ kind: 'list', id: 'b' })
		expect(
			parsePromptResponse({
				interactiveResponseMessage: { nativeFlowResponseMessage: { paramsJson: JSON.stringify({ id: 'c', display_text: 'C' }) } }
			})
		).toMatchObject({ kind: 'interactive', id: 'c' })
		expect(parsePromptResponse({ templateButtonReplyMessage: { selectedId: 'd' } })).toMatchObject({ kind: 'template', id: 'd' })
		expect(parsePromptResponse({ conversation: 'hi' })).toBeNull()
	})
	it('normalizes text/media/protocol/reaction/poll/prompt', () => {
		expect(normalizeIncomingMessage({ message: { conversation: 'hi' } })).toMatchObject({ kind: 'conversation', text: 'hi' })
		expect(normalizeIncomingMessage({ message: { imageMessage: { caption: 'pic', mimetype: 'image/jpeg' } } }).media).toMatchObject({ type: 'image', caption: 'pic' })
		const edited = normalizeIncomingMessage({
			message: { protocolMessage: { type: 14, key: { id: 'x' }, editedMessage: { conversation: 'new' } } }
		})
		expect(edited.protocol?.editedText).toBe('new')
		expect(normalizeIncomingMessage({ message: { reactionMessage: { text: '🔥', key: { id: 'x' } } } }).reaction?.emoji).toBe('🔥')
		expect(
			normalizeIncomingMessage({ message: { pollCreationMessageV3: { name: 'Q?', options: [{ optionName: 'Y' }] } } }).poll
		).toMatchObject({ name: 'Q?', options: ['Y'] })
		expect(
			normalizeIncomingMessage({ message: { pollUpdateMessage: { pollCreationMessageKey: { id: 'p' } } } }).poll?.updateKey
		).toEqual({ id: 'p' })
		expect(
			normalizeIncomingMessage({ message: { listResponseMessage: { singleSelectReply: { selectedRowId: 'a' } } } }).prompt?.id
		).toBe('a')
	})
})
