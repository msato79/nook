/**
 * スタイル選択の管理
 */

import { api } from '../api/endpoints.js';
import { image } from '../utils/image.js';
import { validation } from '../utils/validation.js';
import { appStore } from '../state/store.js';

export class StyleSelectionManager {
  constructor() {
    this.styleDefinitions = {
      male: [
        { name: 'ミニマル', description: 'シンプルな色と直線的なシルエットで都会的に。' },
        { name: 'ストリート', description: 'スニーカーやビッグシルエットを使った自由なカジュアル。' },
        { name: 'モード', description: '黒やモノトーンで前衛的・スタイリッシュに。' },
        { name: 'スポーツミックス', description: 'ジャージやスニーカーを取り入れたアクティブな雰囲気。' },
        { name: 'ワークウェア', description: 'カーゴパンツやカバーオールなど無骨で実用的なスタイル。' },
        { name: 'ビンテージ / レトロ', description: '70s〜90s古着を活かした味のある着こなし。' },
        { name: 'アウトドア', description: 'マウンテンパーカーやフリースなど機能性を重視したカジュアル。' },
        { name: '韓国系カジュアル', description: 'ゆったりシルエットと淡いカラーで今っぽく。' },
        { name: 'ミリタリー', description: 'MA-1やカーゴパンツなど軍由来のアイテムを取り入れたスタイル。' }
      ],
      female: [
        { name: 'フェミニン', description: 'ワンピースやブラウスで柔らかく女性らしく。' },
        { name: 'ガーリー', description: 'フリルやリボン、チェック柄で可愛らしく。' },
        { name: 'ミニマル', description: 'ベーシックカラーとシンプルなシルエットで大人っぽく。' },
        { name: 'ストリート', description: 'スニーカーやビッグシルエットでカジュアルかつ個性的。' },
        { name: 'ナチュラル', description: 'リネンやコットンで自然体かつリラックス感のある着こなし。' },
        { name: 'モード', description: 'モノトーンやデザイン性の高い服でクールに。' },
        { name: '韓国系ガーリー', description: 'クロップド丈やプリーツスカートなどK-Styleを意識。' },
        { name: 'ビンテージ / レトロ', description: '古着を使って70s〜90sの雰囲気を再現。' },
        { name: 'ボヘミアン', description: '刺繍や柄物、ゆったりした服で自由で異国的。' }
      ]
    };
  }

  // スタイルカードの生成
  async generateStyleCards(gender) {
    if (!validation.isValidGender(gender)) {
      throw new Error(`Invalid gender: ${gender}`);
    }

    // ローディング表示を開始
    this.showLoading('スタイルを読み込み中...');
    
    // ローディング表示が確実に表示されるように少し待機
    await new Promise(resolve => setTimeout(resolve, 100));

    try {
      const styles = this.styleDefinitions[gender] || [];
      const styleGroups = [];

      // グローバルな重複チェック用のSet
      const globalUsedUrls = new Set();

      for (const style of styles) {
        try {
          const cards = await this.generateCardsForStyle(style, gender, globalUsedUrls);
          if (cards.length > 0) {
            styleGroups.push({
              name: style.name,
              description: style.description,
              cards: cards
            });
          }
        } catch (error) {
          console.error(`Error generating cards for ${style.name}:`, error);
        }
      }

      return styleGroups;
    } finally {
      // ローディング表示を終了
      this.hideLoading();
    }
  }

