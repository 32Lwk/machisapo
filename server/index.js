// 環境変数の読み込み（.envファイルが存在しない場合でも動作）
try {
  require('dotenv').config();
} catch (error) {
  console.log('dotenvの読み込みに失敗しました。環境変数は設定されていません。');
}

const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const { v4: uuidv4 } = require('uuid');
const axios = require('axios');

const app = express();
const PORT = 3001;

// ミドルウェア
app.use(cors());
app.use(bodyParser.json());

// インメモリデータストア
let users = [
  { id: 'admin', name: '管理者', email: 'admin@example.com', points: 0, isAdmin: true },
  { id: 'user1', name: '田中', email: 'tanaka@example.com', points: 100, isAdmin: false },
  { id: 'user2', name: '佐藤', email: 'sato@example.com', points: 50, isAdmin: false },
  { id: 'user3', name: '川嶋', email: 'yamada@example.com', points: 220, isAdmin: false },
  { id: 'user4', name: '柴田', email: 'suzuki@example.com', points: 300, isAdmin: false },
  { id: 'user5', name: '森田', email: 'kobayashi@example.com', points: 400, isAdmin: false },
];

let requests = [
  {
    id: 'req1',
    title: '買い物のお手伝い',
    description: 'スーパーで買い物を手伝ってください',
    points: 30,
    location: { lat: 35.155306, lng: 136.954499 },
    status: 'open',
    requesterId: 'user1',
    accepterId: null,
    createdAt: new Date().toISOString(),
    acceptedAt: null,
    completedAt: null,
    tags: ['買い物', '高齢者', '日常支援']
  },
  {
    id: 'req2',
    title: '庭の掃除',
    description: '落ち葉の掃除を手伝ってください',
    points: 50,
    location: { lat: 35.156499, lng:  136.959050 },
    status: 'accepted',
    requesterId: 'user2',
    accepterId: 'user1',
    createdAt: new Date(Date.now() - 3600000).toISOString(), // 1時間前
    acceptedAt: new Date(Date.now() - 1800000).toISOString(), // 30分前
    completedAt: null,
    tags: ['掃除', '地域支援']
  }
];

let pointTransactions = [
  {
    id: 'trans1',
    userId: 'user1',
    points: 30,
    type: 'earn',
    description: '買い物のお手伝いを完了',
    createdAt: new Date(Date.now() - 7200000).toISOString() // 2時間前
  },
  {
    id: 'trans2',
    userId: 'user2',
    points: 50,
    type: 'spend',
    description: '庭の掃除を依頼',
    createdAt: new Date(Date.now() - 3600000).toISOString() // 1時間前
  }
];

// API エンドポイント

// ユーザー関連
app.get('/api/users', (req, res) => {
  res.json(users);
});

app.post('/api/users', (req, res) => {
  const { name, email } = req.body;
  const newUser = {
    id: uuidv4(),
    name,
    email,
    points: 100, // 初期ポイント
    isAdmin: false
  };
  users.push(newUser);
  res.json(newUser);
});

// ユーザー更新API
app.put('/api/users/:id', (req, res) => {
  const { id } = req.params;
  const { name, email, points } = req.body;
  
  const userIndex = users.findIndex(u => u.id === id);
  if (userIndex === -1) {
    return res.status(404).json({ error: 'ユーザーが見つかりません' });
  }
  
  // 更新可能なフィールドのみ更新
  if (name !== undefined) users[userIndex].name = name;
  if (email !== undefined) users[userIndex].email = email;
  if (points !== undefined) users[userIndex].points = points;
  
  res.json(users[userIndex]);
});

// リクエスト関連
app.get('/api/requests', (req, res) => {
  res.json(requests);
});

app.post('/api/requests', (req, res) => {
  const { title, description, points, location, requesterId, tags } = req.body;
  
  console.log('📝 新規依頼作成:', {
    title: title?.substring(0, 50) + (title?.length > 50 ? '...' : ''),
    requesterId,
    points,
    tags: tags || [],
    timestamp: new Date().toISOString()
  });
  
  const newRequest = {
    id: uuidv4(),
    title,
    description,
    points,
    location,
    status: 'open',
    requesterId,
    accepterId: null,
    createdAt: new Date().toISOString(),
    acceptedAt: null,
    completedAt: null,
    tags: tags || []
  };
  requests.push(newRequest);
  
  console.log('✅ 依頼作成完了:', {
    id: newRequest.id,
    tagsCount: newRequest.tags.length
  });
  
  res.json(newRequest);
});

// リクエスト更新API
app.put('/api/requests/:id', (req, res) => {
  const { id } = req.params;
  const { title, description, points, location, status, tags } = req.body;
  
  const requestIndex = requests.findIndex(r => r.id === id);
  if (requestIndex === -1) {
    return res.status(404).json({ error: 'リクエストが見つかりません' });
  }
  
  // 更新可能なフィールドのみ更新
  if (title !== undefined) requests[requestIndex].title = title;
  if (description !== undefined) requests[requestIndex].description = description;
  if (points !== undefined) requests[requestIndex].points = points;
  if (location !== undefined) requests[requestIndex].location = location;
  if (status !== undefined) requests[requestIndex].status = status;
  if (tags !== undefined) requests[requestIndex].tags = tags;
  
  res.json(requests[requestIndex]);
});

app.put('/api/requests/:id/accept', (req, res) => {
  const { id } = req.params;
  const { helperId } = req.body;
  
  const request = requests.find(r => r.id === id);
  if (!request) {
    return res.status(404).json({ error: 'リクエストが見つかりません' });
  }
  
  if (request.status !== 'open') {
    return res.status(400).json({ error: 'このリクエストは既に受注されています' });
  }
  
  request.status = 'accepted';
  request.accepterId = helperId;
  request.acceptedAt = new Date().toISOString();
  
  res.json(request);
});

