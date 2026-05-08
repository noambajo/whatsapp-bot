export type Chat = {
    id: string;
    name: string;
    isGroup: boolean;
    writePermission: boolean;
    messageThreshold: number;
}