import React, { useEffect, useState } from 'react';
import { User, Request } from '../types';
import { requestApi, userApi } from '../api';

interface UserPanelProps {
  currentUser: User | null;
  onRequestSelect: (request: Request) => void;
  onAcceptRequest: (requestId: string) => void;
}

const UserPanel: React.FC<UserPanelProps> = ({
  currentUser,
  onRequestSelect,
  onAcceptRequest
}) => {
  const [requests, setRequests] = useState<Request[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [activeTab, setActiveTab] = useState<'my-requests' | 'accepted-requests'>('my-requests');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [requestsData, usersData] = await Promise.all([
          requestApi.getRequests(),
          userApi.getUsers()
        ]);
        
        setRequests(requestsData);
        setUsers(usersData);
      } catch (error) {
        console.error('データの取得に失敗しました:', error);
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 5000); // 5秒ごとに更新
    return () => clearInterval(interval);
  }, []);

  const handleCompleteRequest = async (requestId: string) => {
    try {
      await requestApi.completeRequest(requestId);
      // データを再取得
      const [requestsData, usersData] = await Promise.all([
        requestApi.getRequests(),
        userApi.getUsers()
      ]);
      
      setRequests(requestsData);
      setUsers(usersData);
      onAcceptRequest(requestId);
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

  const getUserName = (userId: string) => {
    const user = users.find(u => u.id === userId);
    return user ? user.name : '不明なユーザー';
  };

  const myRequests = requests.filter(request => 
    currentUser && request.requesterId === currentUser.id
  );

  const acceptedRequests = requests.filter(request => 
    currentUser && request.accepterId === currentUser.id
  );

  if (!currentUser) {
    return (
      <div className="sidebar">
        <div className="sidebar-header">
          <h2>ログインが必要です</h2>
        </div>
        <div className="sidebar-content">
          <p>アプリを使用するにはログインしてください。</p>
        </div>
      </div>
    );
  }

  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <h2>ユーザーパネル</h2>
      </div>

      <div className="tab-container">
        <button
          className={`tab ${activeTab === 'my-requests' ? 'active' : ''}`}
          onClick={() => setActiveTab('my-requests')}
        >
          私の依頼
        </button>
        <button
          className={`tab ${activeTab === 'accepted-requests' ? 'active' : ''}`}
          onClick={() => setActiveTab('accepted-requests')}
        >
          受注した依頼
        </button>
      </div>

      <div className="sidebar-content">
        {activeTab === 'my-requests' && (
          <div>
            <h3>私が投稿した依頼</h3>
            <div style={{ marginTop: '1rem' }}>
              {myRequests.length === 0 ? (
                <p style={{ color: '#666', textAlign: 'center', marginTop: '2rem' }}>
                  まだ依頼を投稿していません
                </p>
              ) : (
                myRequests.map(request => (
                  <div key={request.id} className="request-card">
                    <h4>{request.title}</h4>
                    <p>{request.description}</p>
                    <p><strong>報酬:</strong> {request.points}ポイント</p>
                    {request.accepterId && (
                      <p><strong>受注者:</strong> {getUserName(request.accepterId)}</p>
                    )}
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                      <span className={getStatusClass(request.status)}>
                        {getStatusText(request.status)}
                      </span>
                      <button
                        className="button"
                        onClick={() => onRequestSelect(request)}
                        style={{ marginTop: "0.5rem", fontSize: "12px" }}
                      >
                        詳細を見る
                      </button>
                    </div>

                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {activeTab === 'accepted-requests' && (
          <div>
            <h3>私が受注した依頼</h3>
            <div style={{ marginTop: '1rem' }}>
              {acceptedRequests.length === 0 ? (
                <p style={{ color: '#666', textAlign: 'center', marginTop: '2rem' }}>
                  まだ依頼を受注していません
                </p>
              ) : (
                acceptedRequests.map(request => (
                  <div key={request.id} className="request-card">
                    <h4>{request.title}</h4>
                    <p>{request.description}</p>
                    <p><strong>報酬:</strong> {request.points}ポイント</p>
                    <p><strong>依頼者:</strong> {getUserName(request.requesterId)}</p>
                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          alignItems: "center",
                          gap: "0.5rem",
                        }}
                      >
                        <span className={getStatusClass(request.status)}>
                          {getStatusText(request.status)}
                        </span>
                        {request.status === "accepted" && (
                          <button
                            className="button"
                            onClick={() => handleCompleteRequest(request.id)}
                            style={{ fontSize: "12px" }}
                          >
                            完了にする
                          </button>
                        )}
                        <button
                          className="button secondary"
                          onClick={() => onRequestSelect(request)}
                          style={{ fontSize: "12px", flexBasis: "100%", maxWidth: "fit-content" }}
                        >
                          詳細を見る
                        </button>
                      </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default UserPanel;
