'use client';

/**
 * 消息状态管理 Context
 */

import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { Message, MessageStatus } from '@/lib/types/message';
import { sendMessage, SendMessageRequest } from '@/lib/api/message';

interface MessageContextType {
  messages: Message[];
  addMessage: (content: string) => Promise<void>;
  retryMessage: (messageId: string) => Promise<void>;
  initializeMessages: (count: number) => void;
}

const MessageContext = createContext<MessageContextType | undefined>(undefined);

/**
 * 生成随机历史消息
 */
function generateHistoryMessages(count: number): Message[] {
  const sampleMessages = [
    '你好，最近怎么样？',
    '这个项目进展如何？',
    '我们明天开会讨论一下',
    '代码已经提交到仓库了',
    '可以帮我review一下代码吗？',
    '功能已经测试通过',
    '今天天气真好',
    '晚上一起吃饭吧',
    '收到了，我会尽快处理',
    '感谢你的帮助',
    '这个方案看起来不错',
    '我们需要再优化一下性能',
    '用户反馈这个问题需要修复',
    '新的设计稿已经完成了',
    'API接口已经对接完成',
  ];

  const messages: Message[] = [];
  const now = Date.now();

  for (let i = 0; i < count; i++) {
    const randomContent = sampleMessages[Math.floor(Math.random() * sampleMessages.length)];
    const timestamp = now - (count - i) * 60000 - Math.random() * 30000; // 每条消息间隔约1分钟

    messages.push({
      id: `msg_history_${i}_${timestamp}`,
      content: randomContent,
      timestamp,
      status: 'success',
    });
  }

  return messages;
}

export function MessageProvider({ children }: { children: ReactNode }) {
  const [messages, setMessages] = useState<Message[]>([]);

  /**
   * 初始化历史消息
   */
  const initializeMessages = useCallback((count: number) => {
    const historyMessages = generateHistoryMessages(count);
    setMessages(historyMessages);
  }, []);

  /**
   * 添加新消息（发送）
   */
  const addMessage = useCallback(async (content: string) => {
    const tempId = `msg_temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const newMessage: Message = {
      id: tempId,
      content,
      timestamp: Date.now(),
      status: 'sending',
    };

    // 先添加到列表，显示"发送中"状态
    setMessages((prev) => [...prev, newMessage]);

    try {
      // 调用发送接口
      const requestData: SendMessageRequest = {
        content,
        type: 'text',
      };
      const response = await sendMessage(requestData);

      // 更新消息状态为成功
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === tempId
            ? {
                ...msg,
                id: response.data.messageId || tempId,
                status: 'success' as MessageStatus,
                timestamp: response.data.timestamp || msg.timestamp,
              }
            : msg
        )
      );
    } catch (error) {
      // 更新消息状态为失败
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === tempId
            ? {
                ...msg,
                status: 'failed' as MessageStatus,
                errorMessage: error instanceof Error ? error.message : '发送失败',
              }
            : msg
        )
      );
    }
  }, []);

  /**
   * 重试发送失败的消息
   */
  const retryMessage = useCallback(async (messageId: string) => {
    const message = messages.find((msg) => msg.id === messageId);
    if (!message || message.status !== 'failed') return;

    // 更新状态为发送中
    setMessages((prev) =>
      prev.map((msg) => (msg.id === messageId ? { ...msg, status: 'sending' as MessageStatus } : msg))
    );

    try {
      const requestData: SendMessageRequest = {
        content: message.content,
        type: message.type || 'text',
        recipient: message.recipient,
      };
      const response = await sendMessage(requestData);

      // 更新消息状态为成功
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === messageId
            ? {
                ...msg,
                id: response.data.messageId || messageId,
                status: 'success' as MessageStatus,
                timestamp: response.data.timestamp || msg.timestamp,
                errorMessage: undefined,
              }
            : msg
        )
      );
    } catch (error) {
      // 更新消息状态为失败
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === messageId
            ? {
                ...msg,
                status: 'failed' as MessageStatus,
                errorMessage: error instanceof Error ? error.message : '发送失败',
              }
            : msg
        )
      );
    }
  }, [messages]);

  return (
    <MessageContext.Provider value={{ messages, addMessage, retryMessage, initializeMessages }}>
      {children}
    </MessageContext.Provider>
  );
}

export function useMessages() {
  const context = useContext(MessageContext);
  if (context === undefined) {
    throw new Error('useMessages must be used within a MessageProvider');
  }
  return context;
}
