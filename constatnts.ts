export const MIN_UNREAD_MESSAGES_COUNT = 5;
export const INACTIVITY_TIMEOUT = 15 * 1000; // 15 seconds
export const CHATS_FILE_PATH = "./chats.json";
export interface Message {
  gorupId: string,
  senderId: string,
  content: string,
}
