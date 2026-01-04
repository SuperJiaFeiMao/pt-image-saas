'use client';

/**
 * 消息项组件
 * 显示单条消息，支持发送中/成功/失败状态、撤回/删除、高亮显示
 */

import React, { useState } from 'react';
import { Message } from '@/lib/types/message';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Loader2, AlertCircle, RefreshCw, RotateCcw, Trash2, MoreVertical } from 'lucide-react';
import { useMessages } from '@/contexts/MessageContext';

interface MessageItemProps {
  message: Message;
  onRetry: (messageId: string) => void;
  searchKeyword?: string;
}

/**
 * 高亮显示匹配的关键字
 */
function HighlightText({ text, keyword }: { text: string; keyword?: string }) {
  if (!keyword) {
    return <>{text}</>;
  }

  const parts = text.split(new RegExp(`(${keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'));
  return (
    <>
      {parts.map((part, index) =>
        part.toLowerCase() === keyword.toLowerCase() ? (
          <mark key={index} className="bg-yellow-200 dark:bg-yellow-900">
            {part}
          </mark>
        ) : (
          <span key={index}>{part}</span>
        )
      )}
    </>
  );
}

export function MessageItem({ message, onRetry, searchKeyword }: MessageItemProps) {
  const { recallMessage, deleteMessage, retryMessage, searchFilter } = useMessages();
  const [showActions, setShowActions] = useState(false);

  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
  };

  const getStatusIcon = () => {
    switch (message.status) {
      case 'sending':
        return <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />;
      case 'failed':
        return <AlertCircle className="h-3 w-3 text-destructive" />;
      default:
        return null;
    }
  };

  const getStatusText = () => {
    switch (message.status) {
      case 'sending':
        return '发送中';
      case 'failed':
        return message.errorMessage || '发送失败';
      default:
        return null;
    }
  };

  const handleRecall = () => {
    recallMessage(message.id);
    setShowActions(false);
  };

  const handleDelete = () => {
    if (confirm('确定要删除这条消息吗？')) {
      deleteMessage(message.id);
      setShowActions(false);
    }
  };

  const canRecall = message.canRecall && message.status === 'success' && !message.isRecalled;
  const isMyMessage = message.sender === '我';

  return (
    <div
      className={cn(
        'flex flex-col gap-1 px-4 py-3 hover:bg-muted/50 transition-colors group relative',
        message.status === 'failed' && 'bg-destructive/5',
        message.isRecalled && 'opacity-60'
      )}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
    >
      <div className="flex items-start gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            {message.sender && (
              <span className="text-xs font-medium text-muted-foreground">{message.sender}</span>
            )}
            <span className="text-sm text-muted-foreground">{formatTime(message.timestamp)}</span>
            {getStatusIcon()}
            {message.status === 'sending' && (
              <span className="text-xs text-muted-foreground">{getStatusText()}</span>
            )}
          </div>
          <div className="text-sm text-foreground wrap-break-word">
            <HighlightText text={message.content} keyword={searchFilter.keyword || searchKeyword} />
          </div>
          {message.status === 'failed' && (
            <div className="flex items-center gap-2 mt-2">
              <span className="text-xs text-destructive">{getStatusText()}</span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => retryMessage(message.id)}
                className="h-6 px-2 text-xs"
              >
                <RefreshCw className="h-3 w-3 mr-1" />
                重试
              </Button>
            </div>
          )}
        </div>

        {/* 操作按钮（鼠标悬停时显示） */}
        {showActions && isMyMessage && message.status === 'success' && (
          <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            {canRecall && (
              <Button
                variant="ghost"
                size="icon"
                onClick={handleRecall}
                className="h-7 w-7"
                title="撤回"
              >
                <RotateCcw className="h-3 w-3" />
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              onClick={handleDelete}
              className="h-7 w-7 text-destructive hover:text-destructive"
              title="删除"
            >
              <Trash2 className="h-3 w-3" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
