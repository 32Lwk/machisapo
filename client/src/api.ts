import axios from 'axios';
import { User, Request, PointTransaction, Stats } from './types';

const API_BASE_URL = '/api';

// ユーザー関連API
export const userApi = {
  getUsers: async (): Promise<User[]> => {
    const response = await axios.get(`${API_BASE_URL}/users`);
    return response.data;
  },

  getAllUsers: async (): Promise<User[]> => {
    const response = await axios.get(`${API_BASE_URL}/users`);
    return response.data;
  },

  createUser: async (userData: { name: string; email: string }): Promise<User> => {
    const response = await axios.post(`${API_BASE_URL}/users`, userData);
    return response.data;
  },

  updateUser: async (userId: string, userData: Partial<User>): Promise<User> => {
    const response = await axios.put(`${API_BASE_URL}/users/${userId}`, userData);
    return response.data;
  },

  getPointTransactions: async (): Promise<PointTransaction[]> => {
    const response = await axios.get(`${API_BASE_URL}/transactions`);
    return response.data;
  }
};

// 依頼関連API
export const requestApi = {
  getRequests: async (): Promise<Request[]> => {
    const response = await axios.get(`${API_BASE_URL}/requests`);
    return response.data;
  },

  getAllRequests: async (): Promise<Request[]> => {
    const response = await axios.get(`${API_BASE_URL}/requests`);
    return response.data;
  },

  createRequest: async (requestData: {
    title: string;
    description: string;
    points: number;
    location: { lat: number; lng: number };
    requesterId: string;
    tags?: string[];
  }): Promise<Request> => {
    const response = await axios.post(`${API_BASE_URL}/requests`, requestData);
    return response.data;
  },

  acceptRequest: async (requestId: string, helperId: string): Promise<Request> => {
    const response = await axios.put(`${API_BASE_URL}/requests/${requestId}/accept`, { helperId });
    return response.data;
  },

  completeRequest: async (requestId: string): Promise<Request> => {
    const response = await axios.put(`${API_BASE_URL}/requests/${requestId}/complete`);
    return response.data;
  },

  updateRequest: async (requestId: string, requestData: Partial<Request>): Promise<Request> => {
    const response = await axios.put(`${API_BASE_URL}/requests/${requestId}`, requestData);
    return response.data;
  },

  cancelRequest: async (requestId: string): Promise<{ message: string }> => {
    const response = await axios.put(`${API_BASE_URL}/requests/${requestId}/cancel`);
    return response.data;
  },

  generateTags: async (title: string, description: string): Promise<{ tags: string[] }> => {
    const response = await axios.post(`${API_BASE_URL}/generate-tags`, { title, description });
    return response.data;
  }
};

// 統計関連API
export const statsApi = {
  getStats: async (): Promise<Stats> => {
    const response = await axios.get(`${API_BASE_URL}/stats`);
    return response.data;
  }
};
