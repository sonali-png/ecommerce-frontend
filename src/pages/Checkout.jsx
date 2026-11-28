
import { useMemo, useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";

import { clearUserCart } from "../redux/cartSlice";
import userApi from "../api/userApi";
import { useAuth } from "../context/AuthContext";

import SelectedAddress from "../components/SelectedAddress";
import PaymentMethod from "../components/PaymentMethod";
import OrderSummary from "../components/OrderSummery";
import Loader from "../components/Loader";
import Error from "../components/Error";

import CheckoutStyle from "../css/checkout.module.css";
import LayoutCss from "../css/layout.module.css";

const getSelectedAddress = (locationState) => {
    if (locationState?.selectedAddress) {
        return locationState.selectedAddress;
    }
    try {
        const savedAddress = localStorage.getItem("selectedAddress");
        return savedAddress ? JSON.parse(savedAddress) : null;
    } catch {
        return null;
    }
};

const loadRazorpay = () =>
    new Promise((resolve) => {
        if (window.Razorpay) {
            resolve(true);
            return;
        }
        const script = document.createElement("script");
        script.src = "https://checkout.razorpay.com/v1/checkout.js";
        script.onload = () => resolve(true);
        script.onerror = () => resolve(false);
        document.body.appendChild(script);
    });

export default function Checkout() {
    const navigate = useNavigate();
    const location = useLocation();
    const dispatch = useDispatch();

    const { user } = useAuth();
    const userId = user?.id || user?._id;
    const cartItems = useSelector((state) => Array.isArray(state.cart.items) ? state.cart.items : []);
    const [paymentMethod, setPaymentMethod] = useState("COD");
    const [onlineType, setOnlineType] = useState("UPI");
    const [paymentInProgress, setPaymentInProgress] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const selectedAddress = useMemo( () => getSelectedAddress(location.state), [location.state]);

    const shippingAddress = useMemo(() => { 
        if (!selectedAddress) { return null;}
        return {
            fullName: selectedAddress.fullName || selectedAddress.name || "",
            phone: selectedAddress.phone || "",
            addressLine: selectedAddress.addressLine || [ selectedAddress.addressLine1, selectedAddress.addressLine2 ].filter(Boolean).join(", "),
            landmark: selectedAddress.landmark || "",
            city: selectedAddress.city || "",
            state: selectedAddress.state || "",
            pincode: selectedAddress.pincode || "",
            country: selectedAddress.country || "India",
            addressType: selectedAddress.addressType || "HOME"
        };
    }, [selectedAddress]);

    const validateAddress = () => {
        if (!shippingAddress) {
            return "Please select a delivery address.";
        }
        const requiredFields = [
            ["fullName", "Full name"],
            ["phone", "Phone number"],
            ["addressLine", "Address"],
            ["city", "City"],
            ["state", "State"],
            ["pincode", "PIN code"]
        ];
        for (const [field, label] of requiredFields) {
            if (!String(shippingAddress[field] || "").trim()) {
                return `${label} is required.`;
            }
        }

        if (!/^\d{6}$/.test(shippingAddress.pincode)) {
            return "Please enter a valid 6-digit PIN code.";
        }

        const phone = shippingAddress.phone.replace(/[\s()-]/g, "");

        if (!/^[+]?\d{10,15}$/.test(phone)) {
            return "Please enter a valid phone number.";
        }

        return "";
    };

    
    const handlePlaceOrder = async (e) => {
        e?.preventDefault();
        setError("");
        if (!userId) {
            navigate("/login", {
                replace: true,
                state: {
                    from: {
                        pathname: "/checkout"
                    }
                }
            });
            return;
        }
        if (!cartItems.length) {
            setError("Your cart is empty.");
            return;
        }

        const addressError = validateAddress();

        if (addressError) {
            setError(addressError);
            return;
        }

        if (!paymentMethod) {
            setError("Please select a payment method.");
            return;
        }

        setLoading(true);

        try {
            //COD order
            if (paymentMethod === "COD") {
                const { data } = await userApi.post("/orders", {
                    shippingAddress,
                    paymentMethod: "COD"
                });
                const orderId = data.order?._id || data.orderId;
                if (!orderId) {
                    throw new Error("Order ID was not returned.");
                }
                dispatch(clearUserCart());
                localStorage.removeItem("selectedAddress");
                navigate(`/order-success/${orderId}`, { replace: true });
                return;
            }
            //Online payment with razorpay
            // Load Razorpay checkout script
            const loaded = await loadRazorpay();
            if (!loaded) {
                throw new Error("Unable to load the payment gateway.");
            }
            // Create Razorpay order from backend
            const { data: paymentData } = await userApi.post( "/payments/razorpay/order", { shippingAddress });
            
            if ( !paymentData.keyId || !paymentData.orderId || !paymentData.appOrderId ) {
                throw new Error("Invalid payment order response from server.");
            }
            sessionStorage.setItem(
                "pendingPaymentOrderId",
                paymentData.appOrderId
            );

            setPaymentInProgress(true);

            // Open Razorpay payment window
            const razorpay = new window.Razorpay({
                key: paymentData.keyId,
                amount: paymentData.amount,
                currency: paymentData.currency || "INR",
                name: "Bagify",
                description: "Order payment",
                order_id: paymentData.orderId,

                // Customer details
                prefill: {
                    name: shippingAddress.fullName,
                    contact: shippingAddress.phone,
                    email: user.email || ""
                },

                theme: {
                    color: "#D70096"
                },

                // Payment success callback
                handler: async (response) => {
                    try {
                        const { data: verifiedData } = await userApi.post(
                            "/payments/razorpay/verify",
                            {
                                appOrderId: paymentData.appOrderId,
                                razorpay_order_id: response.razorpay_order_id,
                                razorpay_payment_id: response.razorpay_payment_id,
                                razorpay_signature: response.razorpay_signature
                            }
                        );

                        if (!verifiedData.success) {
                            throw new Error("Payment verification failed.");
                        }
                        setPaymentInProgress(false);
                        sessionStorage.removeItem("pendingPaymentOrderId");
                        // Clear cart only after verification
                        dispatch(clearUserCart());
                        localStorage.removeItem("selectedAddress");
                        
                        navigate( `/order-success/${paymentData.appOrderId}`, { replace: true } );
                    } catch (err) {
                        console.error("Payment Verification Error:", err);
                        setError(
                            err.response?.data?.message ||
                            err.message ||
                            "Payment verification failed."
                        );
                        setLoading(false);
                    }
                },
                // Customer closes Razorpay window
                modal: {
                    ondismiss: () => {
                        setPaymentInProgress(false);
                        setLoading(false);
                    }
                }
            });

            // Payment failure callback
            razorpay.on("payment.failed", (response) => {
                setPaymentInProgress(false);
                setLoading(false);
                console.error("Razorpay Payment Failed:", response.error);
                setError(
                    response.error?.description ||
                    "Payment failed. Please try again."
                );
                
            });
            razorpay.open();
        } catch (err) {
            console.error("Place Order Error:", err);
            setError(
                err.response?.data?.message ||
                err.message ||
                "Unable to place your order."
            );
            setLoading(false);
        }
    };

    useEffect(() => {
        if (!paymentInProgress) return;
        const handleBeforeUnload = (e) => {
            e.preventDefault();
            e.returnValue = "";
        };
        window.addEventListener("beforeunload", handleBeforeUnload);
        return () => {
            window.removeEventListener("beforeunload", handleBeforeUnload);
        };
    }, [paymentInProgress]);

    useEffect(() => {
        const pendingOrderId = sessionStorage.getItem("pendingPaymentOrderId");
        if (!pendingOrderId) return;
        const checkPaymentStatus = async () => {
            try {
                const { data } = await userApi.get( `/orders/${pendingOrderId}/payment-status`);
                if (data.paymentStatus === "PAID") {
                    sessionStorage.removeItem("pendingPaymentOrderId");
                    dispatch(clearUserCart());
                    navigate(`/order-success/${pendingOrderId}`, {replace: true});
                } else if (data.paymentStatus === "PENDING") {
                    setError("You have a pending payment. Please retry or check your order status.");
                }
            } catch (error) {
                console.error("Payment status check failed:", error);
            }
        };
        checkPaymentStatus();
    }, []);

    return (
        <>
        {cartItems.length > 0 ? 
        <div className={CheckoutStyle.checkoutContentLayout}>
            <div className={CheckoutStyle.checkoutContentWrapper}>
                <div className={CheckoutStyle.checkoutLeft}>
                    <SelectedAddress
                        address={shippingAddress}
                        onChange={() => navigate("/address")}
                    />

                    <PaymentMethod
                        paymentMethod={paymentMethod}
                        setPaymentMethod={setPaymentMethod}
                        onlineType={onlineType}
                        setOnlineType={setOnlineType}
                    />

                    {error && (
                        <p className={CheckoutStyle.error}>
                            {error}
                        </p>
                    )}

                    <button
                        type="button"
                        className={LayoutCss.btnNext}
                        onClick={handlePlaceOrder}
                        disabled={
                            loading ||
                            !cartItems.length ||
                            !shippingAddress
                        }
                    >
                        {loading
                            ? <Loader />
                            : paymentMethod === "COD"
                                ? "Place Order"
                                : "Continue to Payment"
                        }
                    </button>
                </div>

                <div className={CheckoutStyle.checkoutRight}>
                    <OrderSummary showButton={false} />
                </div>
            </div>
        </div>
        : <Error 
            heading="Your Shopping Bag is Empty"
            info="You don't have any items to checkout." 
            showButton={true}
        />}
        </>
    );
}
