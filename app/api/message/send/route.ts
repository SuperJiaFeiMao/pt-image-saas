import { NextRequest, NextResponse } from 'next/server';

/**
 * 模拟消息发送 API 路由
 * 这是一个可选的实际 API 端点示例，用于配合 lib/api/message.ts 中的 sendMessageWithRequest 函数使用
 */

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { content } = body;

    // 模拟处理延迟（0.5 至 2 秒）
    const delay = Math.random() * 1500 + 500;
    await new Promise((resolve) => setTimeout(resolve, delay));

    // 随机决定成功或失败（70% 成功率）
    const isSuccess = Math.random() > 0.3;

    if (isSuccess) {
      return NextResponse.json(
        {
          success: true,
          messageId: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          message: '消息发送成功',
          timestamp: Date.now(),
        },
        { status: 200 }
      );
    } else {
      const errorMessages = [
        '网络错误，请稍后重试',
        '接收方不在线',
        '消息内容不符合规范',
        '服务器暂时不可用',
      ];
      const randomMessage = errorMessages[Math.floor(Math.random() * errorMessages.length)];

      return NextResponse.json(
        {
          success: false,
          message: randomMessage,
          timestamp: Date.now(),
        },
        { status: 400 }
      );
    }
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message: '服务器内部错误',
        timestamp: Date.now(),
      },
      { status: 500 }
    );
  }
}
