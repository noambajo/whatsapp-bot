import pkg from "whatsapp-web.js";
import qrcode from "qrcode-terminal";
import { Chat } from "./types";
import { getChatDescription, isInactive, readChats, saveNewChat } from "./utils";
import { CHATS_FILE_PATH, INACTIVITY_TIMEOUT } from "./constatnts";

const { Client, LocalAuth } = pkg;

let lastPersonalActivity = Date.now();
interface Message {
  gorupId: string,
  senderId: string,
  content: string,
}

const buffers = new Map<string, Message[]>();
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
  if (!chat.name || !message.body) return;

  console.log(`Received message from ${chat.name}: ${message.body} from ${message.author || message.from}`);


  if (!chats.has(chat.id._serialized)) {
    console.log("new chat");

    const newChat = {
      id: chat.id._serialized,
      name: chat.name,
      isGroup: chat.isGroup,
      ...(await getChatDescription())
    };

    saveNewChat(CHATS_FILE_PATH, newChat);
    chats.set(chat.id._serialized, newChat); 
  }

  const savedChat = chats.get(chat.id._serialized);

  const buffer = buffers.get(chat.id._serialized) ?? [];
  buffer.push({
    gorupId: message.from,
    senderId: message.author || message.from,
    content: message.body,
  });
  buffers.set(chat.id._serialized, buffer);

  if (isInactive(lastPersonalActivity, INACTIVITY_TIMEOUT) && buffer.length % savedChat!.messageThreshold === 0 && savedChat!.writePermission) {
    await chat.sendMessage("STFU ur spamming");
  }
})

whatsappClient.initialize();