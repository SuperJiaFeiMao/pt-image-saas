/**
 * 消息相关类型定义
 */

export type MessageStatus = 'sending' | 'success' | 'failed';

export interface Message {
  id: string;
  content: string;
  timestamp: number;
  status: MessageStatus;
  errorMessage?: string;
  recipient?: string;
  type?: 'text' | 'image' | 'file';
}