  // 特定のスタイルのカード生成（グローバル重複チェック版）
  async generateCardsForStyle(style, gender, globalUsedUrls) {
    const cards = [];
    const maxCards = 6;

    try {
      // テキスト検索のみで十分な画像を取得
      const textSearchResults = await this.performTextSearch(style.name, gender);
      const filteredStyles = this.filterAndDeduplicateStyles(textSearchResults, style.name, gender, globalUsedUrls);

      // 6つのカードを確実に取得
      for (let i = 0; i < Math.min(maxCards, filteredStyles.length); i++) {
        const styleData = filteredStyles[i];
        const card = {
          id: `card-${style.name}-${i}`,
          imageUrl: styleData.style_url,
          styleId: styleData.style_id,
          styleName: style.name
        };
        
        cards.push(card);
        globalUsedUrls.add(styleData.style_url);
      }

      // 6つに満たない場合は追加のテキスト検索を実行
      if (cards.length < maxCards) {
        console.log(`Only found ${cards.length} cards for ${style.name}, trying additional search...`);
        
        // 追加の検索キーワードで再試行
        const additionalSearchResults = await this.performAdditionalTextSearch(style.name, gender);
        const additionalFiltered = this.filterAndDeduplicateStyles(additionalSearchResults, style.name, gender, globalUsedUrls);
        
        for (let i = cards.length; i < maxCards && i - cards.length < additionalFiltered.length; i++) {
          const styleData = additionalFiltered[i - cards.length];
          const card = {
            id: `card-${style.name}-${i}`,
            imageUrl: styleData.style_url,
            styleId: styleData.style_id,
            styleName: style.name
          };
          
          cards.push(card);
          globalUsedUrls.add(styleData.style_url);
        }
      }

    } catch (error) {
      console.error(`Error generating cards for ${style.name}:`, error);
    }

    return cards;
  }

  // テキスト検索の実行（デバッグ強化版）
  async performTextSearch(styleName, gender) {
    const searchTerms = this.getSpecificSearchTerms(styleName, gender);
    const results = [];

    console.log(`🔍 Searching for ${styleName} (${gender}) with ${searchTerms.length} terms`);

    // より多くの検索語を使用して多様性を確保
    const searchPromises = searchTerms.slice(0, 15).map(async (term, index) => {
      try {
        console.log(`🔍 Search ${index + 1}/${Math.min(15, searchTerms.length)}: "${term}"`);
        const data = await api.styles.searchByText(term, 50);
        const resultCount = data && Array.isArray(data) ? data.length : 0;
        console.log(`✅ Search "${term}" returned ${resultCount} results`);
        return data && Array.isArray(data) ? data : [];
      } catch (error) {
        console.warn(`❌ Text search failed for term: ${term}`, error);
        return [];
      }
    });

    const searchResults = await Promise.all(searchPromises);
    searchResults.forEach(data => results.push(...data));

    console.log(`📊 Total results for ${styleName}: ${results.length}`);
    return results;
  }

  // 追加のテキスト検索の実行（デバッグ強化版）
  async performAdditionalTextSearch(styleName, gender) {
    const additionalSearchTerms = this.getAdditionalSearchTerms(styleName, gender);
    const results = [];

    console.log(`🔍 Additional search for ${styleName} (${gender}) with ${additionalSearchTerms.length} terms`);

    // より多くの検索語を使用して多様性を確保
    const searchPromises = additionalSearchTerms.slice(0, 12).map(async (term, index) => {
      try {
        console.log(`🔍 Additional search ${index + 1}/${Math.min(12, additionalSearchTerms.length)}: "${term}"`);
        const data = await api.styles.searchByText(term, 40);
        const resultCount = data && Array.isArray(data) ? data.length : 0;
        console.log(`✅ Additional search "${term}" returned ${resultCount} results`);
        return data && Array.isArray(data) ? data : [];
      } catch (error) {
        console.warn(`❌ Additional text search failed for term: ${term}`, error);
        return [];
      }
    });

    const searchResults = await Promise.all(searchPromises);
    searchResults.forEach(data => results.push(...data));

    console.log(`📊 Total additional results for ${styleName}: ${results.length}`);
    return results;
  }

