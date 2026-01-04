'use client';

/**
 * 消息输入组件
 * 提供输入框和发送按钮，支持草稿保存
 */

import React, { useState, KeyboardEvent, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Send } from 'lucide-react';
import { useMessages } from '@/contexts/MessageContext';

export function MessageInput() {
  const { addMessage, draft, setDraft, isOnline } = useMessages();
  const [inputValue, setInputValue] = useState(draft);
  const [isSending, setIsSending] = useState(false);

  // 从 Context 恢复草稿
  useEffect(() => {
    if (draft) {
      setInputValue(draft);
    }
  }, [draft]);

  // 实时保存草稿
  useEffect(() => {
    const timer = setTimeout(() => {
      setDraft(inputValue);
    }, 300); // 防抖，300ms 后保存

    return () => clearTimeout(timer);
  }, [inputValue, setDraft]);

  const handleSend = async () => {
    const trimmedValue = inputValue.trim();
    if (!trimmedValue || isSending) return;

    setIsSending(true);
    const valueToSend = trimmedValue;
    setInputValue('');
    setDraft(''); // 清空草稿

    try {
      await addMessage(valueToSend);
    } catch (error) {
      console.error('发送消息失败:', error);
      // 如果发送失败，恢复输入内容
      setInputValue(valueToSend);
      setDraft(valueToSend);
    } finally {
      setIsSending(false);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="border-t bg-background p-4">
      {!isOnline && (
        <div className="mb-2 text-xs text-muted-foreground bg-yellow-50 dark:bg-yellow-900/20 px-2 py-1 rounded">
          网络已断开，消息将在网络恢复后发送
        </div>
      )}
      <div className="flex gap-2">
        <Input
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="输入消息... (按 Enter 发送)"
          disabled={isSending}
          className="flex-1"
        />
        <Button onClick={handleSend} disabled={!inputValue.trim() || isSending} size="default">
          {isSending ? (
            <>
              <span className="animate-spin mr-2">⏳</span>
              发送中
            </>
          ) : (
            <>
              <Send className="h-4 w-4 mr-2" />
              发送
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
