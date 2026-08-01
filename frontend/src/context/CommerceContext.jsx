import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import { useAuth } from "./AuthContext";
import {
  cartApi,
  wishlistApi,
  getGuestCart,
  addToGuestCart,
  updateGuestCartQty,
  removeFromGuestCart,
  clearGuestCart,
} from "../services/commerceService";

const CommerceContext = createContext(null);

export function CommerceProvider({ children }) {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [cart, setCart] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [loading, setLoading] = useState(true);

  const refreshCart = useCallback(async () => {
    if (!isAuthenticated) {
      setCart(getGuestCart());
      return;
    }
    try {
      const items = await cartApi.list();
      setCart(items);
    } catch {
      setCart([]);
    }
  }, [isAuthenticated]);

  const refreshWishlist = useCallback(async () => {
    if (!isAuthenticated) {
      setWishlist([]);
      return;
    }
    try {
      const items = await wishlistApi.list();
      setWishlist(items);
    } catch {
      setWishlist([]);
    }
  }, [isAuthenticated]);

  // Sync guest cart into DB on login
  useEffect(() => {
    if (authLoading) return;

    const boot = async () => {
      setLoading(true);
      if (isAuthenticated) {
        const guest = getGuestCart();
        if (guest.length > 0) {
          try {
            await cartApi.sync(guest);
            clearGuestCart();
          } catch {
            /* keep guest cart if sync fails */
          }
        }
        await Promise.all([refreshCart(), refreshWishlist()]);
      } else {
        setCart(getGuestCart());
        setWishlist([]);
      }
      setLoading(false);
    };

    boot();
  }, [isAuthenticated, authLoading, refreshCart, refreshWishlist]);

  useEffect(() => {
    const onLocalCart = () => {
      if (!isAuthenticated) setCart(getGuestCart());
    };
    window.addEventListener("cart-updated", onLocalCart);
    return () => window.removeEventListener("cart-updated", onLocalCart);
  }, [isAuthenticated]);

  const addToCart = async (product, quantity = 1) => {
    if (!isAuthenticated) {
      addToGuestCart(product, quantity);
      setCart(getGuestCart());
      return;
    }
    await cartApi.add(product.id, quantity);
    await refreshCart();
  };

  const updateCartQty = async (item, quantity) => {
    if (!isAuthenticated) {
      updateGuestCartQty(item.product_id || item.id, quantity);
      setCart(getGuestCart());
      return;
    }
    if (quantity <= 0) {
      await cartApi.remove(item.id);
    } else {
      await cartApi.update(item.id, quantity);
    }
    await refreshCart();
  };

  const removeFromCart = async (item) => {
    if (!isAuthenticated) {
      removeFromGuestCart(item.product_id || item.id);
      setCart(getGuestCart());
      return;
    }
    await cartApi.remove(item.id);
    await refreshCart();
  };

  const toggleWishlist = async (productId) => {
    if (!isAuthenticated) {
      throw new Error("LOGIN_REQUIRED");
    }
    const result = await wishlistApi.toggle(productId);
    await refreshWishlist();
    return result.wishlisted;
  };

  const isWishlisted = (productId) =>
    wishlist.some((w) => w.product_id === productId);

  const cartCount = cart.reduce((sum, i) => sum + (i.quantity || 0), 0);
  const wishlistCount = wishlist.length;

  const cartTotal = cart.reduce(
    (sum, i) => sum + Number(i.discounted_price || 0) * (i.quantity || 0),
    0
  );

  return (
    <CommerceContext.Provider
      value={{
        cart,
        wishlist,
        loading,
        cartCount,
        wishlistCount,
        cartTotal,
        addToCart,
        updateCartQty,
        removeFromCart,
        refreshCart,
        toggleWishlist,
        isWishlisted,
        refreshWishlist,
      }}
    >
      {children}
    </CommerceContext.Provider>
  );
}

export function useCommerce() {
  const ctx = useContext(CommerceContext);
  if (!ctx) throw new Error("useCommerce must be used within CommerceProvider");
  return ctx;
}