  // スタイルのフィルタリングと重複除去（強化版）
  filterAndDeduplicateStyles(allStyles, styleName, gender, globalUsedUrls) {
    const filtered = [];
    const localUsedUrls = new Set();
    const localUsedFilenames = new Set();
    const localUsedBaseUrls = new Set();
    const lowerUrl = (url) => url.toLowerCase();

    console.log(`🔍 Filtering ${allStyles.length} styles for ${styleName} (${gender})`);

    // 人物着用スタイル画像を優先的に選択
    const styleImageKeywords = [
      'outfit', 'coordinate', 'look', 'style', 'fashion', 'wear', 'wearing',
      'person', 'people', 'model', 'man', 'woman', 'guy', 'girl', 'boy',
      'portrait', 'full-body', 'fullbody', 'lifestyle', 'street', 'casual',
      'コーデ', 'ルック', 'スタイル', 'ファッション', '着用', '着こなし',
      '人物', 'モデル', '男性', '女性', '全身', 'ライフスタイル'
    ];

    // 高品質キーワード（おしゃれな画像を優先）
    const qualityKeywords = [
      'high', 'hd', '4k', 'large', 'original', 'full', 'detail', 'professional',
      'elegant', 'stylish', 'fashionable', 'trendy', 'chic', 'sophisticated',
      'luxury', 'premium', 'designer', 'brand', 'quality', 'beautiful'
    ];

    // おしゃれな画像を優先するスコアリング関数
    const calculateScore = (style) => {
      if (!style.style_url) return 0;
      
      const url = lowerUrl(style.style_url);
      let score = 0;
      
      // 人物着用スタイルキーワードのスコア
      styleImageKeywords.forEach(keyword => {
        if (url.includes(keyword)) score += 15;
      });
      
      // 高品質・おしゃれキーワードのスコア（重み付け）
      qualityKeywords.forEach(keyword => {
        if (url.includes(keyword)) score += 10;
      });
      
      // スタイル特化キーワードのスコア
      const styleSpecificKeywords = this.getStyleSpecificKeywords(styleName);
      styleSpecificKeywords.forEach(keyword => {
        if (url.includes(keyword)) score += 20;
      });
      
      // 基本的なスコア
      score += 1;
      
      return score;
    };

    // 重複チェック関数（超強化版）
    const isDuplicate = (style) => {
      if (!style.style_url) return true;
      
      const url = style.style_url;
      const urlLower = lowerUrl(url);
      
      // 完全なURL重複チェック
      if (localUsedUrls.has(url) || globalUsedUrls.has(url)) return true;
      
      // ファイル名重複チェック
      const filename = url.split('/').pop().split('?')[0];
      if (localUsedFilenames.has(filename)) return true;
      
      // ベースURL重複チェック（クエリパラメータを除く）
      const baseUrl = url.split('?')[0];
      if (localUsedBaseUrls.has(baseUrl)) return true;
      
      // 数値パターン重複チェック（同じIDの画像を除外）
      const numericPattern = filename.match(/\d+/g)?.join('_');
      if (numericPattern) {
        for (const usedStyle of filtered) {
          const usedFilename = usedStyle.style_url.split('/').pop().split('?')[0];
          const usedNumericPattern = usedFilename.match(/\d+/g)?.join('_');
          if (usedNumericPattern === numericPattern) return true;
        }
      }
      
      // ドメイン重複チェック（同じドメインの画像を制限）
      const domain = new URL(url).hostname;
      const domainCount = Array.from(localUsedUrls).filter(usedUrl => {
        try {
          return new URL(usedUrl).hostname === domain;
        } catch {
          return false;
        }
      }).length;
      
      // 同じドメインから3つ以上取得しない
      if (domainCount >= 2) return true;
      
      // 類似ファイル名チェック（部分一致）
      for (const usedFilename of localUsedFilenames) {
        const similarity = this.calculateFilenameSimilarity(filename, usedFilename);
        if (similarity > 0.7) return true; // 70%以上類似している場合は重複とみなす
      }
      
      return false;
    };

    // スコア順にソート
    const preFilteredStyles = allStyles.filter(style => {
      if (!style.style_url) return false;
      if (isDuplicate(style)) return false;
      if (!image.isValidImageUrl(style.style_url)) return false;
      return true;
    });
    
    console.log(`📊 After basic filtering: ${preFilteredStyles.length} styles remaining for ${styleName}`);
    
    const sortedStyles = preFilteredStyles.sort((a, b) => calculateScore(b) - calculateScore(a));

    // 上位の画像を選択（厳格なフィルタリング）
    let processedCount = 0;
    let styleAppropriateCount = 0;
    let illustrationRejectedCount = 0;
    let multiplePeopleRejectedCount = 0;
    let fashionKeywordRejectedCount = 0;
    
    for (const style of sortedStyles) {
      if (!style.style_url) continue;
      processedCount++;
      
      // スタイル特化の品質チェック（改良版）
      if (!this.isStyleAppropriateImage(style, styleName, gender)) continue;
      styleAppropriateCount++;
      
      // 追加のイラスト除外チェック（強化版）
      const url = style.style_url.toLowerCase();
      const isIllustration = [
        'illustration', 'drawing', 'sketch', 'cartoon', 'anime', 'manga',
        'art', 'artwork', 'design', 'concept', 'mockup', 'template',
        'flat', 'geometric', 'abstract', 'pattern', 'vector',
        'icon', 'logo', 'symbol', 'graphic', 'rendering', '3d', 'cg',
        'computer', 'digital', 'concept', 'mockup', 'template', 'draw',
        'paint', 'doodle', 'comic', 'artwork', 'design'
      ].some(keyword => url.includes(keyword));
      
      if (isIllustration) {
        illustrationRejectedCount++;
        continue;
      }
      
      // 複数人写真の除外チェック
      const hasMultiplePeople = [
        'group', 'couple', 'friends', 'together', 'multiple', 'several', 'many'
      ].some(keyword => url.includes(keyword));
      
      if (hasMultiplePeople) {
        multiplePeopleRejectedCount++;
        continue;
      }
      
      // 単一人物写真の優先チェック（緩和版）
      const hasSinglePerson = [
        'single', 'individual', 'portrait', 'model', 'person', 'alone', 'solo',
        'outfit', 'coordinate', 'look', 'style', 'fashion', 'wear', 'wearing'
      ].some(keyword => url.includes(keyword));
      
      // 単一人物キーワードがない場合でも、ファッション関連キーワードがあれば通す
      if (!hasSinglePerson) {
        const hasFashionKeywords = [
          'outfit', 'coordinate', 'look', 'style', 'fashion', 'wear', 'wearing',
          'コーデ', 'ルック', 'スタイル', 'ファッション', '着用', '着こなし'
        ].some(keyword => url.includes(keyword));
        
        if (!hasFashionKeywords) {
          fashionKeywordRejectedCount++;
          continue;
        }
      }
      
      filtered.push(style);
      localUsedUrls.add(style.style_url);
      localUsedFilenames.add(style.style_url.split('/').pop().split('?')[0]);
      localUsedBaseUrls.add(style.style_url.split('?')[0]);
      
      // 6つ取得できたら終了
      if (filtered.length >= 6) break;
    }
    
    console.log(`📊 Filtering stats for ${styleName}:`);
    console.log(`  - Processed: ${processedCount}`);
    console.log(`  - Style appropriate: ${styleAppropriateCount}`);
    console.log(`  - Illustration rejected: ${illustrationRejectedCount}`);
    console.log(`  - Multiple people rejected: ${multiplePeopleRejectedCount}`);
    console.log(`  - Fashion keyword rejected: ${fashionKeywordRejectedCount}`);
    console.log(`  - Final filtered: ${filtered.length}`);

    console.log(`✅ Filtered ${filtered.length} valid styles for ${styleName} (${gender})`);
    return filtered;
  }

