import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import userApi from "../api/userApi";

const getCartItems = (data) => {
  const items = Array.isArray(data) ? data : data?.items;
  if (!Array.isArray(items)) {
    throw new Error("Invalid cart response from server");
  }
  return items;
};

// Fetch authenticated user's cart
export const fetchUserCart = createAsyncThunk(
  "cart/fetchUserCart",
  async (userId) => {
    const response = await userApi.get(`/cart/${userId}`);
    return getCartItems(response.data);
  }
);

// Add product to authenticated user's cart
export const addToUserCartServer = createAsyncThunk(
  "cart/addToUserCartServer",
  async ({ userId, item }) => {
    console.log("Ite, ro store at back ", item)
    const response = await userApi.post(`/cart/${userId}/add`,{ item });
    return getCartItems(response.data);
  }
);

// Merge guest cart after login
export const mergeGuestCartServer = createAsyncThunk(
  "cart/mergeGuestCartServer",
  async ({ userId, guestItems }) => {
    const response = await userApi.post(`/cart/${userId}/merge`,{ items: guestItems });
    console.log("response ", response)
    return getCartItems(response.data);
  }
);

// Update quantity
export const updateCartQuantityServer = createAsyncThunk(
  "cart/updateCartQuantityServer",
  async ({ userId, productId, quantity }) => {
    const response = await userApi.post(`/cart/${userId}/update-quantity`,{ productId, quantity });
    return getCartItems(response.data);
  }
);

// Remove product
export const removeFromUserCartServer = createAsyncThunk(
  "cart/removeFromUserCartServer",
  async ({ userId, productId }) => {
    const response = await userApi.post(`/cart/${userId}/remove`, { productId });
    return getCartItems(response.data);
  }
);

// Safely load guest cart
const getGuestCart = () => {
  try {
    const items = JSON.parse( localStorage.getItem("guest_cart") || "[]");
    return Array.isArray(items) ? items : [];
  } catch {
    return [];
  }
};

const initialState = {
  items: getGuestCart(),
  status: "idle",
  loading: false,
  error: null,
  userId: null
};

const cartSlice = createSlice({
  name: "cart",
  initialState,
    reducers: {
      addToGuestCart: (state, action) => {
        const existingItem = state.items.find(
          item => item.productId === action.payload.productId && item.color === action.payload.color
        );

        if (existingItem) {
          existingItem.quantity += action.payload.quantity || 1;
        } else {
          state.items.push(action.payload);
        }

        localStorage.setItem("guest_cart", JSON.stringify(state.items));
      },

      updateGuestQuantity: (state, action) => {
        const { productId, quantity, color } = action.payload;
        const item = state.items.find( i => i.productId === productId && i.color === color);
        if (item && quantity > 0) {
          item.quantity = quantity;
        }

        localStorage.setItem("guest_cart", JSON.stringify(state.items));
      },

      removeFromGuestCart: (state, action) => {
        const { sku } = action.payload;
        state.items = state.items.filter( item => item.sku?.trim() !== sku?.trim() );
        localStorage.setItem("guest_cart", JSON.stringify(state.items));
      },

      clearGuestCart: (state) => {
        state.items = [];
        localStorage.removeItem("guest_cart");
      },

      resetUserCart: (state) => {
        state.items = [];
        state.status = "idle";
        state.loading = false;
        state.error = null;
        state.userId = null;
      },

      clearUserCart: (state) => {
        state.items = [];
        state.loading = false;
        state.error = null;
        state.status = "succeeded";
        localStorage.removeItem("guest_cart");
      }
    },

    extraReducers: (builder) => {
      builder
        // FETCH CART
        .addCase(fetchUserCart.pending, (state, action) => {
          state.loading = true;
          state.status = "loading";
          state.error = null;
        })
        .addCase(fetchUserCart.fulfilled, (state, action) => {
          state.items = action.payload;
          state.status = "succeeded";
          state.loading = false;
          state.userId = action.meta.arg;
        })
        .addCase(fetchUserCart.rejected, (state, action) => {
          state.loading = false;
          state.status = "failed";
          state.error = action.error.message;
        })

        // ADD CART
        .addCase(addToUserCartServer.fulfilled, (state, action) => {
          state.items = action.payload;
        })

        // MERGE GUEST CART
        .addCase(mergeGuestCartServer.pending, (state, action) => {
          state.loading = true;
          state.status = "loading";
          state.error = null;
          state.userId = action.meta.arg.userId;
        })
        .addCase(mergeGuestCartServer.fulfilled, (state, action) => {
          state.items = action.payload;
          state.status = "succeeded";
          state.loading = false;
          state.userId = action.meta.arg.userId;

          localStorage.removeItem("guest_cart");
        })
        .addCase(mergeGuestCartServer.rejected, (state, action) => {
          state.loading = false;
          state.status = "failed";
          state.error = action.error.message;
        })

        // UPDATE QUANTITY
        .addCase(updateCartQuantityServer.fulfilled, (state, action) => {
          state.items = action.payload;
          localStorage.setItem("bagify_cart_updated", Date.now().toString());
        })

        // REMOVE PRODUCT
        .addCase(removeFromUserCartServer.fulfilled, (state, action) => {
          state.items = action.payload;
        });
    }
});

export const {
  addToGuestCart,
  clearGuestCart,
  removeFromGuestCart,
  updateGuestQuantity,
  resetUserCart,
  clearUserCart
} = cartSlice.actions;

export default cartSlice.reducer;
