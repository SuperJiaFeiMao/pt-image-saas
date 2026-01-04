'use client';

/**
 * 消息状态管理 Context
 * 包含分页加载、搜索过滤、离线重连、撤回删除、草稿保存等功能
 */

import React, { createContext, useContext, useState, useCallback, ReactNode, useEffect, useRef } from 'react';
import { Message, MessageStatus } from '@/lib/types/message';
import { sendMessage, SendMessageRequest } from '@/lib/api/message';

interface SearchFilter {
  keyword: string;
  sender: string;
}

interface MessageContextType {
  messages: Message[];
  filteredMessages: Message[];
  searchFilter: SearchFilter;
  setSearchFilter: (filter: SearchFilter) => void;
  addMessage: (content: string) => Promise<void>;
  retryMessage: (messageId: string) => Promise<void>;
  recallMessage: (messageId: string) => void;
  deleteMessage: (messageId: string) => void;
  initializeMessages: (count: number) => void;
  loadMoreMessages: () => Promise<void>;
  hasMoreMessages: boolean;
  isLoadingMore: boolean;
  isOnline: boolean;
  pendingMessages: Message[];
  draft: string;
  setDraft: (draft: string) => void;
  registerScrollToBottom: (fn: () => void) => void;
  lastReadIndex: number; // 最后读取的消息索引（用于新消息提示）
}

const MessageContext = createContext<MessageContextType | undefined>(undefined);

const DRAFT_STORAGE_KEY = 'message_draft';
const MESSAGES_STORAGE_KEY = 'cached_messages';
const MAX_RECALL_TIME = 2 * 60 * 1000; // 2分钟内可以撤回

// 模拟发送人列表
const SENDERS = ['我', 'Alice', 'Bob', 'Charlie', 'Diana'];

/**
 * 生成随机历史消息
 */
function generateHistoryMessages(count: number, startIndex: number = 0): Message[] {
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
    '数据库查询性能需要优化',
    '前端页面加载速度有点慢',
    '后端接口响应时间正常',
    '用户界面设计需要改进',
    '功能测试全部通过',
  ];

  const messages: Message[] = [];
  const now = Date.now();

  for (let i = 0; i < count; i++) {
    const index = startIndex + i;
    const randomContent = sampleMessages[Math.floor(Math.random() * sampleMessages.length)];
    const randomSender = SENDERS[Math.floor(Math.random() * SENDERS.length)];
    // 生成时间戳，使消息分布在不同的日期
    const daysAgo = Math.floor(index / 50); // 每50条消息为一天
    const timestamp = now - daysAgo * 24 * 60 * 60 * 1000 - (index % 50) * 60000 - Math.random() * 30000;

    messages.push({
      id: `msg_history_${index}_${timestamp}`,
      content: randomContent,
      timestamp,
      status: 'success',
      sender: randomSender,
      canRecall: false,
    });
  }

  return messages;
}