  // スタイル特化キーワードの取得（9個版）
  getStyleSpecificKeywords(styleName) {
    const keywords = {
      'ミニマル': ['minimal', 'minimalist', 'simple', 'clean', 'basic', 'monochrome', 'neutral', 'elegant', 'sophisticated', 'refined', 'understated', 'timeless', 'classic', 'essential'],
      'ストリート': ['street', 'streetwear', 'sneakers', 'oversized', 'graphic', 'urban', 'casual'],
      'モード': ['mode', 'fashion', 'stylish', 'elegant', 'sophisticated', 'chic'],
      'スポーツミックス': ['sporty', 'athletic', 'active', 'joggers', 'sneakers', 'casual', 'comfortable', 'practical'],
      'ワークウェア': ['workwear', 'cargo', 'utility', 'functional', 'practical', 'durable', 'professional', 'uniform'],
      'ビンテージ / レトロ': ['vintage', 'retro', '90s', '80s', '70s', 'classic', 'antique'],
      'アウトドア': ['outdoor', 'mountain', 'parka', 'fleece', 'hiking', 'adventure'],
      '韓国系カジュアル': ['korean', 'k-fashion', 'loose', 'pastel', 'trendy', 'korean'],
      'ミリタリー': ['military', 'army', 'cargo', 'tactical', 'olive', 'camouflage']
    };
    
    return keywords[styleName] || [];
  }

