import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { BreadcrumbItem } from '../../types/user.types';

export interface UiState {
  adminSidebarOpen: boolean;
  breadcrumbs: BreadcrumbItem[];
}

const initialState: UiState = {
  adminSidebarOpen: false,
  breadcrumbs: [],
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    toggleAdminSidebar: (state) => {
      state.adminSidebarOpen = !state.adminSidebarOpen;
    },
    setAdminSidebarOpen: (state, action: PayloadAction<boolean>) => {
      state.adminSidebarOpen = action.payload;
    },
    setBreadcrumbs: (state, action: PayloadAction<BreadcrumbItem[]>) => {
      state.breadcrumbs = action.payload;
    },
  },
});

export const { toggleAdminSidebar, setAdminSidebarOpen, setBreadcrumbs } = uiSlice.actions;
export default uiSlice.reducer;