export function MessageProvider({ children }: { children: ReactNode }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [searchFilter, setSearchFilter] = useState<SearchFilter>({ keyword: '', sender: '' });
  const [hasMoreMessages, setHasMoreMessages] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [pendingMessages, setPendingMessages] = useState<Message[]>([]);
  const [draft, setDraftState] = useState('');
  const [lastReadIndex, setLastReadIndex] = useState(0);
  const scrollToBottomFnRef = useRef<(() => void) | null>(null);
  const currentMaxIndexRef = useRef(0);

  // 注册滚动到底部的回调
  const registerScrollToBottom = useCallback((fn: () => void) => {
    scrollToBottomFnRef.current = fn;
  }, []);

  // 滚动到底部
  const scrollToBottom = useCallback(() => {
    if (scrollToBottomFnRef.current) {
      scrollToBottomFnRef.current();
    }
  }, []);

  // 从 localStorage 恢复草稿
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedDraft = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (savedDraft) {
        setDraftState(savedDraft);
      }
    }
  }, []);

  // 保存草稿到 localStorage
  const setDraft = useCallback((newDraft: string) => {
    setDraftState(newDraft);
    if (typeof window !== 'undefined') {
      if (newDraft) {
        localStorage.setItem(DRAFT_STORAGE_KEY, newDraft);
      } else {
        localStorage.removeItem(DRAFT_STORAGE_KEY);
      }
    }
  }, []);

  // 过滤消息
  const filteredMessages = React.useMemo(() => {
    let filtered = messages;

    if (searchFilter.keyword) {
      const keyword = searchFilter.keyword.toLowerCase();
      filtered = filtered.filter((msg) => msg.content.toLowerCase().includes(keyword));
    }

    if (searchFilter.sender) {
      filtered = filtered.filter((msg) => msg.sender === searchFilter.sender);
    }

    return filtered;
  }, [messages, searchFilter]);

  /**
   * 内部发送消息函数
   */
  const addMessageInternal = useCallback(async (content: string, tempId?: string) => {
    const messageId = tempId || `msg_temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const newMessage: Message = {
      id: messageId,
      content,
      timestamp: Date.now(),
      status: 'sending',
      sender: '我',
      canRecall: true,
    };

    // 先添加到列表，显示"发送中"状态
    setMessages((prev) => [...prev, newMessage]);
    setLastReadIndex((prev) => prev + 1);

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
          msg.id === messageId
            ? {
                ...msg,
                id: response.data.messageId || messageId,
                status: 'success' as MessageStatus,
                timestamp: response.data.timestamp || msg.timestamp,
                canRecall: Date.now() - msg.timestamp < MAX_RECALL_TIME,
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
  }, []);

  /**
   * 重试待发送的消息
   */
  const retryPendingMessages = useCallback(async () => {
    if (pendingMessages.length === 0) return;

    const messagesToRetry = [...pendingMessages];
    setPendingMessages([]);

    for (const msg of messagesToRetry) {
      await addMessageInternal(msg.content, msg.id);
    }
  }, [pendingMessages, addMessageInternal]);

  // 网络状态监听
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleOnline = () => {
      setIsOnline(true);
      // 重连后发送待发送的消息
      retryPendingMessages();
    };

    const handleOffline = () => {
      setIsOnline(false);
    };

    // 模拟网络状态（实际项目中应该使用真实的网络事件）
    // 这里为了演示，使用定时器模拟
    const interval = setInterval(() => {
      // 10% 的概率切换网络状态（仅用于演示）
      if (Math.random() < 0.1) {
        setIsOnline((prev) => {
          const newState = !prev;
          if (newState) {
            // 网络恢复时重试
            setTimeout(() => retryPendingMessages(), 100);
          }
          return newState;
        });
      }
    }, 5000);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      clearInterval(interval);
    };
  }, [retryPendingMessages]);

  /**
   * 初始化历史消息
   */
  const initializeMessages = useCallback((count: number) => {
    const historyMessages = generateHistoryMessages(count, 0);
    currentMaxIndexRef.current = count - 1;
    setMessages(historyMessages);
    setLastReadIndex(historyMessages.length - 1);
  }, []);

  /**
   * 加载更多历史消息（分页）
   */
  const loadMoreMessages = useCallback(async () => {
    if (isLoadingMore || !hasMoreMessages) return;

    setIsLoadingMore(true);
    try {
      // 模拟异步加载
      await new Promise((resolve) => setTimeout(resolve, 500));
      
      const pageSize = 50;
      const newMessages = generateHistoryMessages(pageSize, currentMaxIndexRef.current + 1);
      currentMaxIndexRef.current += pageSize;

      // 如果加载的消息少于页面大小，说明没有更多了
      if (newMessages.length < pageSize) {
        setHasMoreMessages(false);
      }

      // 将新消息插入到列表开头
      setMessages((prev) => [...newMessages, ...prev]);
    } catch (error) {
      console.error('加载更多消息失败:', error);
    } finally {
      setIsLoadingMore(false);
    }
  }, [isLoadingMore, hasMoreMessages]);

  /**
   * 添加新消息（发送）
   */
  const addMessage = useCallback(async (content: string) => {
    if (!isOnline) {
      // 离线时，将消息加入待发送队列
      const tempId = `msg_temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const pendingMessage: Message = {
        id: tempId,
        content,
        timestamp: Date.now(),
        status: 'sending',
        sender: '我',
        canRecall: true,
      };
      setPendingMessages((prev) => [...prev, pendingMessage]);
      setMessages((prev) => [...prev, pendingMessage]);
      setLastReadIndex((prev) => prev + 1);
      return;
    }

    await addMessageInternal(content);
  }, [isOnline, addMessageInternal]);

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
                canRecall: Date.now() - msg.timestamp < MAX_RECALL_TIME,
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

  /**
   * 撤回消息
   */
  const recallMessage = useCallback((messageId: string) => {
    const message = messages.find((msg) => msg.id === messageId);
    if (!message || !message.canRecall || message.status !== 'success') return;

    // 检查是否在撤回时间范围内
    const timeSinceSent = Date.now() - message.timestamp;
    if (timeSinceSent > MAX_RECALL_TIME) return;

    setMessages((prev) =>
      prev.map((msg) =>
        msg.id === messageId
          ? {
              ...msg,
              isRecalled: true,
              content: '[消息已撤回]',
            }
          : msg
      )
    );
  }, [messages]);

  /**
   * 删除消息
   */
  const deleteMessage = useCallback((messageId: string) => {
    setMessages((prev) => prev.filter((msg) => msg.id !== messageId));
  }, []);

  return (
    <MessageContext.Provider
      value={{
        messages,
        filteredMessages,
        searchFilter,
        setSearchFilter,
        addMessage,
        retryMessage,
        recallMessage,
        deleteMessage,
        initializeMessages,
        loadMoreMessages,
        hasMoreMessages,
        isLoadingMore,
        isOnline,
        pendingMessages,
        draft,
        setDraft,
        registerScrollToBottom,
        lastReadIndex,
      }}
    >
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
