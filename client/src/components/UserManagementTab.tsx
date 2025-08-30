import React, { useState } from 'react';
import { User } from '../types';
import { userApi } from '../api';

interface UserManagementTabProps {
  users: User[];
  currentUser: User | null;
  onUserSelect: (user: User) => void;
  onUserAdd: (newUser: User) => void;
}

const UserManagementTab: React.FC<UserManagementTabProps> = ({
  users,
  currentUser,
  onUserSelect,
  onUserAdd
}) => {
  const [activeTab, setActiveTab] = useState<'select' | 'add'>('select');
  const [newUserForm, setNewUserForm] = useState({
    name: '',
    email: ''
  });

  const handleAddUser = async () => {
    if (!newUserForm.name.trim()) {
      alert('名前を入力してください');
      return;
    }

    try {
      const newUser = await userApi.createUser({
        name: newUserForm.name,
        email: newUserForm.email
      });
      
      onUserAdd(newUser);
      setNewUserForm({ name: '', email: '' });
      setActiveTab('select');
    } catch (error) {
      console.error('ユーザーの作成に失敗しました:', error);
      alert('ユーザーの作成に失敗しました');
    }
  };

  return (
    <div style={{ 
      background: 'white', 
      borderTop: '1px solid #e0e0e0',
      padding: '1rem'
    }}>
      <div className="tab-container">
        <button
          className={`tab ${activeTab === 'select' ? 'active' : ''}`}
          onClick={() => setActiveTab('select')}
        >
          ユーザー選択
        </button>
        <button
          className={`tab ${activeTab === 'add' ? 'active' : ''}`}
          onClick={() => setActiveTab('add')}
        >
          ユーザー追加
        </button>
      </div>

      <div style={{ marginTop: '1rem' }}>
        {activeTab === 'select' && (
          <div>
            <h4 style={{ marginBottom: '1rem' }}>ユーザーを選択</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {users.filter(user => !user.isAdmin).map(user => (
                <div
                  key={user.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                    padding: '0.75rem',
                    border: currentUser?.id === user.id ? '2px solid #2c3e50' : '1px solid #e0e0e0',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    backgroundColor: currentUser?.id === user.id ? '#f8f9fa' : 'white',
                    transition: 'all 0.2s'
                  }}
                  onClick={() => onUserSelect(user)}
                >
                  <div style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '50%',
                    backgroundColor: '#2c3e50',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'white',
                    fontSize: '1rem',
                    fontWeight: 'bold'
                  }}>
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                  <div style={{ flex: 1 }}>
                    <p style={{ margin: '0 0 0.25rem 0', fontWeight: '500' }}>
                      {user.name}
                    </p>
                    <p style={{ margin: 0, fontSize: '0.875rem', color: '#666' }}>
                      {user.points} ポイント
                    </p>
                  </div>
                  {currentUser?.id === user.id && (
                    <div style={{
                      width: '20px',
                      height: '20px',
                      borderRadius: '50%',
                      backgroundColor: '#2c3e50',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'white',
                      fontSize: '0.75rem'
                    }}>
                      ✓
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'add' && (
          <div>
            <h4 style={{ marginBottom: '1rem' }}>新しいユーザーを追加</h4>
            <div className="form-group">
              <label>名前 *</label>
              <input
                type="text"
                value={newUserForm.name}
                onChange={(e) => setNewUserForm({ ...newUserForm, name: e.target.value })}
                placeholder="名前を入力"
              />
            </div>
            <div className="form-group">
              <label>メールアドレス</label>
              <input
                type="email"
                value={newUserForm.email}
                onChange={(e) => setNewUserForm({ ...newUserForm, email: e.target.value })}
                placeholder="メールアドレスを入力（任意）"
              />
            </div>
            <button 
              className="button" 
              onClick={handleAddUser}
              disabled={!newUserForm.name.trim()}
              style={{ width: '100%', marginTop: '1rem' }}
            >
              ユーザーを追加
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default UserManagementTab;
