import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { Request } from '../types';
import { requestApi } from '../api';

interface RequestEditModalProps {
  request: Request;
  onClose: () => void;
  onUpdate: (request: Request) => void;
}

// 位置選択用のマーカーコンポーネント
const LocationPicker: React.FC<{
  selectedLocation: { lat: number; lng: number } | null;
  onLocationSelect: (location: { lat: number; lng: number }) => void;
}> = ({ selectedLocation, onLocationSelect }) => {
  const map = useMapEvents({
    click: (e) => {
      onLocationSelect({ lat: e.latlng.lat, lng: e.latlng.lng });
    },
  });

  return selectedLocation ? (
    <Marker
      position={[selectedLocation.lat, selectedLocation.lng]}
      icon={L.divIcon({
        className: 'location-picker-marker',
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

const RequestEditModal: React.FC<RequestEditModalProps> = ({
  request,
  onClose,
  onUpdate
}) => {
  const [editedRequest, setEditedRequest] = useState<Request>(request);
  const [selectedLocation, setSelectedLocation] = useState<{ lat: number; lng: number } | null>(
    request.location
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [newTag, setNewTag] = useState('');
  const [isGeneratingTags, setIsGeneratingTags] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedLocation) {
      alert('位置を選択してください');
      return;
    }

    setIsSubmitting(true);
    
    try {
      const updatedRequest = {
        ...editedRequest,
        location: selectedLocation
      };
      
      await requestApi.updateRequest(request.id, updatedRequest);
      await onUpdate(updatedRequest);
      onClose();
    } catch (error) {
      console.error('依頼の更新に失敗しました:', error);
      alert('依頼の更新に失敗しました');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setSelectedLocation({ lat: latitude, lng: longitude });
        },
        (error) => {
          console.error('位置情報の取得に失敗しました:', error);
          alert('現在地の取得に失敗しました');
        }
      );
    } else {
      alert('位置情報がサポートされていません');
    }
  };

  const addTag = () => {
    if (newTag.trim() && !editedRequest.tags?.includes(newTag.trim())) {
      setEditedRequest(prev => ({
        ...prev,
        tags: [...(prev.tags || []), newTag.trim()]
      }));
      setNewTag('');
    }
  };

  const removeTag = (tagToRemove: string) => {
    setEditedRequest(prev => ({
      ...prev,
      tags: prev.tags?.filter(tag => tag !== tagToRemove) || []
    }));
  };

  const generateTags = async () => {
    if (!editedRequest.title.trim() || !editedRequest.description.trim()) {
      alert('タイトルと詳細を入力してからタグを自動生成してください');
      return;
    }

    setIsGeneratingTags(true);
    try {
      const response = await requestApi.generateTags(editedRequest.title, editedRequest.description);
      setEditedRequest(prev => ({
        ...prev,
        tags: [...(prev.tags || []), ...response.tags.filter(tag => !prev.tags?.includes(tag))]
      }));
    } catch (error) {
      console.error('タグの自動生成に失敗しました:', error);
      alert('タグの自動生成に失敗しました');
    } finally {
      setIsGeneratingTags(false);
    }
  };

  return (
    <div className="modal">
      <div className="modal-content" style={{ maxWidth: '900px', width: '95%' }}>
        <div className="modal-header">
          <h2>依頼を編集</h2>
          <button className="close-button" onClick={onClose}>×</button>
        </div>

        <form onSubmit={handleSubmit}>
          <div style={{ display: 'flex', gap: '2rem' }}>
            {/* 左側: フォーム */}
            <div style={{ flex: 1 }}>
              <div className="form-group">
                <label>タイトル</label>
                <input
                  type="text"
                  value={editedRequest.title}
                  onChange={(e) => setEditedRequest(prev => ({ ...prev, title: e.target.value }))}
                  required
                />
              </div>

              <div className="form-group">
                <label>詳細</label>
                <textarea
                  value={editedRequest.description}
                  onChange={(e) => setEditedRequest(prev => ({ ...prev, description: e.target.value }))}
                  required
                />
              </div>

              <div className="form-group">
                <label>報酬ポイント</label>
                <input
                  type="number"
                  min="1"
                  value={editedRequest.points}
                  onChange={(e) => setEditedRequest(prev => ({ ...prev, points: Number(e.target.value) }))}
                  required
                />
              </div>

              {/* タグ編集セクション */}
              <div className="form-group">
                <label>タグ</label>
                <div style={{ marginBottom: '0.5rem' }}>
                  <button
                    type="button"
                    onClick={generateTags}
                    className="button secondary"
                    disabled={isGeneratingTags}
                    style={{ marginRight: '0.5rem' }}
                  >
                    {isGeneratingTags ? '生成中...' : 'AIで自動生成'}
                  </button>
                  <small style={{ color: '#666' }}>
                    タイトルと詳細から適切なタグを自動生成します
                  </small>
                </div>
                
                {/* タグ入力 */}
                <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
                  <input
                    type="text"
                    value={newTag}
                    onChange={(e) => setNewTag(e.target.value)}
                    placeholder="新しいタグを入力"
                    onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())}
                    style={{ flex: 1 }}
                  />
                  <button
                    type="button"
                    onClick={addTag}
                    className="button secondary"
                    disabled={!newTag.trim()}
                  >
                    追加
                  </button>
                </div>

                {/* タグ表示 */}
                {editedRequest.tags && editedRequest.tags.length > 0 && (
                  <div style={{ 
                    display: 'flex', 
                    flexWrap: 'wrap', 
                    gap: '0.5rem',
                    padding: '0.5rem',
                    background: '#f8f9fa',
                    border: '1px solid #e0e0e0',
                    borderRadius: '4px'
                  }}>
                    {editedRequest.tags.map((tag, index) => (
                      <span
                        key={index}
                        style={{
                          background: '#667eea',
                          color: 'white',
                          padding: '0.25rem 0.5rem',
                          borderRadius: '12px',
                          fontSize: '0.875rem',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.25rem'
                        }}
                      >
                        {tag}
                        <button
                          type="button"
                          onClick={() => removeTag(tag)}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: 'white',
                            cursor: 'pointer',
                            fontSize: '1rem',
                            padding: '0',
                            marginLeft: '0.25rem'
                          }}
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="form-group">
                <label>位置情報</label>
                <div style={{ marginBottom: '0.5rem' }}>
                  <button
                    type="button"
                    onClick={getCurrentLocation}
                    className="button secondary"
                    style={{ marginRight: '0.5rem' }}
                  >
                    現在地を取得
                  </button>
                  <small style={{ color: '#666' }}>
                    マップをクリックして位置を選択するか、現在地を取得してください
                  </small>
                </div>
                {selectedLocation && (
                  <div style={{ 
                    padding: '0.5rem', 
                    background: '#f8f9fa', 
                    border: '1px solid #e0e0e0', 
                    borderRadius: '4px',
                    fontSize: '0.875rem'
                  }}>
                    選択された位置: 緯度 {selectedLocation.lat.toFixed(6)}, 経度 {selectedLocation.lng.toFixed(6)}
                  </div>
                )}
              </div>
            </div>

            {/* 右側: マップ */}
            <div style={{ flex: 1 }}>
              <div style={{ height: '300px', border: '1px solid #e0e0e0', borderRadius: '8px', overflow: 'hidden' }}>
                <MapContainer
                  center={selectedLocation ? [selectedLocation.lat, selectedLocation.lng] : [35.6762, 139.6503]}
                  zoom={13}
                  style={{ height: '100%', width: '100%' }}
                >
                  <TileLayer
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  />
                  <LocationPicker
                    selectedLocation={selectedLocation}
                    onLocationSelect={setSelectedLocation}
                  />
                </MapContainer>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
            <button
              type="submit"
              className="button"
              disabled={isSubmitting || !selectedLocation}
              style={{ flex: 1 }}
            >
              {isSubmitting ? '更新中...' : '更新する'}
            </button>
            <button
              type="button"
              className="button secondary"
              onClick={onClose}
              style={{ flex: 1 }}
            >
              閉じる
            </button>
            {request.status === 'open' && (
              <button
                type="button"
                className="button"
                onClick={async () => {
                  if (window.confirm('この依頼をキャンセルしますか？この操作は取り消せません。')) {
                    try {
                      await requestApi.cancelRequest(request.id);
                      alert('依頼をキャンセルしました');
                      onClose();
                    } catch (error) {
                      console.error('依頼のキャンセルに失敗しました:', error);
                      alert('依頼のキャンセルに失敗しました');
                    }
                  }
                }}
                style={{ 
                  flex: 1, 
                  backgroundColor: '#dc3545',
                  border: 'none'
                }}
              >
                依頼をキャンセル
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};

export default RequestEditModal;
