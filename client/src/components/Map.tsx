import React, { useEffect, useState, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Request, User, MapMarker } from '../types';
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

// 依頼の主要タグの色を取得する関数
const getRequestPrimaryColor = (request: Request): string => {
  if (request.tags && request.tags.length > 0) {
    return getTagColor(request.tags[0]);
  }
  return TAG_COLORS.default;
};

// 依頼の状態に基づく色を取得する関数
const getRequestStatusColor = (request: Request, currentUser: User | null): string => {
  if (!currentUser) return '#007bff'; // デフォルト：青色
  
  if (request.requesterId === currentUser.id) {
    if (request.status === 'open') {
      return '#28a745'; // 緑色（自分の募集中依頼）
    } else if (request.status === 'accepted') {
      return '#dc3545'; // 赤色（受注中）
    } else if (request.status === 'completed') {
      return '#6c757d'; // 灰色（完了）
    }
  } else if (request.accepterId === currentUser.id) {
    if (request.status === 'accepted') {
      return '#dc3545'; // 赤色（受注中）
    } else if (request.status === 'completed') {
      return '#6c757d'; // 灰色（完了）
    }
  } else if (request.status === 'open') {
    return '#007bff'; // 青色（他の人の募集中依頼）
  }
  
  return '#007bff'; // デフォルト：青色
};

// カスタムアイコンの作成
const createCustomIcon = (color: string) => {
  return L.divIcon({
    className: 'custom-marker',
    html: `<div style="
      width: 20px;
      height: 20px;
      background-color: ${color};
      border: 2px solid white;
      border-radius: 50%;
      box-shadow: 0 2px 4px rgba(0,0,0,0.3);
    "></div>`,
    iconSize: [20, 20],
    iconAnchor: [10, 10],
  });
};

// 募集中依頼用の吹き出しアイコン作成
const createBubbleIcon = (request: Request, distance: string, currentUser: User | null) => {
  const statusColor = getRequestStatusColor(request, currentUser);
  const tagColor = getRequestPrimaryColor(request);
  return L.divIcon({
    className: 'bubble-marker',
    html: `
      <div style="
        position: relative;
        display: flex;
        align-items: center;
      ">
        <!-- 点のマーカー -->
        <div style="
          width: 24px;
          height: 24px;
          background-color: ${statusColor};
          border: 3px solid white;
          border-radius: 50%;
          box-shadow: 0 3px 8px rgba(0,0,0,0.3);
          z-index: 2;
        "></div>
        
        <!-- 吹き出し -->
        <div style="
          background: ${tagColor};
          color: white;
          padding: 12px 20px;
          border-radius: 20px;
          font-size: 14px;
          font-weight: 500;
          white-space: nowrap;
          box-shadow: 0 3px 12px rgba(0,0,0,0.3);
          border: 3px solid white;
          max-width: 280px;
          overflow: hidden;
          text-overflow: ellipsis;
          margin-left: 12px;
          position: relative;
        ">
          <!-- 吹き出しの矢印 -->
          <div style="
            position: absolute;
            left: -8px;
            top: 50%;
            transform: translateY(-50%);
            width: 0;
            height: 0;
            border-top: 8px solid transparent;
            border-bottom: 8px solid transparent;
            border-right: 8px solid ${tagColor};
          "></div>
          
          <div style="font-weight: bold; margin-bottom: 3px; font-size: 13px;">${request.title}</div>
          <div style="font-size: 12px; opacity: 0.9;">${distance}</div>
        </div>
      </div>
    `,
    iconSize: [360, 50],
    iconAnchor: [16, 25], // 点の中心にアンカーを設定
  });
};

// 現在地に戻るボタンコンポーネント
const CenterOnLocationButton: React.FC<{ currentLocation: [number, number] }> = ({ currentLocation }) => {
  const map = useMap();

  const centerOnLocation = () => {
    map.setView(currentLocation, 18); // 最大倍率に変更
  };

  return (
    <div
      style={{
        position: 'absolute',
        top: '70px',
        right: '10px',
        zIndex: 1000,
      }}
    >
      <button
        onClick={centerOnLocation}
        style={{
          background: 'white',
          border: '2px solid #ccc',
          borderRadius: '8px',
          padding: '8px 12px',
          cursor: 'pointer',
          boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
          display: 'flex',
          alignItems: 'center',
          gap: '4px',
          fontSize: '12px',
          fontWeight: '500',
          transition: 'all 0.2s'
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.backgroundColor = '#f8f9fa';
          e.currentTarget.style.borderColor = '#667eea';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.backgroundColor = 'white';
          e.currentTarget.style.borderColor = '#ccc';
        }}
      >
        <span>📍</span>
        現在地
      </button>
    </div>
  );
};

