import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { authService } from '../../services/auth.service';
import { productService } from '../../services/product.service';
import type { User } from '../../types/user.types';

export interface AuthState {
  user: User | null;
  authChecked: boolean;
  adminAuthenticated: boolean;
  adminAuthChecked: boolean;
  loading: boolean;
}

const initialState: AuthState = {
  user: null,
  authChecked: false,
  adminAuthenticated: false,
  adminAuthChecked: false,
  loading: false,
};

export const hydrateUserSession = createAsyncThunk<
  { user: User | null; cartCount: number },
  void
>('auth/hydrateUserSession', async () => {
  try {
    const data = await productService.getHomeProducts({ page: 1 });
    return {
      user: data.user ?? null,
      cartCount: data.cartCount ?? 0,
    };
  } catch {
    return { user: null, cartCount: 0 };
  }
});

export const logoutUser = createAsyncThunk<void, void>('auth/logoutUser', async () => {
  await authService.logout();
});

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setUser: (state, action: PayloadAction<User | null>) => {
      state.user = action.payload;
      state.authChecked = true;
    },
    clearUser: (state) => {
      state.user = null;
      state.authChecked = true;
    },
    setAdminAuthenticated: (state, action: PayloadAction<boolean>) => {
      state.adminAuthenticated = action.payload;
      state.adminAuthChecked = true;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(hydrateUserSession.pending, (state) => {
        state.loading = true;
      })
      .addCase(hydrateUserSession.fulfilled, (state, action) => {
        state.user = action.payload.user;
        state.authChecked = true;
        state.loading = false;
      })
      .addCase(hydrateUserSession.rejected, (state) => {
        state.user = null;
        state.authChecked = true;
        state.loading = false;
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.user = null;
        state.authChecked = true;
      });
  },
});

export const { setUser, clearUser, setAdminAuthenticated } = authSlice.actions;
export default authSlice.reducer;
