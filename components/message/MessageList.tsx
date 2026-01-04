 'use client';

/**
 * 消息列表组件（虚拟滚动优化）
 * 使用虚拟滚动技术，只渲染可见区域的消息，提升性能
 */

import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { Message } from '@/lib/types/message';
import { MessageItem } from './MessageItem';

interface MessageListProps {
  messages: Message[];
  onRetry: (messageId: string) => void;
  itemHeight?: number; // 预估的每条消息高度
  overscan?: number; // 预渲染的额外项目数
}

const DEFAULT_ITEM_HEIGHT = 80; // 默认消息项高度（像素）
const DEFAULT_OVERSCAN = 5; // 默认预渲染5条额外消息

export function MessageList({
  messages,
  onRetry,
  itemHeight = DEFAULT_ITEM_HEIGHT,
  overscan = DEFAULT_OVERSCAN,
}: MessageListProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerHeight, setContainerHeight] = useState(0);
  const [scrollTop, setScrollTop] = useState(0);

  // 计算可见区域
  const { startIndex, endIndex, visibleMessages, totalHeight, offsetY } = useMemo(() => {
    if (messages.length === 0) {
      return {
        startIndex: 0,
        endIndex: 0,
        visibleMessages: [],
        totalHeight: 0,
        offsetY: 0,
      };
    }

    // 计算可见区域的起始和结束索引
    const visibleStart = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan);
    const visibleEnd = Math.min(
      messages.length - 1,
      Math.ceil((scrollTop + containerHeight) / itemHeight) + overscan
    );

    const visible = messages.slice(visibleStart, visibleEnd + 1);

    return {
      startIndex: visibleStart,
      endIndex: visibleEnd,
      visibleMessages: visible,
      totalHeight: messages.length * itemHeight,
      offsetY: visibleStart * itemHeight,
    };
  }, [messages, scrollTop, containerHeight, itemHeight, overscan]);

  // 更新容器高度
  useEffect(() => {
    const updateHeight = () => {
      if (containerRef.current) {
        setContainerHeight(containerRef.current.clientHeight);
      }
    };

    updateHeight();
    window.addEventListener('resize', updateHeight);
    return () => window.removeEventListener('resize', updateHeight);
  }, []);

  // 处理滚动事件
  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    setScrollTop(e.currentTarget.scrollTop);
  }, []);

  // 滚动到底部
  const scrollToBottom = useCallback(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, []);

  // 初始化时滚动到底部（仅当消息列表首次加载时）
  const isInitializedRef = useRef(false);
  useEffect(() => {
    if (messages.length > 0 && !isInitializedRef.current && containerRef.current) {
      isInitializedRef.current = true;
      // 使用 setTimeout 确保 DOM 渲染完成后再滚动
      setTimeout(() => {
        scrollToBottom();
      }, 0);
    }
  }, [messages.length, scrollToBottom]);

  // 当有新消息发送时，自动滚动到底部
  useEffect(() => {
    const lastMessage = messages[messages.length - 1];
    if (lastMessage && (lastMessage.status === 'sending' || lastMessage.status === 'success')) {
      // 使用 requestAnimationFrame 确保 DOM 更新后再滚动
      requestAnimationFrame(() => {
        scrollToBottom();
      });
    }
  }, [messages.length, scrollToBottom]);

  if (messages.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-muted-foreground">
        <p>暂无消息</p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="flex-1 overflow-y-auto"
      onScroll={handleScroll}
      style={{ scrollBehavior: 'smooth' }}
    >
      <div style={{ height: totalHeight, position: 'relative' }}>
        <div style={{ transform: `translateY(${offsetY}px)` }}>
          {visibleMessages.map((message, index) => (
            <div key={message.id} style={{ height: itemHeight }}>
              <MessageItem message={message} onRetry={onRetry} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
