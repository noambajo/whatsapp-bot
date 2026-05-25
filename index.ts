import pkg from "whatsapp-web.js";
import qrcode from "qrcode-terminal";
import { Chat } from "./types";
import { getChatDescription, isInactive, readChats, saveNewChat, updateChat } from "./utils";
import { CHATS_FILE_PATH, INACTIVITY_TIMEOUT } from "./constatnts";

const { Client } = pkg;

let lastPersonalActivity = Date.now();

const chats = new Map<string, Chat>();


const markActivity = () => {
  lastPersonalActivity = Date.now();
  for(const chat of chats.values()) {
    chat.clearMessages();
  }
}

const whatsappClient = new Client({});

whatsappClient.on("loading_screen", (percent, message) => {
  console.log(`Loading screen: ${percent}% - ${message}`);
})

whatsappClient.on("ready", async () => {
  const storedChats = await readChats(CHATS_FILE_PATH);

  storedChats.forEach(chat => {
    chats.set(chat.id, chat);
  });

  markActivity();

  console.log("WhatsApp client is ready!");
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

  let currentChat: Chat;

  if (!chats.has(chat.id._serialized)) {
    console.log("new chat");

    currentChat = new Chat({
      id: chat.id._serialized,
      name: chat.name,
      isGroup: chat.isGroup,
      messageThreshold: 5,
      writePermission: true,
      // ...(await getChatDescription()),
    });

    saveNewChat(CHATS_FILE_PATH, currentChat);
    currentChat.addMessage(message.body, message.author || message.from);
    chats.set(chat.id._serialized, currentChat);
  } else {
    currentChat = chats.get(chat.id._serialized)!;
    currentChat.addMessage(message.body, message.author || message.from);
    await updateChat(CHATS_FILE_PATH, currentChat);
  }

  if (
    isInactive(lastPersonalActivity, INACTIVITY_TIMEOUT) &&
    currentChat.getMessageCount() % currentChat.messageThreshold === 0 &&
    currentChat.writePermission
  ) {
    await chat.sendMessage("STFU ur spamming");
  }
})

whatsappClient.initialize();