export interface BlogAuthor {
  _id: string;
  name: string;
  email?: string;
  profileImage?: string | null;
}

export interface BlogItem {
  _id: string;
  title: string;
  content?: string;
  author?: BlogAuthor;
  createdAt: string;
  isBlocked?: boolean;
  userLiked?: boolean;
  likeCount?: number;
  commentCount?: number;
  isSaved?: boolean;
}

export interface BlogComment {
  _id: string;
  comment: string;
  createdAt?: string;
  user?: {
    _id: string;
    name: string;
  };
}

export interface BlogNotification {
  _id: string;
  message?: string;
  type?: string;
  isRead?: boolean;
  blogId?: string;
  createdAt: string;
  sender?: {
    name?: string;
  };
}

export interface BlogInsights {
  likes: number;
  comments: number;
  posts: number;
  interactions: number;
}
