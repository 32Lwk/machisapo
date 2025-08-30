import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import { Request, User } from '../types';
import { requestApi, userApi } from '../api';

interface AdminMapProps {
  selectedRequest: Request | null;
  onRequestSelect: (request: Request) => void;
}

const AdminMap: React.FC<AdminMapProps> = ({ selectedRequest, onRequestSelect }) => {
  const [requests, setRequests] = useState<Request[]>([]);
  const [users, setUsers] = useState<User[]>([]);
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
          requestApi.getAllRequests(),
          userApi.getAllUsers()
        ]);
        setRequests(requestsData);
        setUsers(usersData);
      } catch (error) {
        console.error('データの取得に失敗しました:', error);
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 10000); // 10秒ごとに更新
    return () => clearInterval(interval);
  }, []);

  const getMarkerColor = (request: Request) => {
    switch (request.status) {
      case 'open': return '#007bff'; // 青色（募集中）
      case 'accepted': return '#dc3545'; // 赤色（受注済み）
      case 'completed': return '#6c757d'; // グレー（完了）
      default: return '#6c757d';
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

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('ja-JP');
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
      
             {/* 現在地マーカー */}
       <Marker
         position={currentLocation}
         icon={L.divIcon({
           className: 'current-location-marker',
           html: `<div style="
             width: 24px;
             height: 24px;
             background-color: #ff6b6b;
             border: 3px solid white;
             border-radius: 50%;
             box-shadow: 0 2px 8px rgba(0,0,0,0.3);
             display: flex;
             align-items: center;
             justify-content: center;
             font-size: 12px;
             color: white;
             font-weight: bold;
           ">📍</div>`,
           iconSize: [24, 24],
           iconAnchor: [12, 12],
         })}
       >
         <Popup>
           <div style={{ textAlign: 'center' }}>
             <strong>現在地</strong>
           </div>
         </Popup>
       </Marker>

       {requests.map(request => (
         <Marker
           key={request.id}
           position={[request.location.lat, request.location.lng]}
           icon={L.divIcon({
             className: 'custom-marker',
             html: `<div style="
               width: 20px;
               height: 20px;
               background-color: ${getMarkerColor(request)};
               border: 2px solid white;
               border-radius: 50%;
               box-shadow: 0 2px 4px rgba(0,0,0,0.3);
               cursor: pointer;
             "></div>`,
             iconSize: [20, 20],
             iconAnchor: [10, 10],
           })}
           eventHandlers={{
             click: () => onRequestSelect(request),
           }}
         >
          <Popup>
            <div style={{ minWidth: '200px' }}>
              <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1rem' }}>
                {request.title}
              </h3>
              <p style={{ margin: '0 0 0.5rem 0', fontSize: '0.875rem', color: '#666' }}>
                {request.description}
              </p>
              <div style={{ fontSize: '0.75rem', color: '#888' }}>
                <p style={{ margin: '0.25rem 0' }}>
                  <strong>報酬:</strong> {request.points}ポイント
                </p>
                <p style={{ margin: '0.25rem 0' }}>
                  <strong>投稿者:</strong> {users.find(u => u.id === request.requesterId)?.name || '不明'}
                </p>
                <p style={{ margin: '0.25rem 0' }}>
                  <strong>距離:</strong> {formatDistance(calculateDistance(
                    currentLocation[0], currentLocation[1],
                    request.location.lat, request.location.lng
                  ))}
                </p>
                {request.accepterId && (
                  <p style={{ margin: '0.25rem 0' }}>
                    <strong>受注者:</strong> {users.find(u => u.id === request.accepterId)?.name || '不明'}
                  </p>
                )}
                <p style={{ margin: '0.25rem 0' }}>
                  <strong>ステータス:</strong> {getStatusText(request.status)}
                </p>
                <p style={{ margin: '0.25rem 0' }}>
                  <strong>投稿:</strong> {formatDate(request.createdAt)}
                </p>
              </div>
              <button
                onClick={() => onRequestSelect(request)}
                style={{
                  marginTop: '0.5rem',
                  padding: '0.25rem 0.5rem',
                  fontSize: '0.75rem',
                  backgroundColor: '#667eea',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer'
                }}
              >
                詳細を見る
              </button>
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
};

export default AdminMap;
