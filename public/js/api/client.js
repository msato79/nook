/**
 * API クライアント
 * 全てのAPI呼び出しを統一管理
 */

class ApiClient {
  constructor() {
    this.baseUrl = '';
  }

  async request(endpoint, options = {}) {
    const url = `${this.baseUrl}${endpoint}`;
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      },
      ...options
    };

    try {
      const response = await fetch(url, config);
      
      if (!response.ok) {
        throw new Error(`API request failed: ${response.status} ${response.statusText}`);
      }
      
      return await response.json();
    } catch (error) {
      console.error(`API request error for ${endpoint}:`, error);
      throw error;
    }
  }

  // GET リクエスト
  async get(endpoint, params = {}) {
    const url = new URL(endpoint, window.location.origin);
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        url.searchParams.append(key, value);
      }
    });
    
    return this.request(url.pathname + url.search);
  }

  // POST リクエスト
  async post(endpoint, data = {}, params = {}) {
    let url = endpoint;
    
    // クエリパラメータがある場合は追加
    if (Object.keys(params).length > 0) {
      const urlObj = new URL(endpoint, window.location.origin);
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          urlObj.searchParams.append(key, value);
        }
      });
      url = urlObj.pathname + urlObj.search;
    }
    
    return this.request(url, {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }
}

// シングルトンインスタンス
export const apiClient = new ApiClient();

