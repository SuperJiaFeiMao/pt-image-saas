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
  sender?: string; // 发送人
  type?: 'text' | 'image' | 'file';
  isRecalled?: boolean; // 是否已撤回
  canRecall?: boolean; // 是否可以撤回（通常有时间限制，如2分钟内）
}
