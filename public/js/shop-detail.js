// ショップ詳細ページのロジック
class ShopDetailPage {
  constructor() {
    this.shop = null;
    this.userId = null;
    this.init();
  }

  async init() {
    try {
      // URLパラメータからuserIdを取得
      const urlParams = new URLSearchParams(window.location.search);
      this.userId = urlParams.get('userId');
      
      if (!this.userId) {
        throw new Error('User ID not provided');
      }

      await this.loadShop();
      this.renderShop();
    } catch (error) {
      console.error('Error initializing shop detail page:', error);
      this.showError('古着屋の読み込みに失敗しました');
    }
  }

  async loadShop() {
    try {
      // ローカルストレージから古着屋データを読み込み
      const savedShops = localStorage.getItem('savedShops');
      if (savedShops) {
        const shops = JSON.parse(savedShops);
        this.shop = shops.find(shop => shop.userId === this.userId);
        
        if (!this.shop) {
          throw new Error('Shop not found');
        }
        
        console.log('Loaded shop from localStorage:', this.shop);
      } else {
        throw new Error('No shops found in localStorage');
      }
    } catch (error) {
      console.error('Error loading shop from localStorage:', error);
      throw error;
    }
  }

  renderShop() {
    const container = document.getElementById('shop-detail-container');
    if (!container) return;

    // ヘッダー情報を更新
    this.updateHeader();

    // ローディング表示を削除
    container.innerHTML = '';

    if (!this.shop || !this.shop.collections || this.shop.collections.length === 0) {
      container.innerHTML = `
        <div class="empty-shop">
          <p>この古着屋にはまだアイテムがありません</p>
        </div>
      `;
      return;
    }

    // コレクションタブを作成
    this.createCollectionTabs();

    // 最初のコレクションを表示
    const firstCollection = this.shop.collections[0];
    this.showCollection(firstCollection);
  }

  updateHeader() {
    const ownerNameElement = document.getElementById('shop-owner-name');
    const createdDateElement = document.getElementById('shop-created-date');

    if (ownerNameElement && this.shop) {
      ownerNameElement.textContent = `${this.shop.userName}の古着屋`;
    }

    if (createdDateElement && this.shop) {
      const createdDate = new Date(this.shop.createdAt).toLocaleDateString('ja-JP');
      createdDateElement.textContent = `${createdDate}に作成`;
    }
  }

  createCollectionTabs() {
    const container = document.getElementById('shop-detail-container');
    
    // タブコンテナを作成
    const tabsContainer = document.createElement('div');
    tabsContainer.className = 'collection-tabs-container';
    
    const tabsNav = document.createElement('div');
    tabsNav.className = 'collection-tabs-nav';
    
    const tabsContent = document.createElement('div');
    tabsContent.className = 'collection-tabs-content';
    tabsContent.id = 'collection-tabs-content';

    // 各コレクションのタブを作成
    this.shop.collections.forEach((collection, index) => {
      const tab = document.createElement('button');
      tab.className = 'collection-tab';
      tab.textContent = collection.name;
      tab.dataset.collectionId = collection.id;
      
      if (index === 0) {
        tab.classList.add('active');
      }
      
      tab.addEventListener('click', () => {
        this.switchCollectionTab(collection);
        this.updateActiveTab(tab);
      });
      
      tabsNav.appendChild(tab);
    });

    tabsContainer.appendChild(tabsNav);
    tabsContainer.appendChild(tabsContent);
    container.appendChild(tabsContainer);
  }

  switchCollectionTab(collection) {
    this.showCollection(collection);
  }

  updateActiveTab(activeTab) {
    // 全てのタブからactiveクラスを削除
    document.querySelectorAll('.collection-tab').forEach(tab => {
      tab.classList.remove('active');
    });
    
    // クリックされたタブにactiveクラスを追加
    activeTab.classList.add('active');
  }

  showCollection(collection) {
    const tabsContent = document.getElementById('collection-tabs-content');
    if (!tabsContent) return;

    // 既存のコンテンツをクリア
    tabsContent.innerHTML = '';

    if (!collection.items || collection.items.length === 0) {
      tabsContent.innerHTML = `
        <div class="empty-collection">
          <p>このコレクションにはまだアイテムがありません。</p>
        </div>
      `;
      return;
    }

    // コレクションタイトル
    const collectionTitle = document.createElement('h3');
    collectionTitle.className = 'collection-title';
    collectionTitle.textContent = collection.name;
    tabsContent.appendChild(collectionTitle);

    // アイテムグリッド
    const vintageGrid = document.createElement('div');
    vintageGrid.className = 'vintage-grid';

    collection.items.forEach((item, index) => {
      const card = this.createVintageCard(item, index);
      vintageGrid.appendChild(card);
    });

    tabsContent.appendChild(vintageGrid);
  }

