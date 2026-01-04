'use client';

/**
 * 消息输入组件
 * 提供输入框和发送按钮
 */

import React, { useState, KeyboardEvent } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Send } from 'lucide-react';
import { useMessages } from '@/contexts/MessageContext';

export function MessageInput() {
  const [inputValue, setInputValue] = useState('');
  const [isSending, setIsSending] = useState(false);
  const { addMessage } = useMessages();

  const handleSend = async () => {
    const trimmedValue = inputValue.trim();
    if (!trimmedValue || isSending) return;

    setIsSending(true);
    setInputValue('');

    try {
      await addMessage(trimmedValue);
    } catch (error) {
      console.error('发送消息失败:', error);
      // 如果发送失败，恢复输入内容
      setInputValue(trimmedValue);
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