  // スタイル特化の除外キーワード（奇抜すぎる画像を除外）
  getStyleExclusionKeywords(styleName) {
    const exclusionKeywords = {
      'ミニマル': ['extreme', 'wild', 'crazy', 'weird', 'bizarre', 'costume', 'party', 'halloween', 'cosplay'],
      'スポーツミックス': ['extreme', 'wild', 'crazy', 'weird', 'bizarre', 'unusual', 'strange', 'odd', 'eccentric', 'outlandish', 'costume'],
      'ワークウェア': ['extreme', 'wild', 'crazy', 'weird', 'bizarre', 'unusual', 'strange', 'odd', 'eccentric', 'outlandish', 'costume', 'party'],
      'ストリート': ['extreme', 'wild', 'crazy', 'weird', 'bizarre', 'unusual', 'strange', 'odd', 'eccentric', 'outlandish', 'costume', 'party'],
      'モード': ['extreme', 'wild', 'crazy', 'weird', 'bizarre', 'unusual', 'strange', 'odd', 'eccentric', 'outlandish', 'costume', 'party']
    };
    
    return exclusionKeywords[styleName] || [];
  }

  // スタイル特化の品質チェック
  isStyleAppropriateImage(style, styleName, gender) {
    if (!style.style_url) return false;
    
    const url = style.style_url.toLowerCase();
    
    // 基本的な画像品質チェック
    if (!image.isStyleAppropriateImageUrl(style.style_url, styleName, gender)) return false;
    
    // スタイル特化の除外キーワードチェック
    const exclusionKeywords = this.getStyleExclusionKeywords(styleName);
    const hasExclusionKeyword = exclusionKeywords.some(keyword => url.includes(keyword));
    if (hasExclusionKeyword) {
      const matchedKeyword = exclusionKeywords.find(keyword => url.includes(keyword));
      console.log(`❌ Rejected ${styleName} image due to exclusion keyword "${matchedKeyword}": ${style.style_url}`);
      return false;
    }
    
    // スタイル特化の品質チェック
    const styleSpecificKeywords = this.getStyleSpecificKeywords(styleName);
    const hasStyleKeyword = styleSpecificKeywords.some(keyword => url.includes(keyword));
    
    // スタイルキーワードがない場合は、一般的なファッションキーワードをチェック
    if (!hasStyleKeyword) {
      const generalFashionKeywords = ['outfit', 'fashion', 'style', 'wear', 'clothing', 'dress', 'shirt', 'pants', 'jacket'];
      const hasGeneralKeyword = generalFashionKeywords.some(keyword => url.includes(keyword));
      if (!hasGeneralKeyword) {
        console.log(`❌ Rejected ${styleName} image due to lack of fashion keywords: ${style.style_url}`);
        return false;
      }
    }
    
    return true;
  }

