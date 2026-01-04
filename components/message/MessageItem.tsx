'use client';

/**
 * 消息项组件
 * 显示单条消息，支持发送中/成功/失败状态
 */

import React from 'react';
import { Message } from '@/lib/types/message';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Loader2, AlertCircle, RefreshCw } from 'lucide-react';

interface MessageItemProps {
  message: Message;
  onRetry: (messageId: string) => void;
}

export function MessageItem({ message, onRetry }: MessageItemProps) {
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

  return (
    <div
      className={cn(
        'flex flex-col gap-1 px-4 py-3 hover:bg-muted/50 transition-colors',
        message.status === 'failed' && 'bg-destructive/5'
      )}
    >
      <div className="flex items-start gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-sm text-muted-foreground">{formatTime(message.timestamp)}</span>
            {getStatusIcon()}
            {message.status === 'sending' && (
              <span className="text-xs text-muted-foreground">{getStatusText()}</span>
            )}
          </div>
          <div className="text-sm text-foreground break-words">{message.content}</div>
          {message.status === 'failed' && (
            <div className="flex items-center gap-2 mt-2">
              <span className="text-xs text-destructive">{getStatusText()}</span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => onRetry(message.id)}
                className="h-6 px-2 text-xs"
              >
                <RefreshCw className="h-3 w-3 mr-1" />
                重试
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
