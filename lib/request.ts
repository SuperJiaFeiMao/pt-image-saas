/**
 * HTTP 请求封装模块
 * 提供统一的请求接口，包含基础 URL、超时和错误处理
 */

// 请求配置接口
export interface RequestConfig extends RequestInit {
  timeout?: number; // 超时时间（毫秒）
  baseURL?: string; // 基础 URL，会覆盖默认配置
}

// 请求响应接口
export interface RequestResponse<T = any> {
  data: T;
  status: number;
  statusText: string;
  headers: Headers;
}

// 请求错误接口
export class RequestError extends Error {
  status?: number;
  statusText?: string;
  data?: any;

  constructor(message: string, status?: number, statusText?: string, data?: any) {
    super(message);
    this.name = 'RequestError';
    this.status = status;
    this.statusText = statusText;
    this.data = data;
  }
}

// 默认配置
const DEFAULT_CONFIG: {
  baseURL: string;
  timeout: number;
} = {
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL || '',
  timeout: 10000, // 默认 10 秒超时
};

/**
 * 创建带超时的 fetch 请求
 */
function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeout: number = DEFAULT_CONFIG.timeout
): Promise<Response> {
  return Promise.race([
    fetch(url, options),
    new Promise<Response>((_, reject) =>
      setTimeout(() => reject(new RequestError(`请求超时: ${url}`)), timeout)
    ),
  ]) as Promise<Response>;
}

/**
 * 处理响应
 */
async function handleResponse<T>(response: Response): Promise<RequestResponse<T>> {
  // 尝试解析 JSON，如果失败则返回文本
  let data: T;
  const contentType = response.headers.get('content-type');
  
  try {
    if (contentType && contentType.includes('application/json')) {
      data = await response.json();
    } else {
      data = (await response.text()) as T;
    }
  } catch (error) {
    data = {} as T;
  }

  if (!response.ok) {
    throw new RequestError(
      `请求失败: ${response.statusText}`,
      response.status,
      response.statusText,
      data
    );
  }

  return {
    data,
    status: response.status,
    statusText: response.statusText,
    headers: response.headers,
  };
}

/**
 * 统一的 HTTP 请求方法
 */
export async function request<T = any>(
  url: string,
  config: RequestConfig = {}
): Promise<RequestResponse<T>> {
  const {
    timeout = DEFAULT_CONFIG.timeout,
    baseURL = DEFAULT_CONFIG.baseURL,
    headers = {},
    ...restConfig
  } = config;

  // 构建完整 URL
  const fullUrl = baseURL ? `${baseURL}${url}` : url;

  // 默认请求头
  const defaultHeaders: HeadersInit = {
    'Content-Type': 'application/json',
    ...headers,
  };

  try {
    const response = await fetchWithTimeout(
      fullUrl,
      {
        ...restConfig,
        headers: defaultHeaders,
      },
      timeout
    );

    return await handleResponse<T>(response);
  } catch (error) {
    // 如果是 RequestError，直接抛出
    if (error instanceof RequestError) {
      throw error;
    }

    // 其他错误统一处理
    throw new RequestError(
      error instanceof Error ? error.message : '请求失败',
      undefined,
      undefined,
      error
    );
  }
}

/**
 * GET 请求
 */
export async function get<T = any>(
  url: string,
  config?: Omit<RequestConfig, 'method' | 'body'>
): Promise<RequestResponse<T>> {
  return request<T>(url, { ...config, method: 'GET' });
}

/**
 * POST 请求
 */
export async function post<T = any>(
  url: string,
  data?: any,
  config?: Omit<RequestConfig, 'method' | 'body'>
): Promise<RequestResponse<T>> {
  return request<T>(url, {
    ...config,
    method: 'POST',
    body: data ? JSON.stringify(data) : undefined,
  });
}

/**
 * PUT 请求
 */
export async function put<T = any>(
  url: string,
  data?: any,
  config?: Omit<RequestConfig, 'method' | 'body'>
): Promise<RequestResponse<T>> {
  return request<T>(url, {
    ...config,
    method: 'PUT',
    body: data ? JSON.stringify(data) : undefined,
  });
}

/**
 * DELETE 请求
 */
export async function del<T = any>(
  url: string,
  config?: Omit<RequestConfig, 'method' | 'body'>
): Promise<RequestResponse<T>> {
  return request<T>(url, { ...config, method: 'DELETE' });
}

/**
 * PATCH 请求
 */
export async function patch<T = any>(
  url: string,
  data?: any,
  config?: Omit<RequestConfig, 'method' | 'body'>
): Promise<RequestResponse<T>> {
  return request<T>(url, {
    ...config,
    method: 'PATCH',
    body: data ? JSON.stringify(data) : undefined,
  });
}