app.put('/api/requests/:id/complete', (req, res) => {
  const { id } = req.params;
  
  const request = requests.find(r => r.id === id);
  if (!request) {
    return res.status(404).json({ error: 'リクエストが見つかりません' });
  }
  
  if (request.status !== 'accepted') {
    return res.status(400).json({ error: 'このリクエストは受注されていません' });
  }
  
  request.status = 'completed';
  request.completedAt = new Date().toISOString();
  
  // ポイント移動
  const requester = users.find(u => u.id === request.requesterId);
  const helper = users.find(u => u.id === request.accepterId);
  
  if (requester && helper) {
    requester.points -= request.points;
    helper.points += request.points;
    
    // ポイント取引履歴を新しい形式で追加
    pointTransactions.push({
      id: uuidv4(),
      userId: request.requesterId,
      points: request.points,
      type: 'spend',
      description: `${request.title}を依頼`,
      createdAt: new Date().toISOString()
    });
    
    pointTransactions.push({
      id: uuidv4(),
      userId: request.accepterId,
      points: request.points,
      type: 'earn',
      description: `${request.title}を完了`,
      createdAt: new Date().toISOString()
    });
  }
  
  res.json(request);
});

// 依頼をキャンセルする
app.put('/api/requests/:id/cancel', (req, res) => {
  const { id } = req.params;
  const request = requests.find(r => r.id === id);
  
  if (!request) {
    return res.status(404).json({ error: '依頼が見つかりません' });
  }
  
  if (request.status !== 'open') {
    return res.status(400).json({ error: '募集中の依頼のみキャンセルできます' });
  }
  
  // 依頼を削除
  const requestIndex = requests.findIndex(r => r.id === id);
  requests.splice(requestIndex, 1);
  
  res.json({ message: '依頼をキャンセルしました' });
});

// ポイント取引履歴
app.get('/api/transactions', (req, res) => {
  res.json(pointTransactions);
});

// タグ生成API
app.post('/api/generate-tags', async (req, res) => {
  const { title, description } = req.body;
  
  console.log('🤖 AIタグ生成リクエスト受信:', {
    title: title?.substring(0, 50) + (title?.length > 50 ? '...' : ''),
    description: description?.substring(0, 100) + (description?.length > 100 ? '...' : ''),
    timestamp: new Date().toISOString()
  });
  
     // APIキーが設定されていない場合はデフォルトタグを返す
   if (!process.env.OPENAI_API_KEY) {
     console.log('❌ OpenAI APIキーが設定されていません。デフォルトタグを返します。');
     const defaultTags = ['地域支援'];
     console.log('✅ デフォルトタグ返却:', defaultTags);
     return res.json({ tags: defaultTags });
   }
  
  console.log('🔑 OpenAI APIキー確認済み。ChatGPT APIにリクエスト送信中...');
  
  try {
    const startTime = Date.now();
    
         // ChatGPT APIを使用してタグを生成
     console.log('📡 ChatGPT APIリクエスト送信...');
     const response = await axios.post('https://api.openai.com/v1/chat/completions', {
       model: 'gpt-3.5-turbo',
       messages: [
         {
           role: 'system',
           content: 'あなたは地域の困りごとを分類する専門家です。依頼のタイトルと説明から、最も重要な1-3個のタグを生成してください。タグは日本語で、カンマ区切りで返してください。簡潔で分かりやすいタグにしてください。例：買い物, 高齢者'
         },
         {
           role: 'user',
           content: `タイトル: ${title}\n説明: ${description}\n\nこの依頼に最も適切な1-3個のタグを生成してください。`
         }
       ],
       max_tokens: 50,
       temperature: 0.2
     }, {
       headers: {
         'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
         'Content-Type': 'application/json'
       }
     });

    const endTime = Date.now();
    const responseTime = endTime - startTime;
    
    console.log(`✅ ChatGPT API応答受信 (${responseTime}ms)`);
    console.log('📝 生レスポンス:', response.data.choices[0].message.content);
    
    const tags = response.data.choices[0].message.content.trim().split(',').map(tag => tag.trim());
    console.log('🏷️ 生成されたタグ:', tags);
    
    res.json({ tags });
  } catch (error) {
    const endTime = Date.now();
    console.error('❌ タグ生成エラー:', {
      message: error.message,
      status: error.response?.status,
      statusText: error.response?.statusText,
      responseTime: endTime - Date.now(),
      timestamp: new Date().toISOString()
    });
    
    if (error.response) {
      console.error('📡 API応答エラー詳細:', {
        status: error.response.status,
        data: error.response.data
      });
    }
    
         // APIキーがない場合やエラーの場合はデフォルトタグを返す
      const defaultTags = ['地域支援'];
      console.log('🔄 デフォルトタグでフォールバック:', defaultTags);
      res.json({ tags: defaultTags });
  }
});

// 統計情報
app.get('/api/stats', (req, res) => {
  const totalUsers = users.length;
  const totalRequests = requests.length;
  const openRequests = requests.filter(r => r.status === 'open').length;
  const acceptedRequests = requests.filter(r => r.status === 'accepted').length;
  const completedRequests = requests.filter(r => r.status === 'completed').length;
  const totalPointsCirculated = users.reduce((sum, user) => sum + user.points, 0);
  
  res.json({
    totalUsers,
    totalRequests,
    openRequests,
    acceptedRequests,
    completedRequests,
    totalPointsCirculated
  });
});

app.listen(PORT, () => {
  console.log(`サーバーがポート${PORT}で起動しました`);
});
