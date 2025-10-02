/**
 * ユーザーフィードバックシステム
 * 推薦品質の評価と学習機能を提供
 */

export class FeedbackSystem {
  constructor() {
    this.feedbackData = new Map();
    this.learningRate = 0.1;
    this.feedbackWeights = {
      click: 0.3,
      like: 0.5,
      dislike: -0.3,
      purchase: 0.8,
      share: 0.4
    };
  }

  /**
   * ユーザーフィードバックを記録
   * @param {string} itemId - アイテムID
   * @param {string} action - アクション（click, like, dislike, purchase, share）
   * @param {Object} context - コンテキスト情報
   */
  recordFeedback(itemId, action, context = {}) {
    console.log(`📝 Recording feedback: ${action} for item ${itemId}`);
    
    const feedback = {
      itemId,
      action,
      timestamp: Date.now(),
      context,
      weight: this.feedbackWeights[action] || 0
    };

    // フィードバックを保存
    if (!this.feedbackData.has(itemId)) {
      this.feedbackData.set(itemId, []);
    }
    this.feedbackData.get(itemId).push(feedback);

    // 推薦重みを更新
    this.updateRecommendationWeights(itemId, action, context);

    // ローカルストレージに保存
    this.saveFeedbackToStorage();
  }

  /**
   * 推薦重みを更新
   * @param {string} itemId - アイテムID
   * @param {string} action - アクション
   * @param {Object} context - コンテキスト
   */
  updateRecommendationWeights(itemId, action, context) {
    const weight = this.feedbackWeights[action] || 0;
    
    // アイテム固有の重みを更新
    this.updateItemWeight(itemId, weight);
    
    // 特徴固有の重みを更新
    this.updateFeatureWeights(context, weight);
  }

  /**
   * アイテム重みを更新
   * @param {string} itemId - アイテムID
   * @param {number} weight - 重み
   */
  updateItemWeight(itemId, weight) {
    const currentWeight = this.getItemWeight(itemId);
    const newWeight = currentWeight + (weight * this.learningRate);
    
    // 重みを制限（-1 から 1 の範囲）
    const clampedWeight = Math.max(-1, Math.min(1, newWeight));
    
    localStorage.setItem(`item_weight_${itemId}`, clampedWeight.toString());
  }

  /**
   * 特徴重みを更新
   * @param {Object} context - コンテキスト
   * @param {number} weight - 重み
   */
  updateFeatureWeights(context, weight) {
    if (!context.features) return;

    const featureWeights = this.getFeatureWeights();
    
    Object.entries(context.features).forEach(([feature, value]) => {
      if (typeof value === 'string') {
        const key = `${feature}_${value}`;
        const currentWeight = featureWeights[key] || 0;
        const newWeight = currentWeight + (weight * this.learningRate * 0.1);
        featureWeights[key] = Math.max(-1, Math.min(1, newWeight));
      }
    });

    localStorage.setItem('feature_weights', JSON.stringify(featureWeights));
  }

  /**
   * アイテム重みを取得
   * @param {string} itemId - アイテムID
   * @returns {number} 重み
   */
  getItemWeight(itemId) {
    const weight = localStorage.getItem(`item_weight_${itemId}`);
    return weight ? parseFloat(weight) : 0;
  }

  /**
   * 特徴重みを取得
   * @returns {Object} 特徴重み
   */
  getFeatureWeights() {
    const weights = localStorage.getItem('feature_weights');
    return weights ? JSON.parse(weights) : {};
  }

  /**
   * フィードバックをローカルストレージに保存
   */
  saveFeedbackToStorage() {
    const feedbackArray = Array.from(this.feedbackData.entries());
    localStorage.setItem('user_feedback', JSON.stringify(feedbackArray));
  }

  /**
   * ローカルストレージからフィードバックを読み込み
   */
  loadFeedbackFromStorage() {
    const feedbackData = localStorage.getItem('user_feedback');
    if (feedbackData) {
      const feedbackArray = JSON.parse(feedbackData);
      this.feedbackData = new Map(feedbackArray);
    }
  }

  /**
   * 推薦スコアを調整
   * @param {Object} item - アイテム
   * @param {number} baseScore - ベーススコア
   * @returns {number} 調整されたスコア
   */
  adjustRecommendationScore(item, baseScore) {
    const itemId = item.id || item.url;
    const itemWeight = this.getItemWeight(itemId);
    
    // ベーススコアにアイテム重みを適用
    const adjustedScore = baseScore + (itemWeight * 0.2);
    
    return Math.max(0, Math.min(1, adjustedScore));
  }