  // 検索用キーワードの生成（スタイル特化版）
  getSpecificSearchTerms(styleName, gender) {
    const genderPrefix = gender === 'male' ? 'メンズ' : 'レディース';
    
    // スタイル特化の検索語句
    const styleSpecificTerms = this.getStyleSpecificSearchTerms(styleName, genderPrefix, gender);
    
    // おしゃれな画像を取得するための検索語句
    const stylishTerms = [
      `${styleName} ${genderPrefix} おしゃれ コーディネート`,
      `${styleName} ${genderPrefix} スタイリッシュ ファッション`,
      `${styleName} ${genderPrefix} エレガント スタイル`,
      `${styleName} ${genderPrefix} トレンド ルック`,
      `${styleName} ${genderPrefix} ファッショナブル コーデ`,
      `${styleName} ${genderPrefix} 上品 着こなし`,
      `${styleName} ${genderPrefix} 洗練 アウトフィット`,
      `${styleName} ${genderPrefix} モード ウェア`,
      `${styleName} ${genderPrefix} 高級 ファッション`,
      `${styleName} ${genderPrefix} デザイナー スタイル`
    ];

    // 英語での検索も追加（おしゃれ画像重視版）
    const englishStylishTerms = [
      `${styleName.toLowerCase()} ${gender} stylish outfit`,
      `${styleName.toLowerCase()} ${gender} elegant fashion`,
      `${styleName.toLowerCase()} ${gender} trendy style`,
      `${styleName.toLowerCase()} ${gender} fashionable look`,
      `${styleName.toLowerCase()} ${gender} chic wear`,
      `${styleName.toLowerCase()} ${gender} sophisticated coordinate`,
      `${styleName.toLowerCase()} ${gender} luxury casual`,
      `${styleName.toLowerCase()} ${gender} designer street`,
      `${styleName.toLowerCase()} ${gender} premium daily`,
      `${styleName.toLowerCase()} ${gender} high-end lifestyle`
    ];

    // 基本的な検索語句も追加
    const basicTerms = [
      `${styleName} ${genderPrefix} コーディネート`,
      `${styleName} ${genderPrefix} ファッション`,
      `${styleName} ${genderPrefix} スタイル`,
      `${styleName} ${genderPrefix} ルック`,
      `${styleName} ${genderPrefix} コーデ`
    ];

    const englishBasicTerms = [
      `${styleName.toLowerCase()} ${gender} outfit`,
      `${styleName.toLowerCase()} ${gender} fashion`,
      `${styleName.toLowerCase()} ${gender} style`,
      `${styleName.toLowerCase()} ${gender} look`,
      `${styleName.toLowerCase()} ${gender} wear`
    ];

    return [...styleSpecificTerms, ...stylishTerms, ...englishStylishTerms, ...basicTerms, ...englishBasicTerms];
  }

  // スタイル特化の検索語句を生成（9個版）
  getStyleSpecificSearchTerms(styleName, genderPrefix, gender) {
    const styleTerms = {
      'ミニマル': [
        `${styleName} ${genderPrefix} シンプル コーディネート`,
        `${styleName} ${genderPrefix} モノトーン スタイル`,
        `${styleName} ${genderPrefix} ベーシック ルック`,
        `${styleName} ${genderPrefix} エレガント ファッション`,
        `${styleName} ${genderPrefix} 洗練 コーディネート`,
        `${styleName} ${genderPrefix} 上品 スタイル`,
        `${styleName} ${genderPrefix} 大人 ファッション`,
        `${styleName} ${genderPrefix} 都会的 ルック`,
        `${styleName} ${genderPrefix} 定番 コーディネート`,
        `${styleName} ${genderPrefix} 無駄のない スタイル`,
        `${styleName} ${genderPrefix} クリーン ファッション`,
        `${styleName} ${genderPrefix} スタイリッシュ ルック`,
        `minimalist ${gender} simple outfit`,
        `minimalist ${gender} monochrome style`,
        `minimalist ${gender} basic look`,
        `minimalist ${gender} elegant fashion`,
        `minimalist ${gender} sophisticated outfit`,
        `minimalist ${gender} refined style`,
        `minimalist ${gender} understated look`,
        `minimalist ${gender} timeless fashion`,
        `minimalist ${gender} essential outfit`,
        `minimalist ${gender} clean style`,
        `minimalist ${gender} chic look`
      ],
      'スポーツミックス': [
        `${styleName} ${genderPrefix} ジャージ コーディネート`,
        `${styleName} ${genderPrefix} スニーカー スタイル`,
        `${styleName} ${genderPrefix} アスレチック ルック`,
        `${styleName} ${genderPrefix} スポーティ ファッション`,
        `${styleName} ${genderPrefix} カジュアル スポーツ`,
        `${styleName} ${genderPrefix} 実用的 コーディネート`,
        `${styleName} ${genderPrefix} 快適 ファッション`,
        `${styleName} ${genderPrefix} 日常 スポーツ`,
        `sporty ${gender} joggers outfit`,
        `sporty ${gender} sneakers style`,
        `sporty ${gender} athletic look`,
        `sporty ${gender} casual sport`,
        `sporty ${gender} comfortable outfit`,
        `sporty ${gender} practical fashion`
      ],
      'ワークウェア': [
        `${styleName} ${genderPrefix} カーゴパンツ コーディネート`,
        `${styleName} ${genderPrefix} ユーティリティ スタイル`,
        `${styleName} ${genderPrefix} 実用的 ファッション`,
        `${styleName} ${genderPrefix} プロフェッショナル ルック`,
        `${styleName} ${genderPrefix} 機能性 コーディネート`,
        `${styleName} ${genderPrefix} 耐久性 ファッション`,
        `${styleName} ${genderPrefix} ワーク スタイル`,
        `${styleName} ${genderPrefix} ユニフォーム ルック`,
        `workwear ${gender} cargo pants`,
        `workwear ${gender} utility outfit`,
        `workwear ${gender} functional style`,
        `workwear ${gender} professional look`,
        `workwear ${gender} durable fashion`,
        `workwear ${gender} work uniform`
      ]
    };
    
    return styleTerms[styleName] || [];
  }

