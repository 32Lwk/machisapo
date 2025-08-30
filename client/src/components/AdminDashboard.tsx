import React, { useEffect, useState } from 'react';
import { User, Request, PointTransaction, Stats } from '../types';
import { userApi, requestApi, statsApi } from '../api';

const AdminDashboard: React.FC = () => {
  const [stats, setStats] = useState<Stats | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [requests, setRequests] = useState<Request[]>([]);
  const [transactions, setTransactions] = useState<PointTransaction[]>([]);
  const [activeTab, setActiveTab] = useState<'stats' | 'requests' | 'users' | 'transactions'>('stats');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsData, usersData, requestsData, transactionsData] = await Promise.all([
          statsApi.getStats(),
          userApi.getUsers(),
          requestApi.getRequests(),
          userApi.getPointTransactions()
        ]);
        
        setStats(statsData);
        setUsers(usersData);
        setRequests(requestsData);
        setTransactions(transactionsData);
      } catch (error) {
        console.error('データの取得に失敗しました:', error);
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 10000); // 10秒ごとに更新
    return () => clearInterval(interval);
  }, []);

  const handleCompleteRequest = async (requestId: string) => {
    try {
      await requestApi.completeRequest(requestId);
      // データを再取得
      const [statsData, requestsData, transactionsData] = await Promise.all([
        statsApi.getStats(),
        requestApi.getRequests(),
        userApi.getPointTransactions()
      ]);
      
      setStats(statsData);
      setRequests(requestsData);
      setTransactions(transactionsData);
    } catch (error) {
      console.error('依頼の完了処理に失敗しました:', error);
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'open': return '募集中';
      case 'accepted': return '受注済み';
      case 'completed': return '完了';
      default: return status;
    }
  };

  const getStatusClass = (status: string) => {
    switch (status) {
      case 'open': return 'status open';
      case 'accepted': return 'status accepted';
      case 'completed': return 'status completed';
      default: return 'status';
    }
  };

  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <h2>管理者ダッシュボード</h2>
      </div>

      <div className="tab-container">
        <button
          className={`tab ${activeTab === 'stats' ? 'active' : ''}`}
          onClick={() => setActiveTab('stats')}
        >
          統計
        </button>
        <button
          className={`tab ${activeTab === 'requests' ? 'active' : ''}`}
          onClick={() => setActiveTab('requests')}
        >
          依頼一覧
        </button>
        <button
          className={`tab ${activeTab === 'users' ? 'active' : ''}`}
          onClick={() => setActiveTab('users')}
        >
          ユーザー
        </button>
        <button
          className={`tab ${activeTab === 'transactions' ? 'active' : ''}`}
          onClick={() => setActiveTab('transactions')}
        >
          取引履歴
        </button>
      </div>

      <div className="sidebar-content">
        {activeTab === 'stats' && stats && (
          <div>
            <h3>統計情報</h3>
            <div style={{ display: 'grid', gap: '1rem', marginTop: '1rem' }}>
              <div style={{ background: '#f8f9fa', padding: '1rem', borderRadius: '8px' }}>
                <strong>総ユーザー数:</strong> {stats.totalUsers}人
              </div>
              <div style={{ background: '#f8f9fa', padding: '1rem', borderRadius: '8px' }}>
                <strong>総依頼数:</strong> {stats.totalRequests}件
              </div>
              <div style={{ background: '#f8f9fa', padding: '1rem', borderRadius: '8px' }}>
                <strong>募集中:</strong> {stats.openRequests}件
              </div>
              <div style={{ background: '#f8f9fa', padding: '1rem', borderRadius: '8px' }}>
                <strong>受注済み:</strong> {stats.acceptedRequests}件
              </div>
              <div style={{ background: '#f8f9fa', padding: '1rem', borderRadius: '8px' }}>
                <strong>完了:</strong> {stats.completedRequests}件
              </div>
              <div style={{ background: '#f8f9fa', padding: '1rem', borderRadius: '8px' }}>
                <strong>総ポイント流通量:</strong> {stats.totalPointsCirculated}ポイント
              </div>
            </div>
          </div>
        )}

        {activeTab === 'requests' && (
          <div>
            <h3>依頼一覧</h3>
            <div style={{ marginTop: '1rem' }}>
              {requests.map(request => (
                <div key={request.id} className="request-card">
                  <h4>{request.title}</h4>
                  <p>{request.description}</p>
                  <p><strong>報酬:</strong> {request.points}ポイント</p>
                  <p><strong>依頼者:</strong> {users.find(u => u.id === request.requesterId)?.name || '不明'}</p>
                  {request.accepterId && (
                    <p><strong>受注者:</strong> {users.find(u => u.id === request.accepterId)?.name || '不明'}</p>
                  )}
                  {request.tags && request.tags.length > 0 && (
                    <div style={{ margin: '0.5rem 0' }}>
                      <p style={{ margin: '0 0 0.25rem 0', fontSize: '0.875rem', color: '#666' }}>
                        <strong>タグ:</strong>
                      </p>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem' }}>
                        {request.tags.map((tag, index) => (
                          <span
                            key={index}
                            style={{
                              padding: '0.125rem 0.375rem',
                              backgroundColor: '#667eea',
                              color: 'white',
                              borderRadius: '8px',
                              fontSize: '0.75rem',
                              fontWeight: '500'
                            }}
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  <span className={getStatusClass(request.status)}>
                    {getStatusText(request.status)}
                  </span>
                  {request.status === 'accepted' && (
                    <button
                      className="button"
                      onClick={() => handleCompleteRequest(request.id)}
                      style={{ marginTop: '0.5rem', fontSize: '12px' }}
                    >
                      完了にする
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'users' && (
          <div>
            <h3>ユーザー一覧</h3>
            <div style={{ marginTop: '1rem' }}>
              {users.map(user => (
                <div key={user.id} className="request-card">
                  <h4>{user.name}</h4>
                  <p><strong>ID:</strong> {user.id}</p>
                  <p><strong>保有ポイント:</strong> {user.points}ポイント</p>
                  <p><strong>権限:</strong> {user.isAdmin ? '管理者' : '一般ユーザー'}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'transactions' && (
          <div>
            <h3>ポイント取引履歴</h3>
            <div style={{ marginTop: '1rem' }}>
              {transactions.map(transaction => (
                <div key={transaction.id} className="request-card">
                  <p><strong>ユーザー:</strong> {users.find(u => u.id === transaction.userId)?.name || '不明'}</p>
                  <p><strong>タイプ:</strong> {transaction.type === 'earn' ? '獲得' : '消費'}</p>
                  <p><strong>ポイント:</strong> {transaction.points}ポイント</p>
                  <p><strong>説明:</strong> {transaction.description}</p>
                  <p><strong>日時:</strong> {new Date(transaction.createdAt).toLocaleString('ja-JP')}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
