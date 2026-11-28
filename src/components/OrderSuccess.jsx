
import { Link, useParams } from "react-router-dom";

export default function OrderSuccess() {
    const { orderId } = useParams();

    return (
        <div className="orderSuccess">
            <div className="successIcon">
                ✓
            </div>

            <h2>Order Placed Successfully!</h2>

            <p>
                Thank you for shopping with Bagify.
                Your order has been placed successfully.
            </p>

            <p>
                Order ID: <strong>{orderId}</strong>
            </p>

            <p>
                Payment Method: Cash on Delivery
            </p>

            <Link to="/orders">
                View My Orders
            </Link>

            <br />

            <Link to="/">
                Continue Shopping
            </Link>
        </div>
    );
}
