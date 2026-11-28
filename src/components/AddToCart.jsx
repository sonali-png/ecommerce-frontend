import { useDispatch, useSelector } from "react-redux";
import { useAuth } from "../context/AuthContext";
import { addToGuestCart, addToUserCartServer } from "../redux/cartSlice";
import { useNavigate } from "react-router-dom";
import CartStyle from "../css/cart.module.css";
import { useState } from "react";
import Loader from "../components/Loader";

export default function AddToCart({
  productId,
  color,
  selectedVariants,
  sku,
  priceValue,
  setSuccess
}) {
  const dispatch = useDispatch();
  const user = useAuth();
  const userId = user?.user?.id;
  const navigate = useNavigate();
  const cartItems = useSelector((state) => state.cart.items);
  const [loading, setLoading] = useState(false);

  const isProductInCart = cartItems.some((item) => item.productId === productId && item.color === color);
  console.log(" cartItems ", cartItems);
  
  const handleAddToCart = async () => {
    if (!color) {
      alert("Please select a color");
      return;
    }
    
    const item = {
      productId: productId,
      color,
      quantity: 1,
      selectedVariants,
      sku,
      price:priceValue
    };
    console.log("Item whule adding ", item);

    setLoading(true);
    setSuccess(false);
    
    try {
      if (userId) {
        console.log("usr");
        await dispatch(addToUserCartServer({ userId, item })).unwrap();
      } else {
        console.log("guest");
        dispatch(addToGuestCart(item));
      }
      setSuccess(true);
    } catch(error) {
      console.log("Faild to add product to cart ", error);
    } finally {
      setLoading(false);
      }
    setLoading(false);
  };
  return (
    <div className={CartStyle.addToCart}>
      {isProductInCart ? (
          <button
              className={CartStyle.cartBtn}
              onClick={() => navigate("/cart")}
          >
            GO TO CART
          </button>
      ) : (

          <button
              className={CartStyle.cartBtn}
              onClick={handleAddToCart}
              disabled={loading}
          >
              {loading ? "ADDING..." : "ADD TO CART"}
          </button>

      )}
      {loading && <Loader />}
    </div>
  );

}