  // ファイル名類似度計算関数
  calculateFilenameSimilarity(filename1, filename2) {
    const name1 = filename1.toLowerCase().replace(/[^a-z0-9]/g, '');
    const name2 = filename2.toLowerCase().replace(/[^a-z0-9]/g, '');
    
    if (name1 === name2) return 1.0;
    
    const longer = name1.length > name2.length ? name1 : name2;
    const shorter = name1.length > name2.length ? name2 : name1;
    
    if (longer.length === 0) return 1.0;
    
    const editDistance = this.levenshteinDistance(longer, shorter);
    return (longer.length - editDistance) / longer.length;
  }

  // レーベンシュタイン距離計算
  levenshteinDistance(str1, str2) {
    const matrix = [];
    
    for (let i = 0; i <= str2.length; i++) {
      matrix[i] = [i];
    }
    
    for (let j = 0; j <= str1.length; j++) {
      matrix[0][j] = j;
    }
    
    for (let i = 1; i <= str2.length; i++) {
      for (let j = 1; j <= str1.length; j++) {
        if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
          matrix[i][j] = matrix[i - 1][j - 1];
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j - 1] + 1,
            matrix[i][j - 1] + 1,
            matrix[i - 1][j] + 1
          );
        }
      }
    }
    
    return matrix[str2.length][str1.length];
  }

  // 追加の検索用キーワードの生成（おしゃれ画像重視版）
  getAdditionalSearchTerms(styleName, gender) {
    const genderPrefix = gender === 'male' ? 'メンズ' : 'レディース';
    
    // おしゃれな画像を取得するための追加検索語句
    const stylishAdditionalTerms = [
      `${styleName} ${genderPrefix} モード`,
      `${styleName} ${genderPrefix} デザイナー`,
      `${styleName} ${genderPrefix} ブランド`,
      `${styleName} ${genderPrefix} 高級`,
      `${styleName} ${genderPrefix} プレミアム`,
      `${styleName} ${genderPrefix} ラグジュアリー`,
      `${styleName} ${genderPrefix} 洗練`,
      `${styleName} ${genderPrefix} 上品`,
      `${styleName} ${genderPrefix} エレガント`,
      `${styleName} ${genderPrefix} スタイリッシュ`
    ];

    // 英語での検索も追加（おしゃれ画像重視版）
    const englishStylishAdditionalTerms = [
      `${styleName.toLowerCase()} ${gender} mode`,
      `${styleName.toLowerCase()} ${gender} designer`,
      `${styleName.toLowerCase()} ${gender} brand`,
      `${styleName.toLowerCase()} ${gender} luxury`,
      `${styleName.toLowerCase()} ${gender} premium`,
      `${styleName.toLowerCase()} ${gender} high-end`,
      `${styleName.toLowerCase()} ${gender} sophisticated`,
      `${styleName.toLowerCase()} ${gender} elegant`,
      `${styleName.toLowerCase()} ${gender} stylish`,
      `${styleName.toLowerCase()} ${gender} chic`
    ];

    // 基本的な追加検索語句
    const basicAdditionalTerms = [
      `${styleName} ${genderPrefix}`,
      `${styleName} ファッション`,
      `${styleName} スタイル`,
      `${styleName} コーディネート`,
      `${styleName} ルック`
    ];

    const englishBasicAdditionalTerms = [
      `${styleName.toLowerCase()}`,
      `${styleName.toLowerCase()} fashion`,
      `${styleName.toLowerCase()} style`,
      `${styleName.toLowerCase()} outfit`,
      `${styleName.toLowerCase()} look`
    ];

    return [...stylishAdditionalTerms, ...englishStylishAdditionalTerms, ...basicAdditionalTerms, ...englishBasicAdditionalTerms];
  }

  // ローディング表示の制御
  showLoading(message = '読み込み中...') {
    console.log('🔄 Showing loading overlay:', message);
    const loadingOverlay = document.getElementById('loadingOverlay');
    const loadingText = loadingOverlay?.querySelector('.loading-text');
    
    if (loadingOverlay) {
      if (loadingText) {
        loadingText.textContent = message;
      }
      loadingOverlay.style.display = 'flex';
      console.log('✅ Loading overlay displayed');
    } else {
      console.error('❌ Loading overlay element not found');
    }
  }

  hideLoading() {
    console.log('🔄 Hiding loading overlay');
    const loadingOverlay = document.getElementById('loadingOverlay');
    if (loadingOverlay) {
      loadingOverlay.style.display = 'none';
      console.log('✅ Loading overlay hidden');
    } else {
      console.error('❌ Loading overlay element not found');
    }
  }

  // スタイルカードの表示
  displayStyleCards(styleGroups, onCardClick) {
    const styleGrid = document.getElementById('styleGrid');
    if (!styleGrid) return;

    styleGrid.innerHTML = '';

    styleGroups.forEach(group => {
      const groupElement = this.createStyleGroup(group, onCardClick);
      styleGrid.appendChild(groupElement);
    });
  }

  // スタイルグループの作成
  createStyleGroup(group, onCardClick) {
    const groupDiv = document.createElement('div');
    groupDiv.className = 'style-group';
    
    groupDiv.innerHTML = `
      <div class="style-group-title">
        <div class="style-name">${group.name}</div>
        <div class="style-description">${group.description}</div>
      </div>
      <div class="style-cards" id="cards-${group.name}">
        <!-- カードは動的に追加 -->
      </div>
    `;
    
    // カードを追加
    const cardsContainer = groupDiv.querySelector('.style-cards');
    group.cards.forEach(card => {
      const cardElement = this.createStyleCard(card, group.name, onCardClick);
      cardsContainer.appendChild(cardElement);
    });
    
    return groupDiv;
  }

  // スタイルカードの作成
  createStyleCard(card, groupName, onCardClick) {
    const cardDiv = document.createElement('div');
    cardDiv.className = 'style-card';
    cardDiv.id = card.id;
    
    cardDiv.innerHTML = `
      <img src="${card.imageUrl}" alt="${groupName}" loading="lazy" />
      <div class="style-card-check">✓</div>
    `;
    
    // 画像のエラーハンドリング
    const img = cardDiv.querySelector('img');
    image.handleImageError(img);
    
    // クリックイベントを追加
    if (onCardClick) {
      cardDiv.addEventListener('click', () => onCardClick(card.id));
    }
    
    return cardDiv;
  }
}
