import React, { useState, useEffect } from 'react';
import MapComponent from './components/Map';
import RequestModal from './components/RequestModal';
import RequestEditModal from './components/RequestEditModal';
import UserPanel from './components/UserPanel';
import UserProfileModal from './components/UserProfileModal';
import UserManagementTab from './components/UserManagementTab';
import { User, Request } from './types';
import { userApi } from './api';

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [showRequestEditModal, setShowRequestEditModal] = useState(false);
  const [showUserProfileModal, setShowUserProfileModal] = useState(false);
  const [showUserManagementModal, setShowUserManagementModal] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<Request | null>(null);

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const usersData = await userApi.getUsers();
        setUsers(usersData);
        // デフォルトで最初の一般ユーザーを選択
        const defaultUser = usersData.find(user => !user.isAdmin);
        if (defaultUser) {
          setCurrentUser(defaultUser);
        }
      } catch (error) {
        console.error('ユーザー情報の取得に失敗しました:', error);
      }
    };

    fetchUsers();
  }, []);

  const handleUserSelect = (user: User) => {
    setCurrentUser(user);
  };

  const handleUserAdd = (newUser: User) => {
    setUsers(prevUsers => [...prevUsers, newUser]);
    setCurrentUser(newUser);
  };

  const handleUserUpdate = (updatedUser: User) => {
    setUsers(prevUsers => 
      prevUsers.map(user => 
        user.id === updatedUser.id ? updatedUser : user
      )
    );
    setCurrentUser(updatedUser);
  };

  const handleRequestCreated = (request: Request) => {
    // 依頼作成後の処理（必要に応じて実装）
    console.log('新しい依頼が作成されました:', request);
  };

  const handleRequestSelect = (request: Request) => {
    setSelectedRequest(request);
    // 自分の依頼の場合は編集モーダルを開く
    if (currentUser && request.requesterId === currentUser.id) {
      setShowRequestEditModal(true);
    }
  };

  const handleAcceptRequest = (requestId: string) => {
    // 受注後の処理（必要に応じて実装）
    console.log('依頼を受注しました:', requestId);
  };

  const handleRequestUpdate = (updatedRequest: Request) => {
    // 依頼更新後の処理（必要に応じて実装）
    console.log('依頼が更新されました:', updatedRequest);
    setSelectedRequest(updatedRequest);
  };

  return (
    <div className="app">
      <div className="header">
        <h1>まちサポ - 困りごとマップアプリ</h1>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginTop: '0.5rem' }}>
          {currentUser && (
            <>
               {/* ユーザー情報表示 */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  padding: '0.5rem 1rem',
                  backgroundColor: 'rgba(255,255,255,0.1)',
                  borderRadius: '8px',
                  transition: 'background-color 0.2s'
                }}
              >
                <div style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  backgroundColor: 'white',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#2c3e50',
                  fontSize: '0.875rem',
                  fontWeight: 'bold'
                }}>
                  {currentUser.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p style={{ margin: '0 0 0.25rem 0', fontSize: '0.875rem', fontWeight: '500' }}>
                    {currentUser.name}
                  </p>
                  <p style={{ margin: 0, fontSize: '0.75rem', opacity: 0.8 }}>
                    {currentUser.points} ポイント
                  </p>
                </div>
              </div>

               {/* アクションボタン */}
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  onClick={() => setShowUserProfileModal(true)}
                  style={{
                    padding: '0.5rem 1rem',
                    backgroundColor: 'rgba(255,255,255,0.2)',
                    border: '1px solid rgba(255,255,255,0.3)',
                    borderRadius: '6px',
                    color: 'white',
                    fontSize: '0.875rem',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.3)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.2)';
                  }}
                >
                  <span>👤</span>
                  プロフィール編集
                </button>
                
                <button
                  onClick={() => setShowUserManagementModal(true)}
                  style={{
                    padding: '0.5rem 1rem',
                    backgroundColor: 'rgba(255,255,255,0.2)',
                    border: '1px solid rgba(255,255,255,0.3)',
                    borderRadius: '6px',
                    color: 'white',
                    fontSize: '0.875rem',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}
                    onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.3)';
                  }}
                    onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.2)';
                  }}
                >
                  <span>🔄</span>
                    ログアウト
                  </button>
                </div>
              </>
            )}
          </div>
      </div>

      <div className="main-content">
        <div className="map-container">
          <MapComponent
            currentUser={currentUser}
            onRequestSelect={handleRequestSelect}
            onAcceptRequest={handleAcceptRequest}
          />
          
          {/* 依頼投稿ボタン */}
          {currentUser && (
            <button
              className="button"
              onClick={() => setShowRequestModal(true)}
              style={{
                position: 'absolute',
                top: '1rem',
                right: '1rem',
                zIndex: 1000,
                boxShadow: '0 2px 8px rgba(0,0,0,0.2)'
              }}
            >
              ＋ 依頼を投稿
            </button>
          )}
        </div>

                 {/* サイドバー */}
          <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
            <div style={{ flex: 1 }}>
              <UserPanel
                currentUser={currentUser}
                onRequestSelect={handleRequestSelect}
                onAcceptRequest={handleAcceptRequest}
              />
            </div>
          </div>
      </div>

      {/* 依頼投稿モーダル */}
      <RequestModal
        isOpen={showRequestModal}
        onClose={() => setShowRequestModal(false)}
        currentUser={currentUser}
        onRequestCreated={handleRequestCreated}
      />

      {/* 依頼編集モーダル */}
      {showRequestEditModal && selectedRequest && (
        <RequestEditModal
          request={selectedRequest}
          onClose={() => {
            setShowRequestEditModal(false);
            setSelectedRequest(null);
          }}
          onUpdate={handleRequestUpdate}
        />
      )}

             {/* ユーザープロフィールモーダル */}
       <UserProfileModal
         isOpen={showUserProfileModal}
         onClose={() => setShowUserProfileModal(false)}
         currentUser={currentUser}
         onUserUpdate={handleUserUpdate}
       />

       {/* ユーザー管理モーダル */}
       {showUserManagementModal && (
         <div className="modal">
           <div className="modal-content" style={{ maxWidth: '600px', width: '95%' }}>
             <div className="modal-header">
               <h2>ユーザー管理</h2>
               <button className="close-button" onClick={() => setShowUserManagementModal(false)}>×</button>
             </div>
             
             <UserManagementTab
               users={users}
               currentUser={currentUser}
               onUserSelect={(user) => {
                 handleUserSelect(user);
                 setShowUserManagementModal(false);
               }}
               onUserAdd={(user) => {
                 handleUserAdd(user);
                 setShowUserManagementModal(false);
               }}
             />
           </div>
         </div>
       )}

      {/* 依頼詳細モーダル（自分の依頼以外の場合のみ表示） */}
      {selectedRequest && currentUser && selectedRequest.requesterId !== currentUser.id && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2>{selectedRequest.title}</h2>
              <button className="close-button" onClick={() => setSelectedRequest(null)}>
                ×
              </button>
            </div>
            
            <div>
              <p><strong>詳細:</strong></p>
              <p>{selectedRequest.description}</p>
              <p><strong>報酬:</strong> {selectedRequest.points}ポイント</p>
              <p><strong>依頼者:</strong> {users.find(u => u.id === selectedRequest.requesterId)?.name || '不明'}</p>
              {selectedRequest.accepterId && (
                <p><strong>受注者:</strong> {users.find(u => u.id === selectedRequest.accepterId)?.name || '不明'}</p>
              )}
              <p><strong>ステータス:</strong> {
                selectedRequest.status === 'open' ? '募集中' :
                selectedRequest.status === 'accepted' ? '受注済み' : '完了'
              }</p>
              <p><strong>投稿日時:</strong> {new Date(selectedRequest.createdAt).toLocaleString('ja-JP')}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
