'use client';

/**
 * 消息搜索组件
 * 支持关键字搜索和发送人过滤
 */

import React from 'react';
import { Input } from '@/components/ui/input';
import { useMessages } from '@/contexts/MessageContext';
import { Search, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

const SENDERS = ['我', 'Alice', 'Bob', 'Charlie', 'Diana'];

export function MessageSearch() {
  const { searchFilter, setSearchFilter, messages } = useMessages();

  // 获取所有发送人列表（去重）
  const allSenders = React.useMemo(() => {
    const senders = new Set<string>();
    messages.forEach((msg) => {
      if (msg.sender) {
        senders.add(msg.sender);
      }
    });
    return Array.from(senders).sort();
  }, [messages]);

  const handleKeywordChange = (value: string) => {
    setSearchFilter({ ...searchFilter, keyword: value });
  };

  const handleSenderChange = (sender: string) => {
    setSearchFilter({ ...searchFilter, sender: sender === searchFilter.sender ? '' : sender });
  };

  const clearSearch = () => {
    setSearchFilter({ keyword: '', sender: '' });
  };

  const hasActiveFilter = searchFilter.keyword || searchFilter.sender;

  return (
    <div className="border-b bg-background p-4 space-y-3">
      {/* 关键字搜索 */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          value={searchFilter.keyword}
          onChange={(e) => handleKeywordChange(e.target.value)}
          placeholder="搜索消息内容..."
          className="pl-9 pr-9"
        />
        {searchFilter.keyword && (
          <Button
            variant="ghost"
            size="icon"
            className="absolute right-1 top-1/2 transform -translate-y-1/2 h-7 w-7"
            onClick={() => handleKeywordChange('')}
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* 发送人过滤 */}
      <div className="flex flex-wrap gap-2">
        <span className="text-sm text-muted-foreground flex items-center">发送人:</span>
        {allSenders.map((sender) => (
          <Button
            key={sender}
            variant={searchFilter.sender === sender ? 'default' : 'outline'}
            size="sm"
            onClick={() => handleSenderChange(sender)}
            className="h-7 text-xs"
          >
            {sender}
          </Button>
        ))}
        {hasActiveFilter && (
          <Button variant="ghost" size="sm" onClick={clearSearch} className="h-7 text-xs">
            清除筛选
          </Button>
        )}
      </div>
    </div>
  );
}
