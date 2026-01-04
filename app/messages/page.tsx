'use client';

/**
 * 消息页面主组件
 */

import { useEffect } from 'react';
import { MessageProvider, useMessages } from '@/contexts/MessageContext';
import { MessageList } from '@/components/message/MessageList';
import { MessageInput } from '@/components/message/MessageInput';

function MessagesContent() {
  const { messages, retryMessage, initializeMessages } = useMessages();

  // 页面初始化时生成 200 条历史消息
  useEffect(() => {
    initializeMessages(200);
  }, [initializeMessages]);

  return (
    <div className="flex flex-col h-screen bg-background">
      {/* 头部 */}
      <div className="border-b bg-background px-4 py-3">
        <h1 className="text-lg font-semibold">消息列表</h1>
        <p className="text-sm text-muted-foreground">共 {messages.length} 条消息</p>
      </div>

      {/* 消息列表（虚拟滚动） */}
      <MessageList messages={messages} onRetry={retryMessage} />

      {/* 输入框 */}
      <MessageInput />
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
