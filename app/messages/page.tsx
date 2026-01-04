'use client';

/**
 * 消息页面主组件
 * 整合所有功能：分页加载、搜索过滤、日期分组、离线重连、撤回删除、草稿保存、新消息提示
 */

import { useEffect } from 'react';
import { MessageProvider, useMessages } from '@/contexts/MessageContext';
import { MessageList } from '@/components/message/MessageList';
import { MessageInput } from '@/components/message/MessageInput';
import { MessageSearch } from '@/components/message/MessageSearch';

function MessagesContent() {
  const {
    filteredMessages,
    initializeMessages,
    loadMoreMessages,
    hasMoreMessages,
    isLoadingMore,
    isOnline,
    pendingMessages,
  } = useMessages();

  // 页面初始化时生成 200 条历史消息
  useEffect(() => {
    initializeMessages(200);
  }, [initializeMessages]);

  return (
    <div className="flex flex-col h-screen bg-background">
      {/* 头部 */}
      <div className="border-b bg-background px-4 py-3">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-semibold">消息列表</h1>
            <p className="text-sm text-muted-foreground">
              共 {filteredMessages.length} 条消息
              {pendingMessages.length > 0 && ` (${pendingMessages.length} 条待发送)`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div
              className={`h-2 w-2 rounded-full ${isOnline ? 'bg-green-500' : 'bg-red-500'}`}
              title={isOnline ? '在线' : '离线'}
            />
            <span className="text-xs text-muted-foreground">{isOnline ? '在线' : '离线'}</span>
          </div>
        </div>
      </div>

      {/* 搜索栏 */}
      <MessageSearch />

      {/* 消息列表（虚拟滚动、分页加载、日期分组、新消息提示） */}
      <MessageList
        messages={filteredMessages}
        onRetry={() => {
          // retryMessage 会在 MessageItem 中通过 Context 调用，这里可以留空
        }}
        onLoadMore={loadMoreMessages}
        hasMore={hasMoreMessages}
        isLoadingMore={isLoadingMore}
      />

      {/* 输入框（草稿保存） */}
      <MessageInput />z
    </div>
  );
}

export default function MessagesPage() {
  return (
    <MessageProvider>
      <MessagesContent />
    </MessageProvider>
  );
}
