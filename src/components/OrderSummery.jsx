import { useEffect } from "react";
import { useSelector, useDispatch } from "react-redux";
import { Link } from "react-router-dom";

import CartStyle from "../css/cart.module.css";
import LayoutCss from "../css/layout.module.css";
import { fetchUserCart } from "../redux/cartSlice";
import { useAuth } from "../context/AuthContext";

export default function OrderSummary({
  onContinue,
  continueLabel = "Continue",
  showButton=true
}) {
  const { user } = useAuth();
  const dispatch = useDispatch();

  const cartItems = useSelector((state) => 
    Array.isArray(state.cart.items) ? state.cart.items : []
  );

  const totalItemsCount = cartItems.reduce(
    (total, item) => total + Number(item.quantity || 0),
    0
  );

  const subtotalPrice = cartItems.reduce(
    (total, item) =>
      total + Number(item.price || 0) * Number(item.quantity || 0),
    0
  );

  useEffect(() => {
    if (user?.id) {
      dispatch(fetchUserCart(user.id));
    }
  }, [user?.id, dispatch]);

  useEffect(() => {
    if (!user?.id) return;

    const handleStorageChange = (event) => {
      if (event.key === "bagify_cart_updated") {
        dispatch(fetchUserCart(user.id));
      }
    };

    window.addEventListener("storage", handleStorageChange);

    return () => {
      window.removeEventListener("storage", handleStorageChange);
    };
  }, [user?.id, dispatch]);

  return (
    <>
      <div className={CartStyle.cartSummaryCard}>
        <div className={CartStyle.heading}>Order Summary</div>

        <div className={CartStyle.summaryRow}>
          <span>Total Items:</span>
          <span>{totalItemsCount}</span>
        </div>

        <div className={CartStyle.summaryRow}>
          <span>Total Price:</span>
          <span>₹{subtotalPrice.toFixed(2)}</span>
        </div>

        <div className={CartStyle.totalRow}>
          <span>Order Total:</span>
          <span>₹{subtotalPrice.toFixed(2)}</span>
        </div>

        {showButton &&
          <>
            <button
              type="button"
              className={LayoutCss.btnNext}
              disabled={cartItems.length === 0}
              onClick={onContinue}
            >
              {continueLabel}
            </button>
            <Link to="/" className={CartStyle.continueShoppingLink}>
              Continue Shopping
            </Link>
          </>
        }
      </div>
    </>
  );
}