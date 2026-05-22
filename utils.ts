import { readFile, writeFile} from "fs/promises";
import { Chat, ChatMessage, ContactType } from "./types";
import readLine from "readline/promises";
import { MIN_UNREAD_MESSAGES_COUNT } from "./constatnts";

export const readChats = async (filePath: string): Promise<Chat[]> => {
  try {
    const data = await readFile(filePath, "utf8");
    const raw: any[] = JSON.parse(data);
    return raw.map((entry) => {
      let messages: ChatMessage | undefined;
      if (entry.messages?.type === ContactType.Group) {
        const stored = entry.messages.messages;
        messages = {
          type: ContactType.Group,
          messages: new Map<string, string[]>(
            Array.isArray(stored) ? stored : Object.entries(stored ?? {}),
          ),
        };
      } else if (entry.messages?.type === ContactType.Direct) {
        messages = { type: ContactType.Direct, messages: entry.messages.messages ?? [] };
      }
      return new Chat({ ...entry, messages });
    });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      await writeFile(filePath, "[]", "utf8");
    } else {
      console.error("Error reading chats:", error);
    }
    return [];
  }
}

export const saveNewChat = async (filePath: string, newChat: Chat): Promise<void> => {
  try {
    const chats = await readChats(filePath);
    chats.push(newChat);
    await writeFile(filePath, JSON.stringify(chats, null, 2), "utf8");
  } catch (error) {
    console.error("Error saving new chat:", error);
  }
}

export const updateChat = async (filePath: string, updatedChat: Chat): Promise<void> => {
  try {
    const chats = await readChats(filePath);
    const index = chats.findIndex((c) => c.id === updatedChat.id);
    if (index === -1) {
      chats.push(updatedChat);
    } else {
      chats[index] = updatedChat;
    }
    await writeFile(filePath, JSON.stringify(chats, null, 2), "utf8");
  } catch (error) {
    console.error("Error updating chat:", error);
  }
}

export const getChatDescription = async () => {
  const rl = readLine.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  const rawWritePermission = await rl.question("Do you want this bot to write messages in this chat? (yes/no): ");

  const rawMessageThreshold = await rl.question("How many messages should trigger a response? ");

  return {
    writePermission: rawWritePermission.toLowerCase() === "yes",
    messageThreshold: parseInt(rawMessageThreshold, 10) || MIN_UNREAD_MESSAGES_COUNT,
  }
}

export const isInactive = (lastActivity: number, timeout: number): boolean => {
  return Date.now() - lastActivity > timeout;
}

export const addMessageToBuffer = (buffers: Map<string, any[]> | Array<string>, chatId: string, message: any) => {
  if(Array.isArray(buffers)) {
    buffers.push(message);
  } else {
    buffers.set(chatId, [...(buffers.get(chatId) ?? []), message]);
  }
}
  