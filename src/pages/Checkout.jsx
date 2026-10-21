
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";

import userApi from "../api/userApi";
import { useAuth } from "../context/AuthContext";

import CheckoutStyle from "../css/checkout.module.css";
import LayoutCss from "../css/newLayoutCopy.module.css";

import AddEditAddressForm from "../components/AddEditAddressForm";
import AddressForm from "../components/AddressForm";
//https://chatgpt.com/c/6ad20c4c-11cc-83e8-b338-f38c95d1ad47
const initialAddress = {
  fullName: "",
  phone: "",
  addressLine: "",
  city: "",
  state: "",
  pincode: "",
};


// Load Razorpay checkout script.
const loadRazorpay = () =>
  new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const existingScript = document.querySelector(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );

    if (existingScript) {
      existingScript.addEventListener(
        "load",
        () => resolve(true),
        { once: true }
      );

      existingScript.addEventListener(
        "error",
        () => resolve(false),
        { once: true }
      );

      return;
    }

    const script = document.createElement("script");

    script.src =
      "https://checkout.razorpay.com/v1/checkout.js";

    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);

    document.body.appendChild(script);
});

export default function Checkout() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const cartItems = useSelector( (state) => state.cart.items || []);
  console.log("cartItems ", cartItems);
  const [paymentMethod, setPaymentMethod] = useState("COD");

  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState("");

  const [useNewAddress, setUseNewAddress] = useState(false);
  const [address, setAddress] = useState(initialAddress);

  const [loading, setLoading] = useState(false);
  const [addressLoading, setAddressLoading] = useState(true);
  const [error, setError] = useState("");

  const selectedAddress = addresses.find(
    (item) => item._id === selectedAddressId
  );

  // Display-only subtotal. The backend must recalculate it.
  const itemTotal = useMemo(
    () =>
      cartItems.reduce(
        (total, item) =>
          total +
          Number(item.price || 0) *
            Number(item.quantity || 1),
        0
      ),
    [cartItems]
  );

  // Fetch saved addresses and select the default.
  useEffect(() => {
    if (!user?.id) {
      setAddressLoading(false);
      return;
    }

    let cancelled = false;

    const fetchAddresses = async () => {
      try {
        setAddressLoading(true);

        //  get /addresses : format { addresses: [...] }.
        const { data } = await userApi.post("/address/", { "userId": user.id} );

        const list = Array.isArray(data)
          ? data
          : data.addresses || data.data || [];

        if (cancelled) return;

        setAddresses(list);

        const defaultAddress = list.find(
          (item) => item.isDefault
        );

        if (defaultAddress) {
          setSelectedAddressId(defaultAddress._id);
          setUseNewAddress(false);
        } else if (list.length > 0) {
          setSelectedAddressId(list[0]._id);
          setUseNewAddress(false);
        } else {
          setUseNewAddress(true);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err.response?.data?.message ||
              "Unable to load saved addresses."
          );
          setUseNewAddress(true);
        }
      } finally {
        if (!cancelled) {
          setAddressLoading(false);
        }
      }
    };

    fetchAddresses();

    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  const handleAddressChange = (e) => {
    const { name, value } = e.target;

    setAddress((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const [showAddressForm, setShowAddressForm] = useState(false);
  console.log("showAddressForm ", showAddressForm);

  // Convert either a saved address or a new address
  // into the shippingAddress structure sent to the backend.
  const getShippingAddress = () => {
    if (!useNewAddress && selectedAddress) {
      return {
        fullName:
          selectedAddress.fullName ||
          selectedAddress.name ||
          "",
        phone: selectedAddress.phone || "",
        addressLine:
          selectedAddress.addressLine ||
          [
            selectedAddress.addressLine1,
            selectedAddress.addressLine2,
          ]
            .filter(Boolean)
            .join(", "),
        city: selectedAddress.city || "",
        state: selectedAddress.state || "",
        pincode: selectedAddress.pincode || "",
      };
    }

    return address;
  };

  const validateAddress = (shippingAddress) => {
    const requiredFields = [
      ["fullName", "Full name"],
      ["phone", "Phone number"],
      ["addressLine", "Address"],
      ["city", "City"],
      ["state", "State"],
      ["pincode", "PIN code"],
    ];

    for (const [field, label] of requiredFields) {
      if (!String(shippingAddress[field] || "").trim()) {
        return `${label} is required.`;
      }
    }

    if (!/^\d{6}$/.test(shippingAddress.pincode)) {
      return "Please enter a valid 6-digit PIN code.";
    }

    if (!/^[+]?\d{10,15}$/.test(
      shippingAddress.phone.replace(/[\s()-]/g, "")
    )) {
      return "Please enter a valid phone number.";
    }

    return "";
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setError("");

    if (!user?.id) {
      navigate("/login", {
        state: {
          from: { pathname: "/checkout" },
        },
      });
      return;
    }

    if (!cartItems.length) {
      setError("Your cart is empty.");
      return;
    }

    const shippingAddress = getShippingAddress();
    const addressError = validateAddress(shippingAddress);

    if (addressError) {
      setError(addressError);
      return;
    }

    if (!useNewAddress && !selectedAddress) {
      setError("Please select a delivery address.");
      return;
    }

    setLoading(true);

    try {
      if (paymentMethod === "COD") {
        // Backend must calculate prices and create the order.
        const { data } = await userApi.post("/orders", {
          shippingAddress,
          paymentMethod: "COD",
        });

        const orderId = data.order?._id;

        if (!orderId) {
          throw new Error(
            "Order was created, but its ID was not returned."
          );
        }

        navigate(`/order-success/${orderId}`);
        return;
      }

      // 1. Load Razorpay.
      const loaded = await loadRazorpay();

      if (!loaded) {
        throw new Error(
          "Unable to load the payment gateway. Please try again."
        );
      }

      // 2. Create the Razorpay order on the backend.
      const { data: paymentData } = await userApi.post(
        "/payments/razorpay/order",
        { shippingAddress }
      );

      // Expected:
      // { orderId, amount, currency, keyId, appOrderId }
      if (
        !paymentData.keyId ||
        !paymentData.orderId ||
        !paymentData.appOrderId
      ) {
        throw new Error(
          "Invalid payment order response from server."
        );
      }

      // 3. Open Razorpay checkout.
      const razorpay = new window.Razorpay({
        key: paymentData.keyId,
        amount: paymentData.amount,
        currency: paymentData.currency || "INR",
        name: "Bagify",
        description: "Order payment",
        order_id: paymentData.orderId,

        prefill: {
          name: shippingAddress.fullName,
          contact: shippingAddress.phone,
          email: user.email || "",
        },

        theme: {
          color: "#282c3f",
        },

        // 4. Verify payment on the backend.
        handler: async (response) => {
          try {
            const { data: verifiedData } =
              await userApi.post(
                "/payments/razorpay/verify",
                {
                  appOrderId: paymentData.appOrderId,
                  razorpay_order_id:
                    response.razorpay_order_id,
                  razorpay_payment_id:
                    response.razorpay_payment_id,
                  razorpay_signature:
                    response.razorpay_signature,
                }
              );

            if (!verifiedData.success) {
              setError(
                "Payment verification failed. Pleased contact support."
              );
              return;
            }

            navigate(
              `/order-success/${paymentData.appOrderId}`
            );
          } catch (verificationError) {
            setError(
              verificationError.response?.data?.message ||
                "Payment verification failed. Please contact support."
            );
          } finally {
            setLoading(false);
          }
        },

        modal: {
          ondismiss: () => {
            setLoading(false);
          },
        },
      });

      razorpay.on("payment.failed", (response) => {
        setError(
          response.error?.description ||
            "Payment failed. You can try again."
        );

        setLoading(false);
      });

      razorpay.open();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to place your order."
      );

      setLoading(false);
    }
  };

  if (!user?.id) {
    return <p>Please sign in to continue to checkout.</p>;
  }

  return (
    <div className={LayoutCss.bgfWrapper}>
      <div className={LayoutCss.container}>
        <div className={CheckoutStyle.bgfCheckout}>
          <form onSubmit={handlePlaceOrder}>
            
            <h5>Add delivery Address</h5>
            <span>
              <button
                  type="button"
                  onClick={() => setShowAddressForm(true)}
                  className={LayoutCss.textBtn}
                >
                  + Add a new address
              </button>
            </span>
            <section className={CheckoutStyle.bgfAddressGrid}>
              {/* heading for form */}
              
              
                {addressLoading ? ( <p>Loading saved addresses...</p> ) : (
                <>
                  {addresses.map((item) => (
                    <label
                      key={item._id}
                      className={CheckoutStyle.bgfPaymentOption}
                    >
                      <input
                        type="radio"
                        name="deliveryAddress"
                        checked={
                          !useNewAddress &&
                          selectedAddressId === item._id
                        }
                        onChange={() => {
                          setSelectedAddressId(item._id);
                          setUseNewAddress(false);
                          setError("");
                        }}
                      />

                      <span>
                        {item.fullName || item.name}
                        {item.isDefault ? " (Default)" : ""}
                      </span>

                      <small>
                        {item.addressLine ||
                          [
                            item.addressLine1,
                            item.addressLine2,
                          ]
                            .filter(Boolean)
                            .join(", ")}
                        {", "}
                        {item.city}, {item.state} - {item.pincode}
                      </small>
                    </label>
                  ))}

                  <div className={`${CheckoutStyle.addressDrawer} ${showAddressForm ? CheckoutStyle.open : ""}`}>
                    {/* This button must stay OUTSIDE the drawer */}
                    <button
                      type="button"
                      onClick={() => {
                        setUseNewAddress(true);
                        setAddress(initialAddress);
                        setShowAddressForm(true);
                        setError("");
                      }}
                      className={LayoutCss.textBtn}
                    >
                      + Add a new address
                    </button>

                    {/* Sliding drawer */}
                    <div
                      className={`${CheckoutStyle.addressDrawer} ${
                        showAddressForm ? CheckoutStyle.open : ""
                      }`}
                    >
                      <div className={CheckoutStyle.bgfAddressDrawerHeader}>
                        <h2>Add New Address</h2>

                        <button
                          type="button"
                          className={LayoutCss.textBtn}
                          onClick={() => setShowAddressForm(false)}
                        >
                          Close ✕
                        </button>
                      </div>

                      <AddEditAddressForm />
                    </div>
                  </div>

                  {/* {useNewAddress && (
                    <AddressForm 
                      address={address}
                      handleAddressChange={handleAddressChange}
                    />
                  )} */}
                </>
              )}
            </section>

            <section className={CheckoutStyle.bgfCheckoutSection}>
              <h2>Order Summary</h2>
              {console.log("cartItems ", cartItems)}
              {cartItems.map((item, index) => (
                <div key={`${item.productId}-${index}`}>
                  <span>
                    {item.productName || item.name || "Product"}
                    {" × "}
                    {item.quantity}
                  </span>

                  <span>
                    ₹
                    {(
                      Number(item.price || 0) *
                      Number(item.quantity || 1)
                    ).toFixed(2)}
                  </span>
                </div>
              ))}

              <h3>Subtotal: ₹{itemTotal.toFixed(2)}</h3>
              <small>
                Final amount is calculated and validated by the server.
              </small>
            </section>

            <section className={CheckoutStyle.bgfCheckoutSection}>
              <h2>Select Payment Method</h2>

              <label className={CheckoutStyle.bgfPaymentOption}>
                <input
                  type="radio"
                  name="paymentMethod"
                  value="COD"
                  checked={paymentMethod === "COD"}
                  onChange={(e) =>
                    setPaymentMethod(e.target.value)
                  }
                />

                <span>
                    Cash on Delivery
                    <small>Pay when your order arrives</small>
                </span>
                
              </label>

              <label className={CheckoutStyle.bgfPaymentOption}>
                <input
                  type="radio"
                  name="paymentMethod"
                  value="ONLINE"
                  checked={paymentMethod === "ONLINE"}
                  onChange={(e) =>
                    setPaymentMethod(e.target.value)
                  }
                />

                <span>
                  Pay Online
                  <small>Pay securely using Razorpay</small>
                </span>
              </label>
              <button
                className={CheckoutStyle.bgfPlaceOrderBtn}
                type="submit"
                disabled={
                  loading ||
                  addressLoading ||
                  cartItems.length === 0 ||
                  (!useNewAddress && !selectedAddress)
                }
              >
                {loading
                  ? "Processing..."
                  : paymentMethod === "COD"
                    ? "Place Order"
                    : "Pay Online"}
              </button>
            </section>

          </form>
          {error && (
            <p
              className={CheckoutStyle.bgfCheckoutError}
              role="alert"
            >
              {error}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
