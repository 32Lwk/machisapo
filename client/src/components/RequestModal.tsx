import React, { useState } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { User, Request } from '../types';
import { requestApi } from '../api';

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

interface RequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User | null;
  onRequestCreated: (request: Request) => void;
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

const RequestModal: React.FC<RequestModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onRequestCreated
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [points, setPoints] = useState(10);
  const [selectedLocation, setSelectedLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [centerLocation, setCenterLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingLocation, setIsLoadingLocation] = useState(false);
  const [generatedTags, setGeneratedTags] = useState<string[]>([]);
  const [isGeneratingTags, setIsGeneratingTags] = useState(false);
  const [newTag, setNewTag] = useState('');
  const [editingTagIndex, setEditingTagIndex] = useState<number | null>(null);
  const [editingTagValue, setEditingTagValue] = useState('');

  const handleLocationSelect = (lat: number, lng: number) => {
    setSelectedLocation({ lat, lng });
  };

  const getCurrentLocation = () => {
    setIsLoadingLocation(true);
    
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          const location = { lat: latitude, lng: longitude };
          setSelectedLocation(location);
          setCenterLocation(location); // マップの中心位置も設定
          setIsLoadingLocation(false);
        },
        (error) => {
          console.error('位置情報の取得に失敗しました:', error);
          alert('位置情報の取得に失敗しました。マップ上で位置を選択してください。');
          setIsLoadingLocation(false);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 60000
        }
      );
    } else {
      alert('お使いのブラウザは位置情報をサポートしていません。マップ上で位置を選択してください。');
      setIsLoadingLocation(false);
    }
  };

  const generateTags = async () => {
    if (!title.trim() || !description.trim()) {
      alert('タイトルと説明を入力してからタグを生成してください');
      return;
    }

    setIsGeneratingTags(true);
    try {
      const response = await requestApi.generateTags(title.trim(), description.trim());
      setGeneratedTags(response.tags);
    } catch (error) {
      console.error('タグ生成に失敗しました:', error);
      alert('タグ生成に失敗しました');
    } finally {
      setIsGeneratingTags(false);
    }
  };

  // タグを追加する関数
  const addTag = () => {
    if (newTag.trim() && !generatedTags.includes(newTag.trim())) {
      setGeneratedTags([...generatedTags, newTag.trim()]);
      setNewTag('');
    }
  };

  // タグを削除する関数
  const removeTag = (index: number) => {
    setGeneratedTags(generatedTags.filter((_, i) => i !== index));
  };

  // タグの編集を開始する関数
  const startEditingTag = (index: number, tag: string) => {
    setEditingTagIndex(index);
    setEditingTagValue(tag);
  };

  // タグの編集を保存する関数
  const saveEditedTag = () => {
    if (editingTagValue.trim() && editingTagIndex !== null) {
      const updatedTags = [...generatedTags];
      updatedTags[editingTagIndex] = editingTagValue.trim();
      setGeneratedTags(updatedTags);
      setEditingTagIndex(null);
      setEditingTagValue('');
    }
  };

  // タグの編集をキャンセルする関数
  const cancelEditingTag = () => {
    setEditingTagIndex(null);
    setEditingTagValue('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!currentUser) {
      alert('ログインが必要です');
      return;
    }

    if (!title.trim() || !description.trim()) {
      alert('タイトルと説明を入力してください');
      return;
    }

    if (points < 1) {
      alert('ポイントは1以上で入力してください');
      return;
    }

    if (points > currentUser.points) {
      alert('保有ポイントが不足しています');
      return;
    }

    if (!selectedLocation) {
      alert('位置を選択してください');
      return;
    }

    setIsSubmitting(true);

    try {
      const newRequest = await requestApi.createRequest({
        title: title.trim(),
        description: description.trim(),
        points,
        location: {
          lat: selectedLocation.lat,
          lng: selectedLocation.lng
        },
        requesterId: currentUser.id,
        tags: generatedTags
      });

      onRequestCreated(newRequest);
      
      // フォームをリセット
      setTitle('');
      setDescription('');
      setPoints(10);
      setSelectedLocation(null);
      setCenterLocation(null);
      setGeneratedTags([]);
      setNewTag('');
      setEditingTagIndex(null);
      setEditingTagValue('');
      
      onClose();
    } catch (error) {
      console.error('依頼の作成に失敗しました:', error);
      alert('依頼の作成に失敗しました');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setTitle('');
    setDescription('');
    setPoints(10);
    setSelectedLocation(null);
    setCenterLocation(null);
    setGeneratedTags([]);
    setNewTag('');
    setEditingTagIndex(null);
    setEditingTagValue('');
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="modal">
      <div className="modal-content" style={{ maxWidth: '900px', width: '95%' }}>
        <div className="modal-header">
          <h2>新しい依頼を投稿</h2>
          <button className="close-button" onClick={handleClose}>
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div style={{ display: 'flex', gap: '2rem', marginBottom: '1.5rem' }}>
            {/* 左側: フォーム */}
            <div style={{ flex: 1 }}>
              <div className="form-group">
                <label htmlFor="title">タイトル *</label>
                <input
                  id="title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="例: 買い物のお手伝い"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="description">詳細 *</label>
                <textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="依頼の詳細を説明してください"
                  required
                />
              </div>

              <div className="form-group">
                <label>タグ</label>
                <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
                  <button
                    type="button"
                    onClick={generateTags}
                    disabled={isGeneratingTags || !title.trim() || !description.trim()}
                    className="button secondary"
                    style={{ fontSize: '0.875rem', padding: '0.5rem 1rem' }}
                  >
                    {isGeneratingTags ? '生成中...' : '🤖 AIタグ生成'}
                  </button>
                </div>
                
                {/* タグ追加入力 */}
                <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
                  <input
                    type="text"
                    value={newTag}
                    onChange={(e) => setNewTag(e.target.value)}
                    placeholder="タグを入力"
                    style={{ flex: 1, fontSize: '0.875rem' }}
                    onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())}
                  />
                  <button
                    type="button"
                    onClick={addTag}
                    disabled={!newTag.trim()}
                    className="button secondary"
                    style={{ fontSize: '0.875rem', padding: '0.5rem 1rem' }}
                  >
                    追加
                  </button>
                </div>
                
                {/* タグ表示エリア */}
                {generatedTags.length > 0 && (
                  <div style={{ 
                    display: 'flex', 
                    flexWrap: 'wrap', 
                    gap: '0.5rem',
                    padding: '0.5rem',
                    backgroundColor: '#f8f9fa',
                    border: '1px solid #e0e0e0',
                    borderRadius: '4px'
                  }}>
                    {generatedTags.map((tag, index) => (
                      <div
                        key={index}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.25rem'
                        }}
                      >
                        {editingTagIndex === index ? (
                          // 編集モード
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                            <input
                              type="text"
                              value={editingTagValue}
                              onChange={(e) => setEditingTagValue(e.target.value)}
                              style={{
                                padding: '0.25rem 0.5rem',
                                border: '1px solid #ddd',
                                borderRadius: '12px',
                                fontSize: '0.75rem',
                                width: '80px'
                              }}
                              onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), saveEditedTag())}
                              autoFocus
                            />
                            <button
                              type="button"
                              onClick={saveEditedTag}
                              style={{
                                padding: '0.125rem 0.25rem',
                                backgroundColor: '#28a745',
                                color: 'white',
                                border: 'none',
                                borderRadius: '4px',
                                fontSize: '0.625rem',
                                cursor: 'pointer'
                              }}
                            >
                              ✓
                            </button>
                            <button
                              type="button"
                              onClick={cancelEditingTag}
                              style={{
                                padding: '0.125rem 0.25rem',
                                backgroundColor: '#dc3545',
                                color: 'white',
                                border: 'none',
                                borderRadius: '4px',
                                fontSize: '0.625rem',
                                cursor: 'pointer'
                              }}
                            >
                              ✕
                            </button>
                          </div>
                        ) : (
                          // 表示モード
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                            <span
                              style={{
                                padding: '0.25rem 0.5rem',
                                backgroundColor: getTagColor(tag),
                                color: 'white',
                                borderRadius: '12px',
                                fontSize: '0.75rem',
                                fontWeight: '500',
                                cursor: 'pointer'
                              }}
                              onClick={() => startEditingTag(index, tag)}
                              title="クリックして編集"
                            >
                              {tag}
                            </span>
                            <button
                              type="button"
                              onClick={() => removeTag(index)}
                              style={{
                                padding: '0.125rem 0.25rem',
                                backgroundColor: '#dc3545',
                                color: 'white',
                                border: 'none',
                                borderRadius: '50%',
                                fontSize: '0.625rem',
                                cursor: 'pointer',
                                width: '16px',
                                height: '16px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                              }}
                              title="削除"
                            >
                              ×
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="points">報酬ポイント *</label>
                <input
                  id="points"
                  type="number"
                  min="1"
                  max={currentUser?.points || 100}
                  value={points}
                  onChange={(e) => setPoints(Number(e.target.value))}
                  required
                />
                <small style={{ color: '#666', fontSize: '12px' }}>
                  保有ポイント: {currentUser?.points || 0}ポイント
                </small>
              </div>

              {/* 位置選択セクション */}
              <div style={{ marginTop: '1.5rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500', color: '#333' }}>
                  位置の選択 *
                </label>
                
                <button
                  type="button"
                  className="button secondary"
                  onClick={getCurrentLocation}
                  disabled={isLoadingLocation}
                  style={{ marginBottom: '0.5rem', width: '100%' }}
                >
                  {isLoadingLocation ? '現在地を取得中...' : '📍 現在地を取得'}
                </button>
                
                {selectedLocation && (
                  <div style={{ 
                    padding: '0.75rem', 
                    backgroundColor: '#f8f9fa', 
                    borderRadius: '6px',
                    fontSize: '0.875rem',
                    color: '#666'
                  }}>
                    <strong>選択された位置:</strong><br />
                    緯度: {selectedLocation.lat.toFixed(6)}<br />
                    経度: {selectedLocation.lng.toFixed(6)}
                  </div>
                )}
                
                <small style={{ color: '#666', fontSize: '12px', display: 'block', marginTop: '0.5rem' }}>
                  または、右側のマップ上をクリックして位置を選択してください
                </small>
              </div>
            </div>

            {/* 右側: マップ */}
            <div style={{ flex: 1, height: '400px' }}>
              <div style={{ 
                marginBottom: '0.5rem', 
                fontSize: '0.875rem', 
                color: '#666',
                textAlign: 'center'
              }}>
                📍 マップ上をクリックして位置を選択
              </div>
              <MapContainer
                center={[35.6762, 139.6503]}
                zoom={13}
                style={{ height: '100%', width: '100%', borderRadius: '8px', border: '1px solid #e0e0e0' }}
              >
                <TileLayer
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                />
                <LocationPicker
                  onLocationSelect={handleLocationSelect}
                  selectedLocation={selectedLocation}
                  centerLocation={centerLocation}
                />
              </MapContainer>
            </div>
          </div>
          
          <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
            <button
              type="submit"
              className="button"
              disabled={isSubmitting || !selectedLocation}
              style={{ flex: 1 }}
            >
              {isSubmitting ? '投稿中...' : '依頼を投稿'}
            </button>
            <button
              type="button"
              className="button secondary"
              onClick={handleClose}
              style={{ flex: 1 }}
            >
              キャンセル
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default RequestModal;
