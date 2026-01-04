'use client';

/**
 * 消息列表组件（虚拟滚动优化）
 * 支持分页加载、日期分组、粘性标题、新消息提示
 */

import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { Message } from '@/lib/types/message';
import { MessageItem } from './MessageItem';
import { useMessages } from '@/contexts/MessageContext';
import { Button } from '@/components/ui/button';
import { ArrowDown } from 'lucide-react';

interface MessageListProps {
  messages: Message[];
  onRetry: (messageId: string) => void;
  onLoadMore: () => Promise<void>;
  hasMore: boolean;
  isLoadingMore: boolean;
  itemHeight?: number;
  overscan?: number;
}

const DEFAULT_ITEM_HEIGHT = 80;
const DATE_HEADER_HEIGHT = 40;

interface DateGroup {
  date: string;
  messages: Message[];
  startIndex: number;
}

/**
 * 格式化日期标题
 */
function formatDateHeader(timestamp: number): string {
  const date = new Date(timestamp);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const dateStr = date.toDateString();
  const todayStr = today.toDateString();
  const yesterdayStr = yesterday.toDateString();

  if (dateStr === todayStr) {
    return '今天';
  } else if (dateStr === yesterdayStr) {
    return '昨天';
  } else {
    return date.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' });
  }
}

/**
 * 获取日期字符串（用于分组）
 */
function getDateString(timestamp: number): string {
  const date = new Date(timestamp);
  return date.toDateString();
}

/**
 * 按日期分组消息
 */
function groupMessagesByDate(messages: Message[]): DateGroup[] {
  const groups: DateGroup[] = [];
  let currentDate = '';
  let currentGroup: DateGroup | null = null;

  messages.forEach((msg, index) => {
    const dateStr = getDateString(msg.timestamp);

    if (dateStr !== currentDate) {
      // 新日期，创建新分组
      if (currentGroup) {
        groups.push(currentGroup);
      }
      currentDate = dateStr;
      currentGroup = {
        date: formatDateHeader(msg.timestamp),
        messages: [msg],
        startIndex: index,
      };
    } else {
      // 同一日期，添加到当前分组
      if (currentGroup) {
        currentGroup.messages.push(msg);
      }
    }
  });

  if (currentGroup) {
    groups.push(currentGroup);
  }

  return groups;
}

