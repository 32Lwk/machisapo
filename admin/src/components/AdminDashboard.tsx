import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { User, Request, PointTransaction, Stats } from '../types';
import { userApi, requestApi, statsApi } from '../api';

// タグの種類と色の定義
const TAG_COLORS = {
  '買い物': '#28a745',      // 緑
  '高齢者': '#dc3545',      // 赤
  '日常支援': '#17a2b8',    // 青
  '掃除': '#ffc107',        // 黄色
  '移動': '#6f42c1',        // 紫
  '子育て': '#fd7e14',      // オレンジ
  '地域支援': '#20c997',    // ティール
  '困りごと': '#6c757d',    // グレー
  'default': '#667eea'      // デフォルト（青紫）
};

// タグの色を取得する関数
const getTagColor = (tag: string): string => {
  return TAG_COLORS[tag as keyof typeof TAG_COLORS] || TAG_COLORS.default;
};

interface AdminDashboardProps {
  onRequestSelect: (request: Request) => void;
}

const AdminDashboard: React.FC<AdminDashboardProps> = ({ onRequestSelect }) => {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'requests' | 'users' | 'transactions'>('dashboard');
  const [stats, setStats] = useState<Stats | null>(null);
  const [requests, setRequests] = useState<Request[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [transactions, setTransactions] = useState<PointTransaction[]>([]);
  const [selectedRequest, setSelectedRequest] = useState<Request | null>(null);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [showUserModal, setShowUserModal] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [statsData, requestsData, usersData, transactionsData] = await Promise.all([
        statsApi.getStats(),
        requestApi.getAllRequests(),
        userApi.getAllUsers(),
        userApi.getPointTransactions()
      ]);
      
      setStats(statsData);
      setRequests(requestsData);
      setUsers(usersData);
      setTransactions(transactionsData);
    } catch (error) {
      console.error('データの読み込みに失敗しました:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRequestClick = (request: Request) => {
    setSelectedRequest(request);
    setShowRequestModal(true);
  };

  const handleUserClick = (user: User) => {
    setSelectedUser(user);
    setShowUserModal(true);
  };

  const handleRequestUpdate = async (updatedRequest: Request) => {
    try {
      await requestApi.updateRequest(updatedRequest.id, updatedRequest);
      setRequests(prev => prev.map(req => req.id === updatedRequest.id ? updatedRequest : req));
      setSelectedRequest(updatedRequest);
      alert('依頼を更新しました');
    } catch (error) {
      console.error('依頼の更新に失敗しました:', error);
      alert('依頼の更新に失敗しました');
    }
  };

  const handleUserUpdate = async (updatedUser: User) => {
    try {
      await userApi.updateUser(updatedUser.id, updatedUser);
      setUsers(prev => prev.map(user => user.id === updatedUser.id ? updatedUser : user));
      setSelectedUser(updatedUser);
      alert('ユーザーを更新しました');
    } catch (error) {
      console.error('ユーザーの更新に失敗しました:', error);
      alert('ユーザーの更新に失敗しました');
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString('ja-JP');
  };

  const getElapsedTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    
    if (days > 0) return `${days}日前`;
    if (hours > 0) return `${hours}時間前`;
    if (minutes > 0) return `${minutes}分前`;
    return '今すぐ';
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'open': return '募集中';
      case 'accepted': return '受注済み';
      case 'completed': return '完了';
      default: return status;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'open': return '#28a745';
      case 'accepted': return '#ffc107';
      case 'completed': return '#17a2b8';
      default: return '#6c757d';
    }
  };

  if (isLoading) {
    return <div className="loading">読み込み中...</div>;
  }

  return (
    <div className="admin-dashboard">
      <div className="tab-container">
        <button
          className={`tab ${activeTab === 'dashboard' ? 'active' : ''}`}
          onClick={() => setActiveTab('dashboard')}
        >
          ダッシュボード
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
          ユーザー一覧
        </button>
        <button
          className={`tab ${activeTab === 'transactions' ? 'active' : ''}`}
          onClick={() => setActiveTab('transactions')}
        >
          取引履歴
        </button>
      </div>

      <div className="tab-content">
        {activeTab === 'dashboard' && stats && (
          <div className="dashboard-stats">
            <div className="stat-card">
              <h3>総ユーザー数</h3>
              <p className="stat-number">{stats.totalUsers}</p>
            </div>
            <div className="stat-card">
              <h3>総依頼数</h3>
              <p className="stat-number">{stats.totalRequests}</p>
              <div className="stat-breakdown">
                <span style={{ color: '#28a745' }}>募集中: {stats.openRequests}</span>
                <span style={{ color: '#ffc107' }}>受注済み: {stats.acceptedRequests}</span>
                <span style={{ color: '#17a2b8' }}>完了: {stats.completedRequests}</span>
              </div>
            </div>
            <div className="stat-card">
              <h3>総ポイント流通量</h3>
              <p className="stat-number">{stats.totalPointsCirculated}</p>
            </div>
          </div>
        )}

        {activeTab === 'requests' && (
          <div className="requests-list">
            <h3>依頼一覧 ({requests.length}件)</h3>
            {requests.map(request => (
              <div
                key={request.id}
                className="request-card clickable"
                onClick={() => handleRequestClick(request)}
              >
                <div className="request-header">
                  <h4>{request.title}</h4>
                  <span
                    className="status-badge"
                    style={{ backgroundColor: getStatusColor(request.status) }}
                  >
                    {getStatusText(request.status)}
                  </span>
                </div>
                <p className="request-description">{request.description}</p>
                
                {/* タグ表示 */}
                {request.tags && request.tags.length > 0 && (
                  <div style={{ marginBottom: '0.75rem' }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem' }}>
                      {request.tags.map((tag, index) => (
                        <span
                          key={index}
                          style={{
                            padding: '0.125rem 0.375rem',
                            backgroundColor: getTagColor(tag),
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
                
                <div className="request-details">
                  <span>報酬: {request.points}ポイント</span>
                  <span>投稿者: {users.find(u => u.id === request.requesterId)?.name || '不明'}</span>
                  {request.accepterId && (
                    <span>受注者: {users.find(u => u.id === request.accepterId)?.name || '不明'}</span>
                  )}
                </div>
                <div className="request-timestamps">
                  <small>投稿: {formatDate(request.createdAt)} ({getElapsedTime(request.createdAt)})</small>
                  {request.acceptedAt && (
                    <small>受注: {formatDate(request.acceptedAt)} ({getElapsedTime(request.acceptedAt)})</small>
                  )}
                  {request.completedAt && (
                    <small>完了: {formatDate(request.completedAt)} ({getElapsedTime(request.completedAt)})</small>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'users' && (
          <div className="users-list">
            <h3>ユーザー一覧 ({users.length}人)</h3>
            {users.map(user => (
              <div
                key={user.id}
                className="user-card clickable"
                onClick={() => handleUserClick(user)}
              >
                <div className="user-header">
                  <h4>{user.name}</h4>
                  <span className={`user-type ${user.isAdmin ? 'admin' : 'user'}`}>
                    {user.isAdmin ? '管理者' : '一般ユーザー'}
                  </span>
                </div>
                <div className="user-details">
                  <span>ID: {user.id}</span>
                  <span>保有ポイント: {user.points}ポイント</span>
                  <span>メール: {user.email || '未設定'}</span>
                </div>
                <div className="user-stats">
                  <small>投稿依頼数: {requests.filter(r => r.requesterId === user.id).length}件</small>
                  <small>受注数: {requests.filter(r => r.accepterId === user.id).length}件</small>
                  <small>完了数: {requests.filter(r => r.accepterId === user.id && r.status === 'completed').length}件</small>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'transactions' && (
          <div className="transactions-list">
            <h3>取引履歴 ({transactions.length}件)</h3>
            {transactions.map(transaction => (
              <div key={transaction.id} className="transaction-card">
                <div className="transaction-header">
                  <h4>{transaction.description}</h4>
                  <span className={`transaction-type ${transaction.type}`}>
                    {transaction.type === 'spend' ? '支出' : '獲得'}
                  </span>
                </div>
                <div className="transaction-details">
                  <span>ポイント: {transaction.points}ポイント</span>
                  <span>ユーザー: {users.find(u => u.id === transaction.userId)?.name || '不明'}</span>
                </div>
                <div className="transaction-timestamp">
                  <small>{formatDate(transaction.createdAt)} ({getElapsedTime(transaction.createdAt)})</small>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 依頼詳細モーダル */}
      {showRequestModal && selectedRequest && (
        <RequestDetailModal
          request={selectedRequest}
          users={users}
          onClose={() => {
            setShowRequestModal(false);
            setSelectedRequest(null);
          }}
          onUpdate={handleRequestUpdate}
        />
      )}

      {/* ユーザー詳細モーダル */}
      {showUserModal && selectedUser && (
        <UserDetailModal
          user={selectedUser}
          requests={requests}
          onClose={() => {
            setShowUserModal(false);
            setSelectedUser(null);
          }}
          onUpdate={handleUserUpdate}
        />
      )}
    </div>
  );
};

// 依頼詳細モーダルコンポーネント
interface RequestDetailModalProps {
  request: Request;
  users: User[];
  onClose: () => void;
  onUpdate: (request: Request) => void;
}

// マップ上でクリックされた位置を取得するコンポーネント
const LocationPicker: React.FC<{
  onLocationSelect: (lat: number, lng: number) => void;
  selectedLocation: { lat: number; lng: number } | null;
  centerLocation: { lat: number; lng: number } | null;
}> = ({ onLocationSelect, selectedLocation, centerLocation }) => {
  const map = useMapEvents({
    click: (e) => {
      onLocationSelect(e.latlng.lat, e.latlng.lng);
    },
  });

  // 中心位置が変更された時にマップを移動
  React.useEffect(() => {
    if (centerLocation) {
      map.setView([centerLocation.lat, centerLocation.lng], 15);
    }
  }, [centerLocation, map]);

  return selectedLocation ? (
    <Marker
      position={[selectedLocation.lat, selectedLocation.lng]}
      icon={L.divIcon({
        className: 'custom-marker',
        html: `<div style="
          width: 20px;
          height: 20px;
          background-color: #667eea;
          border: 2px solid white;
          border-radius: 50%;
          box-shadow: 0 2px 4px rgba(0,0,0,0.3);
        "></div>`,
        iconSize: [20, 20],
        iconAnchor: [10, 10],
      })}
    />
  ) : null;
};

const RequestDetailModal: React.FC<RequestDetailModalProps> = ({
  request,
  users,
  onClose,
  onUpdate
}) => {
  const [editedRequest, setEditedRequest] = useState<Request>(request);
  const [isEditing, setIsEditing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [centerLocation, setCenterLocation] = useState<{ lat: number; lng: number } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // 編集モードでない場合は何もしない
    if (!isEditing) {
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      await onUpdate(editedRequest);
      setIsEditing(false);
      setEditedRequest({ ...request });
    } catch (error) {
      console.error('更新に失敗しました:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setEditedRequest({ ...request });
    setSelectedLocation(request.location);
    setCenterLocation(request.location);
    setIsEditing(true);
  };

  const handleLocationSelect = (lat: number, lng: number) => {
    const location = { lat, lng };
    setSelectedLocation(location);
    setEditedRequest(prev => ({
      ...prev,
      location
    }));
  };

  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          const location = { lat: latitude, lng: longitude };
          setSelectedLocation(location);
          setCenterLocation(location);
          setEditedRequest(prev => ({
            ...prev,
            location
          }));
        },
        (error) => {
          console.error('位置情報の取得に失敗しました:', error);
          alert('位置情報の取得に失敗しました。マップ上で位置を選択してください。');
        }
      );
    } else {
      alert('お使いのブラウザは位置情報をサポートしていません。マップ上で位置を選択してください。');
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('ja-JP');
  };

  const getElapsedTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    
    if (days > 0) return `${days}日前`;
    if (hours > 0) return `${hours}時間前`;
    if (minutes > 0) return `${minutes}分前`;
    return '今すぐ';
  };

  return (
    <div className="modal">
      <div
        className="modal-content"
        style={{
          maxWidth: "1100px",
          width: "90%",
          maxHeight: "850px",
          height: "90%",
          padding: "2rem",
          boxSizing: "border-box",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* ヘッダー（固定） */}
        <div
          className="modal-header"
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "1rem",
            flexShrink: 0,
          }}
        >
          <h2 style={{ margin: 0 }}>依頼詳細</h2>
          <button className="close-button" onClick={onClose}>×</button>
        </div>

        {/* 本文（スクロール） */}
        <form
          onSubmit={handleSubmit}
          noValidate
          style={{
            flex: 1,
            overflowY: "auto",
            paddingRight: "0.5rem",
          }}
        >
          <div style={{ display: "flex", gap: "2rem" }}>
              {/* 左側 */}
              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "1.25rem" }}>
                {/* タイトル */}
                <div className="form-group">
                  <label style={{ display: "block", marginBottom: "0.5rem", fontWeight: "bold" }}>タイトル</label>
                  {isEditing ? (
                    <input
                      type="text"
                      value={editedRequest.title}
                      onChange={(e) => setEditedRequest(prev => ({ ...prev, title: e.target.value }))}
                      required
                      style={{ width: "100%" }}
                    />
                  ) : (
                    <p className="readonly-field">{request.title}</p>
                  )}
                </div>

                {/* 詳細 */}
                <div className="form-group">
                  <label style={{ display: "block", marginBottom: "0.5rem", fontWeight: "bold" }}>詳細</label>
                  {isEditing ? (
                    <textarea
                      value={editedRequest.description}
                      onChange={(e) => setEditedRequest(prev => ({ ...prev, description: e.target.value }))}
                      required
                      style={{ width: "100%", minHeight: "120px" }}
                    />
                  ) : (
                    <p className="readonly-field">{request.description}</p>
                  )}
                </div>

                {/* 報酬ポイント */}
                <div className="form-group">
                  <label style={{ marginBottom: "0.5rem", fontWeight: "bold" }}>報酬ポイント</label>
                  {isEditing ? (
                    <input
                      type="number"
                      min="1"
                      value={editedRequest.points}
                      onChange={(e) => setEditedRequest(prev => ({ ...prev, points: Number(e.target.value) }))}
                      required
                    />
                  ) : (
                    <p className="readonly-field">{request.points}ポイント</p>
                  )}
                </div>

                {/* 位置情報 */}
                <div className="form-group">
                  <label style={{ marginBottom: "0.5rem", fontWeight: "bold" }}>位置情報</label>
                  {isEditing ? (
                    <div>
                      <div style={{ marginBottom: "0.5rem" }}>
                        <button
                          type="button"
                          onClick={getCurrentLocation}
                          className="button secondary"
                          style={{ marginRight: "0.5rem" }}
                        >
                          📍 現在地を取得
                        </button>
                        <small style={{ color: "#666" }}>
                          マップ上をクリックして位置を選択するか、現在地を取得してください
                        </small>
                      </div>
                      <div style={{ height: "300px", marginBottom: "0.5rem" }}>
                        <MapContainer
                          center={[editedRequest.location.lat, editedRequest.location.lng]}
                          zoom={13}
                          style={{ height: "100%", width: "100%", borderRadius: "8px", border: "1px solid #e0e0e0" }}
                        >
                          <TileLayer
                            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                            attribution='&copy; OpenStreetMap contributors'
                          />
                          <LocationPicker
                            onLocationSelect={handleLocationSelect}
                            selectedLocation={selectedLocation}
                            centerLocation={centerLocation}
                          />
                        </MapContainer>
                      </div>
                      {selectedLocation && (
                        <div style={{ padding: "0.75rem", backgroundColor: "#f8f9fa", borderRadius: "6px", fontSize: "0.875rem", color: "#666" }}>
                          <strong>選択された位置:</strong><br />
                          緯度: {selectedLocation.lat.toFixed(6)}<br />
                          経度: {selectedLocation.lng.toFixed(6)}
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="readonly-field">
                      緯度: {request.location.lat.toFixed(6)}, 経度: {request.location.lng.toFixed(6)}
                    </p>
                  )}
                </div>

                {/* ステータス */}
                <div className="form-group">
                  <label style={{ marginBottom: "0.5rem", fontWeight: "bold" }}>ステータス</label>
                  {isEditing ? (
                    <select
                      value={editedRequest.status}
                      onChange={(e) => setEditedRequest(prev => ({ ...prev, status: e.target.value as any }))}
                    >
                      <option value="open">募集中</option>
                      <option value="accepted">受注済み</option>
                      <option value="completed">完了</option>
                    </select>
                  ) : (
                    <p className="readonly-field">
                      {request.status === "open" ? "募集中" : request.status === "accepted" ? "受注済み" : "完了"}
                    </p>
                  )}
                </div>
              </div>

              {/* 右側 */}
              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "1rem" }}>
                <div className="form-group">
                  <label>投稿者</label>
                  <p className="readonly-field">{users.find(u => u.id === request.requesterId)?.name || "不明"} (ID: {request.requesterId})</p>
                </div>

                {request.accepterId && (
                  <div className="form-group">
                    <label>受注者</label>
                    <p className="readonly-field">{users.find(u => u.id === request.accepterId)?.name || "不明"} (ID: {request.accepterId})</p>
                  </div>
                )}

                <div className="form-group">
                  <label>投稿時間</label>
                  <p className="readonly-field">{formatDate(request.createdAt)} ({getElapsedTime(request.createdAt)})</p>
                </div>

                {request.acceptedAt && (
                  <div className="form-group">
                    <label>受注時間</label>
                    <p className="readonly-field">{formatDate(request.acceptedAt)} ({getElapsedTime(request.acceptedAt)})</p>
                  </div>
                )}

                {request.completedAt && (
                  <div className="form-group">
                    <label>完了時間</label>
                    <p className="readonly-field">{formatDate(request.completedAt)} ({getElapsedTime(request.completedAt)})</p>
                  </div>
                )}

                <div className="form-group">
                  <label>依頼ID</label>
                  <p className="readonly-field">{request.id}</p>
                </div>
              </div>
            </div>
            {/* 下部ボタンは省略（元のまま） */}
            <div
              style={{
                display: "flex",
                gap: "1rem",
                marginTop: "1rem",
                flexShrink: 0,
              }}
            >
              {isEditing ? (
                <>
                  <button type="submit" className="button" disabled={isSubmitting} style={{ flex: 1 }}>
                    {isSubmitting ? "更新中..." : "更新する"}
                  </button>
                  <button
                    type="button"
                    className="button secondary"
                    onClick={() => {
                      setEditedRequest({ ...request });
                      setIsEditing(false);
                    }}
                    style={{ flex: 1 }}
                  >
                    キャンセル
                  </button>
                </>
              ) : (
                <>
                  <button type="button" className="button" onClick={handleEditClick} style={{ flex: 1 }}>
                    編集する
                  </button>
                  <button type="button" className="button secondary" onClick={onClose} style={{ flex: 1 }}>
                    閉じる
                  </button>
                  {request.status === "open" && (
                    <button
                      type="button"
                      className="button"
                      onClick={async () => {
                        if (window.confirm("この依頼をキャンセルしますか？この操作は取り消せません。")) {
                          try {
                            await requestApi.cancelRequest(request.id);
                            alert("依頼をキャンセルしました");
                            onClose();
                          } catch (error) {
                            console.error("依頼のキャンセルに失敗しました:", error);
                            alert("依頼のキャンセルに失敗しました");
                          }
                        }
                      }}
                      style={{
                        flex: 1,
                        backgroundColor: "#dc3545",
                        border: "none",
                      }}
                    >
                      依頼をキャンセル
                    </button>
                  )}
                </>
              )}
            </div>
          </form>
        </div>
      </div>
  );
};

// ユーザー詳細モーダルコンポーネント
interface UserDetailModalProps {
  user: User;
  requests: Request[];
  onClose: () => void;
  onUpdate: (user: User) => void;
}

const UserDetailModal: React.FC<UserDetailModalProps> = ({
  user,
  requests,
  onClose,
  onUpdate
}) => {
  const [editedUser, setEditedUser] = useState<User>(user);
  const [isEditing, setIsEditing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // 編集モードでない場合は何もしない
    if (!isEditing) {
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      await onUpdate(editedUser);
      setIsEditing(false);
      setEditedUser({ ...user });
    } catch (error) {
      console.error('更新に失敗しました:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setEditedUser({ ...user });
    setIsEditing(true);
  };

  const userRequests = requests.filter(r => r.requesterId === user.id);
  const userAcceptedRequests = requests.filter(r => r.accepterId === user.id);
  const userCompletedRequests = requests.filter(r => r.accepterId === user.id && r.status === 'completed');

  return (
    <div className="modal">
      <div
        className="modal-content"
        style={{
          maxWidth: "1100px",
          width: "90%",
          maxHeight: "850px",
          height: "90%",
          padding: "2rem",
          boxSizing: "border-box",
          display: "flex",
          flexDirection: "column",
        }}
      >
        <div className="modal-inner" style={{ display: "flex", flexDirection: "column", height: "100%" }}>
          
          {/* ヘッダー */}
          <div
            className="modal-header"
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "1rem",
              flexShrink: 0, // 👈 ヘッダーは縮まない
            }}
          >
            <h2 style={{ margin: 0 }}>ユーザー詳細</h2>
            <button className="close-button" onClick={onClose}>×</button>
          </div>

          <form
            onSubmit={handleSubmit}
            noValidate
            style={{
              flex: 1,
              overflowY: "auto", // 👈 本文だけスクロール
              paddingRight: "0.5rem",
            }}
          >
            <div style={{ display: "flex", gap: "2rem"}}>
              
              {/* 左側 */}
              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "1.25rem" }}>
                <div className="form-group">
                  <label style={{ display: "block", marginBottom: "0.5rem", fontWeight: "bold" }}>名前</label>
                  {isEditing ? (
                    <input
                      type="text"
                      value={editedUser.name}
                      onChange={(e) => setEditedUser(prev => ({ ...prev, name: e.target.value }))}
                      required
                      style={{ width: "100%" }}
                    />
                  ) : (
                    <p className="readonly-field">{user.name}</p>
                  )}
                </div>

                <div className="form-group">
                  <label style={{ display: "block", marginBottom: "0.5rem", fontWeight: "bold" }}>メールアドレス</label>
                  {isEditing ? (
                    <input
                      type="email"
                      value={editedUser.email || ""}
                      onChange={(e) => setEditedUser(prev => ({ ...prev, email: e.target.value }))}
                      style={{ width: "100%" }}
                    />
                  ) : (
                    <p className="readonly-field">{user.email || "未設定"}</p>
                  )}
                </div>

                <div className="form-group">
                  <label style={{ display: "block", marginBottom: "0.5rem", fontWeight: "bold" }}>保有ポイント</label>
                  {isEditing ? (
                    <input
                      type="number"
                      min="0"
                      value={editedUser.points}
                      onChange={(e) => setEditedUser(prev => ({ ...prev, points: Number(e.target.value) }))}
                      required
                      style={{ width: "100%" }}
                    />
                  ) : (
                    <p className="readonly-field">{user.points}ポイント</p>
                  )}
                </div>

                <div className="form-group">
                  <label style={{ display: "block", marginBottom: "0.5rem", fontWeight: "bold" }}>ユーザータイプ</label>
                  <p className="readonly-field">
                    {user.isAdmin ? "管理者" : "一般ユーザー"}
                  </p>
                </div>

                <div className="form-group">
                  <label style={{ display: "block", marginBottom: "0.5rem", fontWeight: "bold" }}>ユーザーID</label>
                  <p className="readonly-field">{user.id}</p>
                </div>
              </div>

              {/* 右側 */}
              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "1.25rem" }}>
                <h3 style={{ margin: 0, marginBottom: "1rem" }}>活動統計</h3>

                <div className="stat-item">
                  <label>投稿依頼数</label>
                  <p className="stat-value">{userRequests.length}件</p>
                </div>

                <div className="stat-item">
                  <label>受注数</label>
                  <p className="stat-value">{userAcceptedRequests.length}件</p>
                </div>

                <div className="stat-item">
                  <label>完了数</label>
                  <p className="stat-value">{userCompletedRequests.length}件</p>
                </div>

                <div className="stat-item">
                  <label>完了率</label>
                  <p className="stat-value">
                    {userAcceptedRequests.length > 0
                      ? Math.round((userCompletedRequests.length / userAcceptedRequests.length) * 100)
                      : 0}%
                  </p>
                </div>

                <h4 style={{ marginTop: "2rem", marginBottom: "1rem" }}>最近の依頼</h4>
                <div style={{ maxHeight: "200px", overflowY: "auto", paddingRight: "0.5rem" }}>
                  {userRequests.slice(0, 5).map(request => (
                    <div key={request.id} className="mini-request-card" style={{ marginBottom: "0.75rem" }}>
                      <div className="mini-request-header" style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.25rem" }}>
                        <span className="mini-request-title">{request.title}</span>
                        <span className={`mini-status ${request.status}`}>
                          {request.status === "open" ? "募集中" : request.status === "accepted" ? "受注済み" : "完了"}
                        </span>
                      </div>
                      <small style={{ color: "#666" }}>{new Date(request.createdAt).toLocaleDateString("ja-JP")}</small>
                    </div>
                  ))}
                  {userRequests.length === 0 && (
                    <p style={{ color: "#666", fontSize: "0.875rem" }}>投稿した依頼はありません</p>
                  )}
                </div>
              </div>
            </div>

            {/* ボタン */}
            <div
              style={{
                display: "flex",
                gap: "1rem",
                marginTop: "1rem",
                flexShrink: 0, // 👈 下に固定
              }}
            >
              {isEditing ? (
                <>
                  <button type="submit" className="button" disabled={isSubmitting} style={{ flex: 1 }}>
                    {isSubmitting ? "更新中..." : "更新する"}
                  </button>
                  <button
                    type="button"
                    className="button secondary"
                    onClick={() => {
                      setEditedUser({ ...user });
                      setIsEditing(false);
                    }}
                    style={{ flex: 1 }}
                  >
                    キャンセル
                  </button>
                </>
              ) : (
                <>
                  <button type="button" className="button" onClick={handleEditClick} style={{ flex: 1 }}>
                    編集する
                  </button>
                  <button type="button" className="button secondary" onClick={onClose} style={{ flex: 1 }}>
                    閉じる
                  </button>
                </>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>

  );
};

export default AdminDashboard;
