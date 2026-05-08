import pkg from "whatsapp-web.js";
import qrcode from "qrcode-terminal";
import { Chat } from "./types";
import { readChats, saveNewChat } from "./utils";

const { Client, LocalAuth } = pkg;

const MIN_UNREAD_MESSAGES_COUNT = 5;
let lastPersonalActivity = Date.now();
const INACTIVITY_TIMEOUT = 15 * 1000; // 15 seconds
interface Message {
  gorupId: string,
  senderId: string,
  content: string,
}

const buffers = new Map<string, Message[]>();
const CHATS_FILE_PATH = "./chats.json";
const chats = new Map<string, Chat>();


const markActivity = () => {
  lastPersonalActivity = Date.now();
  buffers.clear();
}

const whatsappClient = new Client({});

whatsappClient.on("loading_screen", (percent, message) => {
  console.log(`Loading screen: ${percent}% - ${message}`);
})

whatsappClient.on("ready", async () => {
  console.log("WhatsApp client is ready!");

  const storedChats = await readChats(CHATS_FILE_PATH);
  storedChats.forEach(chat => {
    chats.set(chat.id, chat);
  });
});

whatsappClient.on('qr', qr => {
  qrcode.generate(qr, {small: true});
});

whatsappClient.on("message", async (message) => {
  if(message.fromMe) {
    markActivity();
    return;
  }

  const chat = await message.getChat();

  if (!chats.has(chat.id._serialized)) {
    console.log("new chat");

    const newChat = {
      id: chat.id._serialized,
      name: chat.name,
      isGroup: chat.isGroup,
      writePermission: true,
      messageThreshold: MIN_UNREAD_MESSAGES_COUNT,
    };

    saveNewChat(CHATS_FILE_PATH, newChat);
    chats.set(chat.id._serialized, newChat);
  }

  if (!chat.name || !message.body) return;

  console.log(`Received message from ${chat.name}: ${message.body} from ${message.author || message.from}`);

  const buffer = buffers.get(chat.id._serialized) ?? [];
  buffer.push({
    gorupId: message.from,
    senderId: message.author || message.from,
    content: message.body,
  });
  buffers.set(chat.id._serialized, buffer);

  if (Date.now() - lastPersonalActivity > INACTIVITY_TIMEOUT && buffer.length % MIN_UNREAD_MESSAGES_COUNT === 0) {
    await chat.sendMessage("STFU ur spamming");
  }
})

whatsappClient.initialize();