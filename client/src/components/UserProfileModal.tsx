import React, { useState } from 'react';
import { User } from '../types';
import { userApi } from '../api';

interface UserProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User | null;
  onUserUpdate: (updatedUser: User) => void;
}

const UserProfileModal: React.FC<UserProfileModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onUserUpdate
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    name: currentUser?.name || '',
    email: currentUser?.email || ''
  });

  if (!isOpen || !currentUser) return null;

  const handleEdit = () => {
    setIsEditing(true);
    setFormData({
      name: currentUser.name,
      email: currentUser.email || ''
    });
  };

  const handleSave = async () => {
    try {
      // 実際のAPIでは更新エンドポイントが必要
      // ここでは仮の実装として、ローカルで更新
      const updatedUser = {
        ...currentUser,
        name: formData.name,
        email: formData.email
      };
      onUserUpdate(updatedUser);
      setIsEditing(false);
    } catch (error) {
      console.error('ユーザー情報の更新に失敗しました:', error);
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
    setFormData({
      name: currentUser.name,
      email: currentUser.email || ''
    });
  };

  return (
    <div className="modal">
      <div className="modal-content">
        <div className="modal-header">
          <h2>ユーザープロフィール</h2>
          <button className="close-button" onClick={onClose}>
            ×
          </button>
        </div>
        
        <div style={{ marginBottom: '1.5rem' }}>
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: '1rem',
            marginBottom: '1rem'
          }}>
            <div style={{
              width: '60px',
              height: '60px',
              borderRadius: '50%',
              backgroundColor: '#2c3e50',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'white',
              fontSize: '1.5rem',
              fontWeight: 'bold'
            }}>
              {currentUser.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <h3 style={{ margin: '0 0 0.5rem 0' }}>{currentUser.name}</h3>
              <p style={{ margin: 0, color: '#666' }}>ID: {currentUser.id}</p>
            </div>
          </div>

          <div style={{ 
            background: '#f8f9fa', 
            padding: '1rem', 
            borderRadius: '8px',
            marginBottom: '1rem'
          }}>
            <h4 style={{ margin: '0 0 0.5rem 0' }}>保有ポイント</h4>
            <p style={{ 
              fontSize: '1.5rem', 
              fontWeight: 'bold', 
              color: '#2c3e50',
              margin: 0
            }}>
              {currentUser.points} ポイント
            </p>
          </div>
        </div>

        {isEditing ? (
          <div>
            <div className="form-group">
              <label>名前</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="名前を入力"
              />
            </div>
            <div className="form-group">
              <label>メールアドレス</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="メールアドレスを入力"
              />
            </div>
            <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
              <button className="button" onClick={handleSave}>
                保存
              </button>
              <button className="button secondary" onClick={handleCancel}>
                キャンセル
              </button>
            </div>
          </div>
        ) : (
          <div>
            <div style={{ marginBottom: '1rem' }}>
              <p><strong>名前:</strong> {currentUser.name}</p>
              <p><strong>メールアドレス:</strong> {currentUser.email || '未設定'}</p>
            </div>
            <button className="button" onClick={handleEdit}>
              編集
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default UserProfileModal;
