/**
 * 消息发送相关 API
 */

import { request, RequestResponse } from '../request';

// 消息发送请求参数
export interface SendMessageRequest {
  content: string;
  recipient?: string;
  type?: 'text' | 'image' | 'file';
}

// 消息发送响应
export interface SendMessageResponse {
  success: boolean;
  messageId?: string;
  message?: string;
  timestamp?: number;
}

/**
 * 模拟延迟函数
 * @param min 最小延迟时间（毫秒）
 * @param max 最大延迟时间（毫秒）
 */
function randomDelay(min: number, max: number): Promise<void> {
  const delay = Math.random() * (max - min) + min;
  return new Promise((resolve) => setTimeout(resolve, delay));
}

/**
 * 模拟消息发送接口函数
 * 随机返回成功或失败，延迟 0.5 至 2 秒
 * 
 * @param data 消息数据
 * @returns Promise<RequestResponse<SendMessageResponse>>
 */
export async function sendMessage(
  data: SendMessageRequest
): Promise<RequestResponse<SendMessageResponse>> {
  // 模拟网络延迟（0.5 至 2 秒）
  await randomDelay(500, 2000);

  // 随机决定成功或失败（70% 成功率）
  const isSuccess = Math.random() > 0.3;

  if (isSuccess) {
    // 成功响应
    return {
      data: {
        success: true,
        messageId: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        message: '消息发送成功',
        timestamp: Date.now(),
      },
      status: 200,
      statusText: 'OK',
      headers: new Headers(),
    };
  } else {
    // 失败响应
    const errorMessages = [
      '网络错误，请稍后重试',
      '接收方不在线',
      '消息内容不符合规范',
      '服务器暂时不可用',
    ];
    const randomMessage = errorMessages[Math.floor(Math.random() * errorMessages.length)];

    throw new Error(`发送失败: ${randomMessage}`);
  }
}

/**
 * 使用封装的 request 模块调用模拟接口的示例函数
 * 注意：这是一个示例，实际使用时需要真实的 API 端点
 * 
 * @param data 消息数据
 * @returns Promise<RequestResponse<SendMessageResponse>>
 */
export async function sendMessageWithRequest(
  data: SendMessageRequest
): Promise<RequestResponse<SendMessageResponse>> {
  try {
    // 这里假设有一个真实的 API 端点
    // 在实际项目中，创建对应的 API 路由
    const response = await request<SendMessageResponse>('/api/message/send', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return response;
  } catch (error) {
    // 错误处理已在 request 模块中完成
    throw error;
  }
}
