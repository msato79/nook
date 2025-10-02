/**
 * API エンドポイント定義
 * 全てのAPI呼び出しをここで管理
 */

import { apiClient } from './client.js';

export const api = {
  // 嗜好関連
  preferences: {
    // 初回嗜好設定
    async firstTime(pref) {
      return apiClient.post('/api/preference/first-time', {
        preferences: {
          baseInfo: { gender: pref.gender || 'unisex' },
          imageUrls: [],
        },
        grounding: false,
        extraPrompt: pref.extraPrompt || '',
      });
    },

    // 嗜好に基づくおすすめ取得
    async recommend(userPreferences) {
      return apiClient.post('/api/preference/recommend', {
        userPreferences,
        sessionCount: 1
      });
    },

    // 嗜好更新
    async update(userPreferences) {
      return apiClient.post('/api/preference/update', { userPreferences });
    }
  },

  // アイテム関連
  items: {
    // カスタムテキスト検索
    async searchByText(text, limit = 20, offset = 0) {
      return apiClient.get('/api/items/similar-to/custom-text/' + encodeURIComponent(text), {
        limit,
        offset
      });
    },

    // 混合おすすめ
    async getMixedRecommendations(userPreferences, limit = 20) {
      return apiClient.post('/api/items/recommend-mixed', {
        userPreferences,
        limit
      });
    },

    // スタイルIDに基づく類似アイテム
    async getSimilarToStyle(styleId, limit = 20) {
      return apiClient.get(`/api/items/similar-to/style/${styleId}`, { limit });
    }
  },

  // スタイル関連
  styles: {
    // カスタムテキスト検索
    async searchByText(text, limit = 30) {
      return apiClient.get('/api/styles/similar-to/custom-text/' + encodeURIComponent(text), {
        limit
      });
    },

    // スタイルIDに基づく類似スタイル
    async getSimilarToStyle(styleId, limit = 15) {
      return apiClient.get(`/api/styles/similar-to/style/${styleId}`, { limit });
    },

    // ディスプレイIDに基づく類似スタイル
    async getSimilarToDisplay(displayId, limit = 15) {
      return apiClient.get(`/api/styles/similar-to/display/${displayId}`, { limit });
    },

    // アイテムIDに基づく類似スタイル
    async getSimilarToItem(itemId, limit = 15) {
      return apiClient.get(`/api/styles/similar-to/item/${itemId}`, { limit });
    }
  },

  // キーワード生成
  keywords: {
    // ボードIDからキーワード生成
    async generateSuggestions(boardIds) {
      return apiClient.get('/api/keywords/generate/suggestions', {
        boardIds: boardIds.join(',')
      });
    },

    // キーワード拡張（嗜好ベース）
    async expandKeywords(keyword, userPreferences, imageBase64 = null, imageUrl = null) {
      const body = {
        userPreferences
      };
      
      if (imageBase64) {
        body.image_base64 = imageBase64;
      }
      if (imageUrl) {
        body.image_url = imageUrl;
      }
      
      return apiClient.post('/api/keywords/generate/search', body, {
        keyword: keyword
      });
    }
  }
};
