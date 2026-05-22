export type ChatMessage = {
    type: ContactType.Group,
    messages: Map<string, string[]>
} | {
    type: ContactType.Direct,
    messages: string[]
}

export enum ContactType {
    Direct = "dm",
    Group = "gc"
}

export type ChatData = {
    id: string;
    name: string;
    isGroup: boolean;
    writePermission: boolean;
    messageThreshold: number;
    messages?: ChatMessage;
}

export class Chat {
    id: string;
    name: string;
    isGroup: boolean;
    writePermission: boolean;
    messageThreshold: number;
    messages: ChatMessage;

    constructor(data: ChatData) {
        this.id = data.id;
        this.name = data.name;
        this.isGroup = data.isGroup;
        this.writePermission = data.writePermission;
        this.messageThreshold = data.messageThreshold;
        this.messages = data.messages ?? Chat.initializeMessages(data.isGroup);
    }

    static initializeMessages(
        isGroup: boolean,
        authorId?: string,
        firstMessage?: string,
    ): ChatMessage {
        if (isGroup) {
            const messages = new Map<string, string[]>();
            if (authorId && firstMessage !== undefined) {
                messages.set(authorId, [firstMessage]);
            }
            return { type: ContactType.Group, messages };
        }
        return {
            type: ContactType.Direct,
            messages: firstMessage !== undefined ? [firstMessage] : [],
        };
    }

    addMessage(message: string, authorId?: string): void {
        if (this.messages.type === ContactType.Group) {
            if (!authorId) {
                throw new Error("authorId is required when adding a message to a group chat");
            }
            const existing = this.messages.messages.get(authorId) ?? [];
            existing.push(message);
            this.messages.messages.set(authorId, existing);
        } else {
            this.messages.messages.push(message);
        }
    }

    getMessageCount(): number {
        if (this.messages.type === ContactType.Group) {
            let total = 0;
            for (const arr of this.messages.messages.values()) {
                total += arr.length;
            }
            return total;
        }
        return this.messages.messages.length;
    }

    clearMessages(): void {
        if (this.messages.type === ContactType.Group) {
            this.messages.messages.clear();
        } else {
            this.messages.messages = [];
        }
    }

    toJSON() {
        const messages =
            this.messages.type === ContactType.Group
                ? {
                      type: this.messages.type,
                      messages: Array.from(this.messages.messages.entries()),
                  }
                : this.messages;
        return {
            id: this.id,
            name: this.name,
            isGroup: this.isGroup,
            writePermission: this.writePermission,
            messageThreshold: this.messageThreshold,
            messages,
        };
    }
}