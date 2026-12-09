import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { hydrateUserSession, logoutUser } from '../auth/authSlice';

export interface CartState {
  cartCount: number;
}

const initialState: CartState = {
  cartCount: 0,
};

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    setCartCount: (state, action: PayloadAction<number>) => {
      state.cartCount = Math.max(0, action.payload);
    },
    incrementCartCount: (state, action: PayloadAction<number | undefined>) => {
      state.cartCount += action.payload ?? 1;
    },
    decrementCartCount: (state, action: PayloadAction<number | undefined>) => {
      state.cartCount = Math.max(0, state.cartCount - (action.payload ?? 1));
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(hydrateUserSession.fulfilled, (state, action) => {
        state.cartCount = action.payload.cartCount;
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.cartCount = 0;
      });
  },
});

export const { setCartCount, incrementCartCount, decrementCartCount } = cartSlice.actions;
export default cartSlice.reducer;
