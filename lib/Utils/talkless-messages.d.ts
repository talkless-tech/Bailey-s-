type Sock = {
    sendMessage: (jid: string, content: any, options?: any) => Promise<any>;
};
export type TalklessListRow = {
    id: string;
    title: string;
    description?: string;
};
export type TalklessListSection = {
    title?: string;
    rows: TalklessListRow[];
};
export type TalklessListOptions = {
    title?: string;
    description?: string;
    buttonText?: string;
    footer?: string;
    sections: TalklessListSection[];
};
/** Legacy listMessage (single-select prompt). Rows capped at 10 per WhatsApp. */
export declare const buildListMessage: (options: TalklessListOptions) => {
    listMessage: {
        title: string;
        description: string;
        buttonText: string;
        listType: number;
        footerText: string;
        sections: {
            title: string;
            rows: {
                rowId: string;
                title: string;
                description: string;
            }[];
        }[];
    };
};
export declare const sendList: (sock: Sock, jid: string, options: TalklessListOptions, sendOptions?: any) => Promise<any>;
/** Native-flow single_select prompt (interactive list). */
export declare const buildSingleSelectMessage: (text: string, options: TalklessListOptions) => {
    interactiveMessage: {
        nativeFlowMessage: {
            buttons: {
                name: string;
                buttonParamsJson: string;
            }[];
        };
        header?: {
            title: string;
            hasMediaAttachment: boolean;
        } | undefined;
        footer?: {
            text: string;
        } | undefined;
        body: {
            text: string;
        };
    };
};
export declare const sendSingleSelect: (sock: Sock, jid: string, text: string, options: TalklessListOptions, sendOptions?: any) => Promise<any>;
/** Generic native-flow interactive prompt (any button name/params). */
export declare const buildInteractiveMessage: (text: string, buttons: {
    name: string;
    params: Record<string, any>;
}[], options?: {
    footer?: string;
    headerText?: string;
}) => {
    interactiveMessage: {
        nativeFlowMessage: {
            buttons: {
                name: string;
                buttonParamsJson: string;
            }[];
        };
        header?: {
            title: string;
            hasMediaAttachment: boolean;
        } | undefined;
        footer?: {
            text: string;
        } | undefined;
        body: {
            text: string;
        };
    };
};
export declare const sendInteractive: (sock: Sock, jid: string, text: string, buttons: {
    name: string;
    params: Record<string, any>;
}[], options?: {
    footer?: string;
    headerText?: string;
}, sendOptions?: any) => Promise<any>;
export type TalklessPromptResponse = {
    kind: 'button' | 'list' | 'interactive' | 'template';
    id: string;
    text?: string;
    params?: Record<string, any>;
};
/** Parse any prompt tap: buttons, list, interactive native-flow, template. */
export declare const parsePromptResponse: (message: any) => TalklessPromptResponse | null;
export declare const buildLiveLocationMessage: (loc: {
    latitude: number;
    longitude: number;
    caption?: string;
    accuracyInMeters?: number;
    speedInMps?: number;
    sequenceNumber?: number;
}) => {
    liveLocationMessage: {
        degreesLatitude: number;
        degreesLongitude: number;
        caption: string;
        accuracyInMeters: number | undefined;
        speedInMps: number | undefined;
        sequenceNumber: number;
    };
};
export declare const sendLiveLocation: (sock: Sock, jid: string, loc: Parameters<typeof buildLiveLocationMessage>[0], sendOptions?: any) => Promise<any>;
export declare const buildEventMessage: (event: {
    name: string;
    description?: string;
    startTime: number | Date;
    endTime?: number | Date;
    location?: {
        latitude: number;
        longitude: number;
        name?: string;
        address?: string;
    };
    joinLink?: string;
    isCanceled?: boolean;
    extraGuestsAllowed?: boolean;
}) => {
    eventMessage: {
        joinLink: string;
        isCanceled: boolean;
        extraGuestsAllowed: boolean;
        location?: {
            degreesLatitude: number;
            degreesLongitude: number;
            name: string;
            address: string;
        } | undefined;
        endTime?: number | undefined;
        name: string;
        description: string;
        startTime: number;
    };
};
export declare const sendEvent: (sock: Sock, jid: string, event: Parameters<typeof buildEventMessage>[0], sendOptions?: any) => Promise<any>;
/** Album header; follow with the media messages themselves (associated via contextInfo in clients). */
export declare const buildAlbumMessage: (expectedImageCount?: number, expectedVideoCount?: number) => {
    albumMessage: {
        expectedImageCount: number;
        expectedVideoCount: number;
    };
};
export declare const sendAlbum: (sock: Sock, jid: string, images: number, videos?: number, sendOptions?: any) => Promise<any>;
export declare const buildStickerPackMessage: (pack: {
    name: string;
    publisher?: string;
    stickerPackId?: string;
    caption?: string;
    packDescription?: string;
    stickers?: {
        fileName: string;
        emojis?: string[];
    }[];
}) => {
    stickerPackMessage: {
        stickerPackId: string;
        name: string;
        publisher: string;
        caption: string;
        packDescription: string;
        stickers: {
            fileName: string;
            emojis: string[];
        }[];
    };
};
export declare const sendStickerPack: (sock: Sock, jid: string, pack: Parameters<typeof buildStickerPackMessage>[0], sendOptions?: any) => Promise<any>;
export type TalklessIncoming = {
    kind: string;
    text?: string;
    media?: {
        type: string;
        caption?: string;
        mimetype?: string;
        fileName?: string;
    };
    prompt?: TalklessPromptResponse;
    protocol?: {
        type: string;
        key?: any;
        editedText?: string;
    };
    reaction?: {
        emoji?: string;
        key?: any;
    };
    poll?: {
        name?: string;
        options?: string[];
        updateKey?: any;
    };
    location?: {
        latitude?: number;
        longitude?: number;
        name?: string;
        live?: boolean;
    };
    raw: any;
};
/** Normalize any incoming message into one shape bots can switch on. */
export declare const normalizeIncomingMessage: (message: any) => TalklessIncoming;
/** Send any content to a channel you own/admin (text, media, poll, event...). */
export declare const sendChannelMessage: (sock: Sock, channelJid: string, content: any, sendOptions?: any) => Promise<any>;
export {};
//# sourceMappingURL=talkless-messages.d.ts.map