interface MapProps {
  currentUser: User | null;
  onRequestSelect: (request: Request) => void;
  onAcceptRequest: (requestId: string) => void;
}

const MapComponent: React.FC<MapProps> = ({ currentUser, onRequestSelect, onAcceptRequest }) => {
  const [requests, setRequests] = useState<Request[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [markers, setMarkers] = useState<MapMarker[]>([]);
  const [currentLocation, setCurrentLocation] = useState<[number, number]>([35.6762, 139.6503]);
  const [isLocationLoaded, setIsLocationLoaded] = useState(false);

  // 現在地を取得
  useEffect(() => {
    const getCurrentLocation = () => {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            const { latitude, longitude } = position.coords;
            setCurrentLocation([latitude, longitude]);
            setIsLocationLoaded(true);
          },
          (error) => {
            console.error('位置情報の取得に失敗しました:', error);
            setIsLocationLoaded(true);
          }
        );
      } else {
        console.log('位置情報がサポートされていません');
        setIsLocationLoaded(true);
      }
    };

    getCurrentLocation();
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [requestsData, usersData] = await Promise.all([
          requestApi.getRequests(),
          import('../api').then(api => api.userApi.getUsers())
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

  useEffect(() => {
    const newMarkers: MapMarker[] = requests
      .filter(request => {
        // 完了した依頼と受注した依頼は受注者以外には見えない
        if (request.status === 'completed' || request.status === 'accepted') {
          return currentUser && request.accepterId === currentUser.id;
        }
        return true; // 募集中の依頼は全員に見える
      })
      .map(request => {
        let color: string = '#007bff'; // デフォルト：青色（募集中）
        
        if (currentUser) {
          if (request.requesterId === currentUser.id) {
            if (request.status === 'open') {
              color = '#28a745'; // 緑色（自分の募集中依頼）
            } else if (request.status === 'accepted') {
              color = '#dc3545'; // 赤色（受注中）
            } else if (request.status === 'completed') {
              color = '#6c757d'; // 灰色（完了）
            }
          } else if (request.accepterId === currentUser.id) {
            if (request.status === 'accepted') {
              color = '#dc3545'; // 赤色（受注中）
            } else if (request.status === 'completed') {
              color = '#6c757d'; // 灰色（完了）
            }
          } else if (request.status === 'open') {
            color = '#007bff'; // 青色（他の人の募集中依頼）
          }
        }
        
        return {
          id: request.id,
          position: [request.location.lat, request.location.lng],
          color,
          request
        };
      });
    
    setMarkers(newMarkers);
  }, [requests, currentUser]);

  const getUserName = (userId: string) => {
    const user = users.find(u => u.id === userId);
    return user ? user.name : '不明なユーザー';
  };

  // 距離計算関数（ハバーサイン公式）
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371; // 地球の半径（km）
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    const distance = R * c;
    return distance;
  };

  const formatDistance = (distance: number): string => {
    if (distance < 1) {
      return `${Math.round(distance * 1000)}m`;
    } else {
      return `${distance.toFixed(1)}km`;
    }
  };

  const handleAcceptRequest = async (requestId: string) => {
    if (!currentUser) return;
    
    try {
      await requestApi.acceptRequest(requestId, currentUser.id);
      onAcceptRequest(requestId);
    } catch (error) {
      console.error('依頼の受注に失敗しました:', error);
    }
  };

  return (
    <MapContainer
      center={currentLocation}
      zoom={13}
      style={{ height: '100%', width: '100%' }}
      key={isLocationLoaded ? 'loaded' : 'loading'}
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      />
      
      {/* 現在地に戻るボタン */}
      <CenterOnLocationButton currentLocation={currentLocation} />
      
             {/* 現在地マーカー */}
       <Marker
         position={currentLocation}
         icon={L.divIcon({
           className: 'current-location-marker',
           html: `<div style="
             width: 20px;
             height: 20px;
             background-color: #ff6b6b;
             border: 2px solid white;
             border-radius: 50%;
             box-shadow: 0 2px 8px rgba(0,0,0,0.3);
             display: flex;
             align-items: center;
             justify-content: center;
             font-size: 14px;
             color: white;
           ">📍</div>`,
           iconSize: [20, 20],
           iconAnchor: [10, 10],
         })}
       >
         <Popup>
           <div style={{ textAlign: 'center' }}>
             <strong>現在地</strong>
           </div>
         </Popup>
       </Marker>

      {markers.map(marker => {
        const distance = formatDistance(calculateDistance(
          currentLocation[0], currentLocation[1],
          marker.request.location.lat, marker.request.location.lng
        ));

        // 募集中の依頼で、自分の依頼以外は吹き出しデザイン
        if (marker.request.status === 'open' && 
            currentUser && 
            marker.request.requesterId !== currentUser.id) {
          return (
            <Marker
              key={marker.id}
              position={marker.position}
              icon={createBubbleIcon(marker.request, distance, currentUser)}
            >
              <Popup>
                <div style={{ minWidth: '200px' }}>
                  <h3 style={{ margin: '0 0 8px 0', fontSize: '16px' }}>
                    {marker.request.title}
                  </h3>
                  <p style={{ margin: '0 0 8px 0', fontSize: '14px', color: '#666' }}>
                    {marker.request.description}
                  </p>
                  <p style={{ margin: '0 0 8px 0', fontSize: '14px' }}>
                    <strong>報酬:</strong> {marker.request.points}ポイント
                  </p>
                  <p style={{ margin: '0 0 8px 0', fontSize: '14px' }}>
                    <strong>依頼者:</strong> {getUserName(marker.request.requesterId)}
                  </p>
                  <p style={{ margin: '0 0 8px 0', fontSize: '14px' }}>
                    <strong>距離:</strong> {distance}
                  </p>
                  <p style={{ margin: '0 0 8px 0', fontSize: '12px', color: '#999' }}>
                    ステータス: 募集中
                  </p>
                  
                  {marker.request.tags && marker.request.tags.length > 0 && (
                    <div style={{ margin: '0 0 8px 0' }}>
                      <p style={{ margin: '0 0 4px 0', fontSize: '12px', color: '#999' }}>
                        <strong>タグ:</strong>
                      </p>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem' }}>
                        {marker.request.tags.map((tag, index) => (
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
                  
                  <button
                    onClick={() => handleAcceptRequest(marker.request.id)}
                    style={{
                      background: '#667eea',
                      color: 'white',
                      border: 'none',
                      padding: '8px 16px',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      fontSize: '12px',
                      width: '100%'
                    }}
                  >
                    受注する
                  </button>
                </div>
              </Popup>
            </Marker>
          );
        }

        // その他の依頼は通常のポップアップ
        return (
          <Marker
            key={marker.id}
            position={marker.position}
            icon={createCustomIcon(marker.color)}
            eventHandlers={{
              click: () => onRequestSelect(marker.request)
            }}
          >
            <Popup>
              <div style={{ minWidth: '200px' }}>
                <h3 style={{ margin: '0 0 8px 0', fontSize: '16px' }}>
                  {marker.request.title}
                </h3>
                <p style={{ margin: '0 0 8px 0', fontSize: '14px', color: '#666' }}>
                  {marker.request.description}
                </p>
                <p style={{ margin: '0 0 8px 0', fontSize: '14px' }}>
                  <strong>報酬:</strong> {marker.request.points}ポイント
                </p>
                <p style={{ margin: '0 0 8px 0', fontSize: '14px' }}>
                  <strong>依頼者:</strong> {getUserName(marker.request.requesterId)}
                </p>
                <p style={{ margin: '0 0 8px 0', fontSize: '14px' }}>
                  <strong>距離:</strong> {distance}
                </p>
                <p style={{ margin: '0 0 8px 0', fontSize: '12px', color: '#999' }}>
                  ステータス: {
                    marker.request.status === 'open' ? '募集中' :
                    marker.request.status === 'accepted' ? '受注済み' : '完了'
                  }
                </p>
                
                {marker.request.tags && marker.request.tags.length > 0 && (
                  <div style={{ margin: '0 0 8px 0' }}>
                    <p style={{ margin: '0 0 4px 0', fontSize: '12px', color: '#999' }}>
                      <strong>タグ:</strong>
                    </p>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem' }}>
                      {marker.request.tags.map((tag, index) => (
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
                
                {marker.request.status === 'open' && currentUser && 
                  marker.request.requesterId !== currentUser.id && (
                    <button
                      onClick={() => handleAcceptRequest(marker.request.id)}
                      style={{
                        background: '#667eea',
                        color: 'white',
                        border: 'none',
                        padding: '8px 16px',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        fontSize: '12px'
                      }}
                    >
                      受注する
                    </button>
                  )}
                  
                  {currentUser && marker.request.requesterId === currentUser.id && (
                    <button
                      onClick={() => onRequestSelect(marker.request)}
                      style={{
                        background: '#28a745',
                        color: 'white',
                        border: 'none',
                        padding: '8px 16px',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        fontSize: '12px',
                        marginTop: '4px'
                      }}
                    >
                      編集する
                    </button>
                  )}
              </div>
            </Popup>
          </Marker>
        );
      })}
    </MapContainer>
  );
};

export default MapComponent;
