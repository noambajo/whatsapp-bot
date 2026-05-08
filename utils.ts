import { readFile, writeFile} from "fs/promises";
import { Chat } from "./types";

export const readChats = async (filePath: string): Promise<Chat[]> => {
  try {
    const data = await readFile(filePath, "utf8");
    return JSON.parse(data);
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