  /**
   * ユーザー嗜好を分析
   * @returns {Object} 分析結果
   */
  analyzeUserPreferences() {
    const allFeedback = Array.from(this.feedbackData.values()).flat();
    const preferences = {
      favoriteColors: {},
      favoriteStyles: {},
      favoriteBrands: {},
      favoriteCategories: {},
      averagePrice: 0,
      totalInteractions: allFeedback.length
    };

    // フィードバックを分析
    allFeedback.forEach(feedback => {
      if (feedback.context && feedback.context.features) {
        const features = feedback.context.features;
        
        // 色の好み
        if (features.color) {
          preferences.favoriteColors[features.color] = 
            (preferences.favoriteColors[features.color] || 0) + feedback.weight;
        }
        
        // スタイルの好み
        if (features.style) {
          preferences.favoriteStyles[features.style] = 
            (preferences.favoriteStyles[features.style] || 0) + feedback.weight;
        }
        
        // ブランドの好み
        if (features.brand) {
          preferences.favoriteBrands[features.brand] = 
            (preferences.favoriteBrands[features.brand] || 0) + feedback.weight;
        }
        
        // カテゴリの好み
        if (features.category) {
          preferences.favoriteCategories[features.category] = 
            (preferences.favoriteCategories[features.category] || 0) + feedback.weight;
        }
      }
    });

    return preferences;
  }

  /**
   * 推薦品質を評価
   * @returns {Object} 品質評価結果
   */
  evaluateRecommendationQuality() {
    const allFeedback = Array.from(this.feedbackData.values()).flat();
    const totalInteractions = allFeedback.length;
    
    if (totalInteractions === 0) {
      return {
        quality: 'unknown',
        score: 0,
        metrics: {}
      };
    }

    const positiveActions = allFeedback.filter(f => f.weight > 0).length;
    const negativeActions = allFeedback.filter(f => f.weight < 0).length;
    const neutralActions = allFeedback.filter(f => f.weight === 0).length;

    const positiveRate = positiveActions / totalInteractions;
    const negativeRate = negativeActions / totalInteractions;
    const engagementRate = (positiveActions + negativeActions) / totalInteractions;

    let quality = 'poor';
    if (positiveRate > 0.7) quality = 'excellent';
    else if (positiveRate > 0.5) quality = 'good';
    else if (positiveRate > 0.3) quality = 'fair';

    return {
      quality,
      score: positiveRate,
      metrics: {
        positiveRate,
        negativeRate,
        engagementRate,
        totalInteractions
      }
    };
  }

  /**
   * 推薦改善提案を生成
   * @returns {Array} 改善提案
   */
  generateImprovementSuggestions() {
    const preferences = this.analyzeUserPreferences();
    const quality = this.evaluateRecommendationQuality();
    const suggestions = [];

    // エンゲージメント率が低い場合
    if (quality.metrics.engagementRate < 0.3) {
      suggestions.push({
        type: 'engagement',
        message: 'ユーザーの関心を引くため、より多様なアイテムを推薦することをお勧めします。',
        priority: 'high'
      });
    }

    // ネガティブフィードバックが多い場合
    if (quality.metrics.negativeRate > 0.4) {
      suggestions.push({
        type: 'relevance',
        message: '推薦の関連性を向上させるため、ユーザーの好みをより詳しく分析することをお勧めします。',
        priority: 'high'
      });
    }

    // 特定の色やスタイルに偏りがある場合
    const colorDiversity = Object.keys(preferences.favoriteColors).length;
    if (colorDiversity < 3) {
      suggestions.push({
        type: 'diversity',
        message: 'カラーバリエーションを増やして、より多様な選択肢を提供することをお勧めします。',
        priority: 'medium'
      });
    }

    return suggestions;
  }

  /**
   * フィードバック統計を取得
   * @returns {Object} 統計情報
   */
  getFeedbackStatistics() {
    const allFeedback = Array.from(this.feedbackData.values()).flat();
    const actionCounts = {};
    const dailyCounts = {};

    allFeedback.forEach(feedback => {
      // アクション別カウント
      actionCounts[feedback.action] = (actionCounts[feedback.action] || 0) + 1;
      
      // 日別カウント
      const date = new Date(feedback.timestamp).toDateString();
      dailyCounts[date] = (dailyCounts[date] || 0) + 1;
    });

    return {
      totalFeedback: allFeedback.length,
      actionCounts,
      dailyCounts,
      averageDailyFeedback: Object.values(dailyCounts).reduce((a, b) => a + b, 0) / Object.keys(dailyCounts).length || 0
    };
  }

  /**
   * フィードバックをクリア
   */
  clearFeedback() {
    this.feedbackData.clear();
    localStorage.removeItem('user_feedback');
    localStorage.removeItem('feature_weights');
    
    // アイテム重みもクリア
    const keys = Object.keys(localStorage);
    keys.forEach(key => {
      if (key.startsWith('item_weight_')) {
        localStorage.removeItem(key);
      }
    });
  }

  /**
   * フィードバックデータをエクスポート
   * @returns {Object} エクスポートデータ
   */
  exportFeedbackData() {
    return {
      feedbackData: Array.from(this.feedbackData.entries()),
      featureWeights: this.getFeatureWeights(),
      statistics: this.getFeedbackStatistics(),
      preferences: this.analyzeUserPreferences(),
      quality: this.evaluateRecommendationQuality(),
      suggestions: this.generateImprovementSuggestions()
    };
  }
}
