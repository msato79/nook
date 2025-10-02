/**
 * 画像処理ユーティリティ
 */

export const image = {
  // 画像のプリロード
  async preloadImage(url) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`Failed to load image: ${url}`));
      img.src = url;
    });
  },

  // 画像URLの検証
  isValidImageUrl(url) {
    if (!url || typeof url !== 'string') return false;
    
    // 基本的なURL形式チェック
    const urlPattern = /^https?:\/\/.+/;
    if (!urlPattern.test(url)) return false;
    
    // 画像拡張子チェック
    const imageExtensions = /\.(jpg|jpeg|png|gif|webp|bmp)(\?.*)?$/i;
    return imageExtensions.test(url);
  },

  // スタイルに適した画像かチェック（ファッション誌特化版）
  isStyleAppropriateImageUrl(url, styleName, gender) {
    if (!this.isValidImageUrl(url)) return false;
    
    const lowerUrl = url.toLowerCase();
    
    // 明らかに不適切な画像を除外（強化版）
    const excludeKeywords = [
      'illustration', 'drawing', 'sketch', 'cartoon', 'anime', 'manga',
      'icon', 'logo', 'graphic', 'vector', 'clip', 'silhouette',
      'runway', 'couture', 'avant-garde', 'extreme', 'fantasy', 'costume',
      'cosplay', 'theatrical', 'dramatic', 'bizarre', 'weird', 'strange',
      'thumb', 'small', 'tiny', 'mini', 'preview', 'placeholder',
      'text', 'texture', 'typography', 'font', 'letter', 'word', 'sentence',
      'banner', 'poster', 'advertisement', 'ad', 'promotion', 'marketing',
      'watermark', 'signature', 'branding', 'label', 'tag', 'sticker',
      'item', 'product', 'clothing', 'shirt', 'pants', 'dress', 'shoes',
      'accessory', 'bag', 'hat', 'watch', 'jewelry', 'single', 'alone',
      'isolated', 'white-background', 'studio-shot', 'catalog', 'ecommerce',
      'art', 'artwork', 'design', 'concept', 'mockup', 'template', 'layout',
      'flat', 'geometric', 'abstract', 'pattern', 'textile',
      'fabric', 'material', 'swatch', 'sample', 'close-up', 'detail'
    ];
    if (excludeKeywords.some(keyword => lowerUrl.includes(keyword))) return false;
    
    // 性別チェック
    const oppositeGenderKeywords = {
      male: ['women', 'female', 'woman', 'girl', 'feminine', 'lady'],
      female: ['men', 'male', 'man', 'boy', 'masculine', 'gentleman']
    };
    
    const oppositeKeywords = oppositeGenderKeywords[gender] || [];
    const hasOppositeGenderKeyword = oppositeKeywords.some(keyword => lowerUrl.includes(keyword));
    if (hasOppositeGenderKeyword) return false;
    
    // 人物が写っているスタイル画像を優先
    const styleImageKeywords = [
      'outfit', 'coordinate', 'look', 'style', 'fashion', 'wear', 'wearing',
      'person', 'people', 'model', 'man', 'woman', 'guy', 'girl', 'boy',
      'portrait', 'full-body', 'fullbody', 'lifestyle', 'street', 'casual',
      'コーデ', 'ルック', 'スタイル', 'ファッション', '着用', '着こなし',
      '人物', 'モデル', '男性', '女性', '全身', 'ライフスタイル'
    ];
    
    const hasStyleImageKeyword = styleImageKeywords.some(keyword => lowerUrl.includes(keyword));
    
    // 高品質な画像を優先
    const qualityKeywords = ['high', 'hd', '4k', 'large', 'original', 'full', 'detail', 'professional'];
    const hasQualityKeyword = qualityKeywords.some(keyword => lowerUrl.includes(keyword));
    
    // スタイル画像キーワードがあるか、高品質キーワードがある場合は許可
    return hasStyleImageKeyword || hasQualityKeyword;
  },

  // 画像の重複チェック（超強化版）
  isDuplicateImage(url, usedUrls) {
    if (!url || usedUrls.has(url)) return true;
    
    // URLの正規化
    const normalizedUrl = url.split('?')[0]; // クエリパラメータを除去
    if (usedUrls.has(normalizedUrl)) return true;
    
    // ファイル名ベースの重複チェック
    const filename = normalizedUrl.split('/').pop();
    if (filename) {
      for (const usedUrl of usedUrls) {
        const usedFilename = usedUrl.split('/').pop();
        if (usedFilename === filename) return true;
        
        // ファイル名の類似性チェック（数字部分を除く）
        const baseFilename = filename.replace(/\d+/g, '');
        const baseUsedFilename = usedFilename.replace(/\d+/g, '');
        if (baseFilename === baseUsedFilename && baseFilename.length > 5) return true;
        
        // ハッシュベースの重複チェック
        const urlHash = this.generateUrlHash(normalizedUrl);
        const usedUrlHash = this.generateUrlHash(usedUrl);
        if (urlHash === usedUrlHash) return true;
        
        // より厳密なファイル名比較
        const cleanFilename = filename.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
        const cleanUsedFilename = usedFilename.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
        if (cleanFilename === cleanUsedFilename && cleanFilename.length > 8) return true;
      }
    }
    
    // ドメインベースの重複チェック（同じドメインからの画像を制限）
    try {
      const urlObj = new URL(normalizedUrl);
      const domain = urlObj.hostname;
      const domainCount = Array.from(usedUrls).filter(usedUrl => {
        try {
          return new URL(usedUrl).hostname === domain;
        } catch {
          return false;
        }
      }).length;
      
      // 同じドメインから1つ以上の画像は除外（最も厳しく）
      if (domainCount >= 1) return true;
    } catch (error) {
      // URL解析に失敗した場合はスキップ
    }
    
    return false;
  },

  // URLハッシュ生成（重複検出用）
  generateUrlHash(url) {
    // URLから識別子を抽出してハッシュ化
    const pathParts = url.split('/');
    const filename = pathParts[pathParts.length - 1];
    const baseName = filename.split('.')[0];
    
    // 数字とハイフンを除去してベースハッシュを作成
    const cleanBase = baseName.replace(/[\d-]/g, '');
    return cleanBase.substring(0, 10); // 最初の10文字を使用
  },

  // 画像の品質チェック
  isHighQualityImageUrl(url) {
    if (!this.isValidImageUrl(url)) return false;
    
    const lowerUrl = url.toLowerCase();
    
    // 解像度ヒントをチェック
    const resolutionHints = ['high', 'hd', '4k', 'large', 'original', 'full'];
    const hasResolutionHint = resolutionHints.some(hint => lowerUrl.includes(hint));
    
    // 低品質キーワードを除外
    const lowQualityKeywords = ['thumb', 'small', 'tiny', 'mini', 'icon'];
    const hasLowQualityKeyword = lowQualityKeywords.some(keyword => lowerUrl.includes(keyword));
    
    return hasResolutionHint && !hasLowQualityKeyword;
  },

  // 画像のエラーハンドリング
  handleImageError(img, fallbackUrl = null) {
    img.onerror = () => {
      if (fallbackUrl) {
        img.src = fallbackUrl;
      } else {
        // デフォルトのエラー画像
        img.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjYwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjZjBmMGYwIi8+PHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtZmFtaWx5PSJBcmlhbCwgc2Fucy1zZXJpZiIgZm9udC1zaXplPSIxNCIgZmlsbD0iIzk5OSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPkltYWdlIEVycm9yPC90ZXh0Pjwvc3ZnPg==';
      }
    };
  }
};
