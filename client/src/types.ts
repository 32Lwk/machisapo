export interface User {
  id: string;
  name: string;
  email?: string;
  points: number;
  isAdmin: boolean;
}

export interface Request {
  id: string;
  title: string;
  description: string;
  points: number;
  location: {
    lat: number;
    lng: number;
  };
  requesterId: string;
  accepterId?: string;
  status: 'open' | 'accepted' | 'completed';
  createdAt: string;
  acceptedAt?: string;
  completedAt?: string;
  tags?: string[];
}

export interface PointTransaction {
  id: string;
  userId: string;
  points: number;
  type: 'earn' | 'spend';
  description: string;
  createdAt: string;
}

export interface Stats {
  totalUsers: number;
  totalRequests: number;
  openRequests: number;
  acceptedRequests: number;
  completedRequests: number;
  totalPointsCirculated: number;
}

export interface MapMarker {
  id: string;
  position: [number, number];
  color: string;
  request: Request;
}