export function MessageList({
  messages,
  onRetry,
  onLoadMore,
  hasMore,
  isLoadingMore,
  itemHeight = DEFAULT_ITEM_HEIGHT,
}: MessageListProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [, setScrollTop] = useState(0); // 用于触发重新渲染以更新新消息提示
  const [stickyDate, setStickyDate] = useState<string | null>(null);
  const { lastReadIndex, registerScrollToBottom } = useMessages();

  // 按日期分组
  const dateGroups = useMemo(() => groupMessagesByDate(messages), [messages]);

  // 计算新消息数量
  const unreadCount = useMemo(() => {
    if (messages.length === 0) return 0;
    return Math.max(0, messages.length - 1 - lastReadIndex);
  }, [messages.length, lastReadIndex]);

  // 计算是否显示新消息提示（用户向上滚动时）
  const [showNewMessageTip, setShowNewMessageTip] = useState(false);
  
  // 在滚动事件处理函数中更新新消息提示状态
  const updateNewMessageTip = useCallback(() => {
    if (!containerRef.current || unreadCount === 0) {
      setShowNewMessageTip(false);
      return;
    }
    const container = containerRef.current;
    const scrollHeight = container.scrollHeight;
    const clientHeight = container.clientHeight;
    const currentScrollTop = container.scrollTop;
    // 如果滚动位置不在底部（距离底部超过100px），显示提示
    setShowNewMessageTip(scrollHeight - currentScrollTop - clientHeight > 100);
  }, [unreadCount]);

  // 滚动到底部
  const scrollToBottomInternal = useCallback(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, []);

  // 注册滚动到底部的回调
  useEffect(() => {
    registerScrollToBottom(scrollToBottomInternal);
  }, [registerScrollToBottom, scrollToBottomInternal]);

  // 处理滚动事件
  const handleScroll = useCallback(
    (e: React.UIEvent<HTMLDivElement>) => {
      const currentScrollTop = e.currentTarget.scrollTop;
      setScrollTop(currentScrollTop);

      // 检测粘性日期标题
      let currentStickyDate: string | null = null;
      let accumulatedHeight = 0;

      for (const group of dateGroups) {
        const groupHeight = group.messages.length * itemHeight + DATE_HEADER_HEIGHT;
        if (currentScrollTop >= accumulatedHeight && currentScrollTop < accumulatedHeight + groupHeight) {
          currentStickyDate = group.date;
          break;
        }
        accumulatedHeight += groupHeight;
      }

      setStickyDate(currentStickyDate);

      // 更新新消息提示
      updateNewMessageTip();

      // 检测是否滚动到顶部，触发加载更多
      if (currentScrollTop < 100 && hasMore && !isLoadingMore) {
        onLoadMore();
      }
    },
    [dateGroups, itemHeight, hasMore, isLoadingMore, onLoadMore, updateNewMessageTip]
  );

  // 初始化时滚动到底部
  const isInitializedRef = useRef(false);
  useEffect(() => {
    if (messages.length > 0 && !isInitializedRef.current && containerRef.current) {
      isInitializedRef.current = true;
      setTimeout(() => {
        scrollToBottomInternal();
      }, 0);
    }
  }, [messages.length, scrollToBottomInternal]);

  // 当有新消息发送时，自动滚动到底部（如果用户没有向上滚动）
  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    const isNearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 100;

    const lastMessage = messages[messages.length - 1];
    if (lastMessage && (lastMessage.status === 'sending' || lastMessage.status === 'success') && isNearBottom) {
      requestAnimationFrame(() => {
        scrollToBottomInternal();
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages.length, scrollToBottomInternal]);

  if (messages.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-muted-foreground">
        <p>暂无消息</p>
      </div>
    );
  }

  // 计算总高度（包含日期标题）
  const totalHeight = dateGroups.reduce((sum, group) => sum + group.messages.length * itemHeight + DATE_HEADER_HEIGHT, 0);

  return (
    <div className="flex-1 relative">
      {/* 粘性日期标题 */}
      {stickyDate && (
        <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b px-4 py-2">
          <span className="text-sm font-medium text-muted-foreground">{stickyDate}</span>
        </div>
      )}

      {/* 新消息提示 */}
      {showNewMessageTip && (
        <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 z-20">
          <Button
            variant="default"
            size="sm"
            onClick={scrollToBottomInternal}
            className="shadow-lg"
          >
            <ArrowDown className="h-4 w-4 mr-2" />
            {unreadCount} 条新消息
          </Button>
        </div>
      )}

      {/* 消息列表容器 */}
      <div
        ref={containerRef}
        className="flex-1 overflow-y-auto h-full"
        onScroll={handleScroll}
        style={{ scrollBehavior: 'smooth' }}
      >
        <div style={{ height: totalHeight, position: 'relative' }}>
          {dateGroups.map((group, groupIndex) => {
            let offsetY = 0;
            for (let i = 0; i < groupIndex; i++) {
              offsetY += dateGroups[i].messages.length * itemHeight + DATE_HEADER_HEIGHT;
            }

            return (
              <div key={group.date} style={{ transform: `translateY(${offsetY}px)` }}>
                {/* 日期标题 */}
                <div
                  className="sticky top-0 z-10 bg-background border-b px-4 py-2"
                  style={{ height: DATE_HEADER_HEIGHT }}
                >
                  <span className="text-sm font-medium text-muted-foreground">{group.date}</span>
                </div>

                {/* 该日期的消息列表 */}
                {group.messages.map((message) => (
                  <div key={message.id} style={{ height: itemHeight }}>
                    <MessageItem message={message} onRetry={onRetry} />
                  </div>
                ))}
              </div>
            );
          })}

          {/* 加载更多指示器 */}
          {isLoadingMore && (
            <div className="px-4 py-2 text-center text-sm text-muted-foreground">加载中...</div>
          )}
          {!hasMore && messages.length > 50 && (
            <div className="px-4 py-2 text-center text-sm text-muted-foreground">没有更多消息了</div>
          )}
        </div>
      </div>
    </div>
  );
}
