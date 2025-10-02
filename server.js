import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const API_BASE_URL = process.env.API_BASE_URL || 'https://kl4hylidcs3k4fazx4aojk2wpe0fbksa.lambda-url.ap-northeast-1.on.aws';

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Request logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
  next();
});

// Helper function to forward requests to the main API
async function forwardRequest(path, req, res, options = {}) {
  const url = new URL(path, API_BASE_URL);
  
  // Add query parameters
  if (options.query) {
    Object.entries(options.query).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        url.searchParams.append(key, value);
      }
    });
  }
  
  console.log(`Forwarding ${req.method} request to: ${url.toString()}`);
  
  try {
    const response = await fetch(url.toString(), {
      method: req.method,
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.API_KEY,
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0'
      },
      body: req.method !== 'GET' ? JSON.stringify(req.body) : undefined
    });
    
    console.log(`API response status: ${response.status} ${response.statusText}`);
    
    if (response.status === 304) {
      console.warn('Received 304 Not Modified from API. This might indicate caching issues.');
      return res.status(200).json([]);
    }
    
    const data = await response.json();
    console.log(`API response data length: ${Array.isArray(data) ? data.length : 'not an array'}`);
    
    // キャッシュを無効化
    res.set({
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0'
    });
    
    res.status(response.status).json(data);
  } catch (error) {
    console.error('API request failed:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

// Preference endpoints
app.post('/api/preference/first-time', (req, res) => {
  return forwardRequest('/preference/first-time', req, res);
});

app.post('/api/preference/recommend', (req, res) => {
  return forwardRequest('/preference/recommend', req, res);
});

app.post('/api/preference/update', (req, res) => {
  return forwardRequest('/preference/update', req, res);
});

// Items endpoints
app.get('/api/items/similar-to/by-item-id/:item_id', (req, res) => {
  const { item_id } = req.params;
  return forwardRequest(`/items/similar-to/by-item-id/${encodeURIComponent(item_id)}`, req, res, { query: req.query });
});

app.get('/api/items/recommend', (req, res) => {
  return forwardRequest('/items/recommend', req, res, { query: req.query });
});

app.get('/api/items/similar-to/custom-text/:text', (req, res) => {
  const { text } = req.params;
  return forwardRequest(`/items/similar-to/custom-text/${encodeURIComponent(text)}`, req, res, { query: req.query });
});

// Styles endpoints
app.get('/api/styles/similar-to/custom-text/:text', (req, res) => {
  const { text } = req.params;
  return forwardRequest(`/styles/similar-to/custom-text/${encodeURIComponent(text)}`, req, res, { query: req.query });
});

app.get('/api/styles/similar-to/display/:display_id', (req, res) => {
  const { display_id } = req.params;
  return forwardRequest(`/styles/similar-to/display/${encodeURIComponent(display_id)}`, req, res, { query: req.query });
});

app.get('/api/styles/similar-to/style/:style_id', (req, res) => {
  const { style_id } = req.params;
  return forwardRequest(`/styles/similar-to/style/${encodeURIComponent(style_id)}`, req, res, { query: req.query });
});

app.get('/api/styles/similar-to/item/:item_id', (req, res) => {
  const { item_id } = req.params;
  return forwardRequest(`/styles/similar-to/item/${encodeURIComponent(item_id)}`, req, res, { query: req.query });
});

// Keywords endpoints
app.get('/api/keywords/generate/suggestions', (req, res) => {
  return forwardRequest('/keywords/generate/suggestions', req, res, { query: req.query });
});

// ショップデータのストレージ（メモリ内）
let shopsData = [];

// デモ用のショップデータを初期化
function initializeDemoShops() {
  shopsData = [
    {
      userId: 'user_1',
      userName: 'ファッション好きの田中さん',
      userProfile: { gender: 'female', preferences: ['ミニマル', 'ナチュラル'] },
      createdAt: new Date(Date.now() - 86400000).toISOString(), // 1日前
      collections: [
        {
          name: '👕 トップス',
          type: 'tops',
          id: 'tops-collection',
          items: [
            { id: 'demo_1', title: 'ベーシックな白シャツ', brand: 'UNIQLO', price: '2990', image_url: 'https://via.placeholder.com/300x400/ffffff/000000?text=White+Shirt', platform_url: '#' },
            { id: 'demo_2', title: 'コットンTシャツ', brand: 'MUJI', price: '1990', image_url: 'https://via.placeholder.com/300x400/f0f0f0/000000?text=Cotton+T', platform_url: '#' }
          ]
        }
      ]
    },
    {
      userId: 'user_2',
      userName: 'ビンテージ愛好家の佐藤さん',
      userProfile: { gender: 'male', preferences: ['ビンテージ', 'ストリート'] },
      createdAt: new Date(Date.now() - 172800000).toISOString(), // 2日前
      collections: [
        {
          name: '👖 ボトムス',
          type: 'bottoms',
          id: 'bottoms-collection',
          items: [
            { id: 'demo_3', title: 'ヴィンテージデニム', brand: 'Levi\'s', price: '8900', image_url: 'https://via.placeholder.com/300x400/0066cc/ffffff?text=Vintage+Jeans', platform_url: '#' },
            { id: 'demo_4', title: 'ワークパンツ', brand: 'Carhartt', price: '12000', image_url: 'https://via.placeholder.com/300x400/8b4513/ffffff?text=Work+Pants', platform_url: '#' }
          ]
        }
      ]
    },
    {
      userId: 'user_3',
      userName: 'エレガントな山田さん',
      userProfile: { gender: 'female', preferences: ['エレガント', 'モード'] },
      createdAt: new Date(Date.now() - 259200000).toISOString(), // 3日前
      collections: [
        {
          name: '🧥 アウター',
          type: 'outerwear',
          id: 'outerwear-collection',
          items: [
            { id: 'demo_5', title: 'ウールコート', brand: 'COMME des GARÇONS', price: '45000', image_url: 'https://via.placeholder.com/300x400/2c2c2c/ffffff?text=Wool+Coat', platform_url: '#' },
            { id: 'demo_6', title: 'レザージャケット', brand: 'Saint Laurent', price: '120000', image_url: 'https://via.placeholder.com/300x400/1a1a1a/ffffff?text=Leather+Jacket', platform_url: '#' }
          ]
        }
      ]
    }
  ];
}

// サーバー起動時にデモデータを初期化
initializeDemoShops();

// ショップ関連のエンドポイント
app.get('/api/shops', (req, res) => {
  try {
    // ランダムに並び替え
    const shuffledShops = [...shopsData].sort(() => Math.random() - 0.5);
    res.json(shuffledShops);
  } catch (error) {
    console.error('Error fetching shops:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/api/shops/:userId', (req, res) => {
  try {
    const { userId } = req.params;
    const shop = shopsData.find(s => s.userId === userId);
    
    if (!shop) {
      return res.status(404).json({ error: 'Shop not found' });
    }
    
    res.json(shop);
  } catch (error) {
    console.error('Error fetching shop:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/api/shops', (req, res) => {
  try {
    const shopData = req.body;
    shopData.userId = shopData.userId || 'user_' + Date.now();
    shopData.createdAt = new Date().toISOString();
    
    shopsData.push(shopData);
    
    res.status(201).json(shopData);
  } catch (error) {
    console.error('Error creating shop:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Image proxy endpoint to handle CORS issues
app.get('/api/proxy-image', async (req, res) => {
  const { url } = req.query;
  
  if (!url) {
    return res.status(400).json({ error: 'URL parameter is required' });
  }
  
  try {
    console.log(`Proxying image request to: ${url}`);
    
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
      }
    });
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const contentType = response.headers.get('content-type') || 'image/jpeg';
    const buffer = await response.arrayBuffer();
    
    res.set({
      'Content-Type': contentType,
      'Cache-Control': 'public, max-age=3600',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    
    res.send(Buffer.from(buffer));
  } catch (error) {
    console.error('Error proxying image:', error);
    res.status(500).json({ error: 'Failed to fetch image' });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});