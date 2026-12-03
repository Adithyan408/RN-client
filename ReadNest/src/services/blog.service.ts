import { api } from './api';
import type { ApiActionResponse } from '../types/api.types';
import type {
  BlogComment,
  BlogInsights,
  BlogItem,
  BlogNotification,
} from '../types/blog.types';
import type { User } from '../types/user.types';

export interface BlogListResponse {
  success: boolean;
  user: User | null;
  cartCount: number;
  blogs: BlogItem[];
  baseUrl?: string;
}

export interface BlogDetailsResponse {
  success: boolean;
  user: User | null;
  cartCount: number;
  blog: BlogItem;
  likeCount: number;
  userLiked: boolean;
  comments: BlogComment[];
  blogUrl?: string;
}

export interface BlogInsightsResponse extends BlogInsights {
  success: boolean;
  user: User | null;
}

export const blogService = {
  getBlogs: async (): Promise<BlogListResponse> => {
    const { data } = await api.get<BlogListResponse>('/blog');
    return data;
  },

  searchBlogs: async (q: string): Promise<{ blogs: BlogItem[] }> => {
    const { data } = await api.get('/blog/search', { params: { q } });
    return data;
  },

  getSingleBlog: async (id: string): Promise<BlogDetailsResponse> => {
    const { data } = await api.get<BlogDetailsResponse>(`/blogs/${id}`);
    return data;
  },

  createBlog: async (payload: { title: string; content: string }): Promise<ApiActionResponse> => {
    const { data } = await api.post<ApiActionResponse>('/blog/addBlog', payload);
    return data;
  },

  editBlog: async (
    id: string,
    payload: { title: string; content: string },
  ): Promise<ApiActionResponse> => {
    const { data } = await api.put<ApiActionResponse>(`/blog/edit/${id}`, payload);
    return data;
  },

  deleteBlog: async (id: string): Promise<ApiActionResponse> => {
    const { data } = await api.delete<ApiActionResponse>(`/blog/delete/${id}`);
    return data;
  },

  toggleLike: async (blogId: string): Promise<{ liked: boolean; success?: boolean }> => {
    const { data } = await api.post('/blog/like', { blogId });
    return data;
  },

  toggleSave: async (blogId: string): Promise<{ success: boolean; saved?: boolean }> => {
    const { data } = await api.post('/blogs/save', { blogId });
    return data;
  },

  addComment: async (
    blogId: string,
    comment: string,
  ): Promise<{ success: boolean; comment?: BlogComment }> => {
    const { data } = await api.post('/blog/comment', { blogId, comment });
    return data;
  },

  editComment: async (id: string, comment: string): Promise<ApiActionResponse> => {
    const { data } = await api.put<ApiActionResponse>(`/blog/comment/${id}`, { comment });
    return data;
  },

  deleteComment: async (id: string): Promise<ApiActionResponse> => {
    const { data } = await api.delete<ApiActionResponse>(`/blog/comment/${id}`);
    return data;
  },

  getSavedBlogs: async (): Promise<BlogListResponse> => {
    const { data } = await api.get<BlogListResponse>('/blog/library');
    return data;
  },

  getMyStories: async (): Promise<BlogListResponse> => {
    const { data } = await api.get<BlogListResponse>('/blog/stories');
    return data;
  },

  getInsights: async (): Promise<BlogInsightsResponse> => {
    const { data } = await api.get<BlogInsightsResponse>('/insights');
    return data;
  },

  getNotifications: async (): Promise<BlogNotification[]> => {
    const { data } = await api.get<BlogNotification[]>('/notifications');
    return Array.isArray(data) ? data : [];
  },

  getUnreadCount: async (): Promise<{ count: number }> => {
    const { data } = await api.get<{ count: number }>('/notifications/unread-count');
    return data;
  },

  markAllNotificationsRead: async (): Promise<{ success: boolean }> => {
    const { data } = await api.post<{ success: boolean }>('/notifications/mark-all-read');
    return data;
  },
};
