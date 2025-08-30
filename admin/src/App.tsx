import React, { useState } from 'react';
import AdminMap from './components/AdminMap';
import AdminDashboard from './components/AdminDashboard';
import { Request } from './types';

const App: React.FC = () => {
  const [selectedRequest, setSelectedRequest] = useState<Request | null>(null);

  const handleRequestSelect = (request: Request) => {
    setSelectedRequest(request);
  };

  return (
    <div className="app">
      <div className="header">
        <h1>まちサポ - 管理者ダッシュボード</h1>
      </div>

      <div className="main-content">
        <div className="map-container">
          <AdminMap
            selectedRequest={selectedRequest}
            onRequestSelect={handleRequestSelect}
          />
        </div>

        <div className="sidebar">
          <AdminDashboard onRequestSelect={handleRequestSelect} />
        </div>
      </div>
    </div>
  );
};

export default App;