  createVintageCard(item, index) {
    const card = document.createElement('div');
    card.className = 'vintage-card';
    
    // プレミア物かどうかを判別
    const isPremium = this.isPremiumItem(item);
    if (isPremium) {
      card.classList.add('premium-item');
    }
    
    // AI推薦アイテムかどうかを判別
    const isRecommended = item.addedFrom === 'recommendation';
    if (isRecommended) {
      card.classList.add('recommended-item');
    }
    
    const itemTitle = item.title || item.name || item.product_name || item.item_name || item.display_name || item.description || '';
    const itemBrand = item.brand || item.brand_name || item.manufacturer || item.maker || item.label || 'ブランド不明';
    const itemPrice = item.price || item.cost || item.amount || item.value || '価格要問合せ';
    const itemImage = this.getValidImageUrl(item);
    const itemUrl = this.processItemUrl(item.platform_url || item.url || item.link || '#');
    
    card.innerHTML = `
      <div class="vintage-card-image">
        <img src="${itemImage}" 
             alt="${itemTitle || 'Item'}" 
             loading="lazy" 
             onerror="this.src='https://via.placeholder.com/300x200/f0f0f0/666666?text=No+Image'" />
        ${isPremium ? '<div class="premium-badge">✨ プレミア</div>' : ''}
        ${isRecommended ? '<div class="recommendation-badge">🤖 AI推薦</div>' : ''}
      </div>
      <div class="vintage-card-info">
        ${itemTitle ? `<h3 class="vintage-title">${itemTitle}</h3>` : ''}
        <p class="vintage-brand">${itemBrand}</p>
        <div class="vintage-price">
          <span class="price">¥${itemPrice}</span>
        </div>
        ${item.addedAt ? `<p class="added-date">追加日: ${new Date(item.addedAt).toLocaleDateString('ja-JP')}</p>` : ''}
        <button class="vintage-link" onclick="window.open('${itemUrl}', '_blank', 'noopener,noreferrer')">
          商品ページを見る
        </button>
      </div>
    `;
    
    return card;
  }

  isPremiumItem(item) {
    const title = (item.title || item.name || item.product_name || item.item_name || '').toLowerCase();
    const brand = (item.brand || item.brand_name || item.manufacturer || '').toLowerCase();
    const price = parseFloat(item.price || item.cost || item.amount || item.value || 0);
    
    // プレミアブランドのキーワード
    const premiumBrands = [
      'chanel', 'louis vuitton', 'hermes', 'gucci', 'prada', 'dior', 'balenciaga', 'givenchy',
      'saint laurent', 'celine', 'bottega veneta', 'fendi', 'versace', 'valentino', 'burberry',
      'コムデギャルソン', 'ヨウジヤマモト', 'イッセイミヤケ', '三宅一生', '川久保玲', '山本耀司',
      'ヴィヴィアンウエストウッド', 'マルジェラ', 'リックオウエンス', 'アレキサンダーマックイーン'
    ];
    
    // プレミアキーワード
    const premiumKeywords = [
      '限定', 'レア', 'vintage', 'antique', 'collector', 'exclusive', 'limited edition',
      'コレクター', 'アンティーク', 'ビンテージ', '限定版', '特別版', '希少', '稀少'
    ];
    
    // プレミア価格の閾値（50,000円以上）
    const premiumPriceThreshold = 50000;
    
    // ブランドチェック
    const isPremiumBrand = premiumBrands.some(brandName => 
      brand.includes(brandName) || title.includes(brandName)
    );
    
    // キーワードチェック
    const hasPremiumKeywords = premiumKeywords.some(keyword => 
      title.includes(keyword) || brand.includes(keyword)
    );
    
    // 価格チェック
    const isPremiumPrice = price >= premiumPriceThreshold;
    
    return isPremiumBrand || hasPremiumKeywords || isPremiumPrice;
  }

  /**
   * 有効な画像URLを取得
   * @param {Object} item - アイテムオブジェクト
   * @returns {string} 有効な画像URL
   */
  getValidImageUrl(item) {
    const possibleUrls = [
      item.image_url, 
      item.imageUrl, 
      item.image, 
      item.photo, 
      item.picture, 
      item.thumbnail
    ];
    
    for (const url of possibleUrls) {
      if (url && this.isValidImageUrl(url)) {
        return url;
      }
    }
    
    return 'https://via.placeholder.com/300x200/f0f0f0/666666?text=No+Image';
  }

  /**
   * 画像URLが有効かどうかをチェック
   * @param {string} url - チェックする画像URL
   * @returns {boolean} 有効な画像URLかどうか
   */
  isValidImageUrl(url) {
    if (!url || typeof url !== 'string') return false;
    
    // 不正なURL（色コードなど）を除外
    if (url.match(/^[0-9a-fA-F]{6}$/) || url.match(/^[0-9a-fA-F]{3}$/) || url === 'ffffff' || url === '000000') {
      return false;
    }
    
    // 基本的なURL形式チェック
    try {
      new URL(url);
      return url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:');
    } catch {
      return false;
    }
  }

  /**
   * アイテムURLを処理
   * @param {string} url - 処理するURL
   * @returns {string} 処理されたURL
   */
  processItemUrl(url) {
    if (!url || url === '#') {
      return '#';
    }
    
    // URLが相対パスの場合は絶対URLに変換
    if (url.startsWith('/')) {
      return url;
    }
    
    // URLが完全なURLでない場合は、適切な形式に変換
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      return `https://${url}`;
    }
    
    return url;
  }

  showError(message) {
    const container = document.getElementById('shop-detail-container');
    if (container) {
      container.innerHTML = `
        <div class="error-message">
          <p>${message}</p>
          <button onclick="window.history.back()" class="back-btn">戻る</button>
        </div>
      `;
    }
  }
}

// ページ読み込み時に初期化
document.addEventListener('DOMContentLoaded', () => {
  new ShopDetailPage();
});
