
import { useCallback, useRef, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import userApi from "../api/userApi";
import { useAuth } from "../context/AuthContext";
import addressStyle from "../css/address.module.css";
import AddEditAddressForm from "../components/AddEditAddressForm";
import LayoutCss from "../css/layout.module.css";
import OrderSummary from "../components/OrderSummery";
import Loader from "../components/Loader";

const initialAddress = {
  fullName: "",
  phone: "",
  addressLine: "",
  landmark: "",
  city: "",
  state: "",
  pincode: "",
  addressType: "HOME"
};

export default function Address() {
  const { user } = useAuth();
  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [useNewAddress, setUseNewAddress] = useState(false);
  const [address, setAddress] = useState(initialAddress);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [addressLoading, setAddressLoading] = useState(true);
  const [error, setError] = useState("");
  const resetErrorsRef = useRef(null);
  const navigate = useNavigate();

  const registerResetErrors = useCallback((resetErrors) => {
    resetErrorsRef.current = resetErrors;
  }, []);

  // Fetch saved addresses.
  useEffect(() => {
    if (!user?.id) {
      setAddresses([]);
      setAddressLoading(false);
      setUseNewAddress(true);
      return;
    }
    let cancelled = false;
    const fetchAddresses = async () => {
      setAddressLoading(true);
      setError("");
      try {
        const { data } = await userApi.get("/address/", { userId: user.id });
        const list = Array.isArray(data) ? data : data.addresses || data.data || [];
        if (cancelled) return;
        setAddresses(list);
        const defaultAddress = list.find((item) => item.isDefault);
        const selectedAddress = defaultAddress || list[0];
        if (selectedAddress) {
          setSelectedAddressId(selectedAddress._id);
          localStorage.setItem("selectedAddress", JSON.stringify(selectedAddress, null, 2));
          setUseNewAddress(false);
        } else {
          setSelectedAddressId("");
          setUseNewAddress(true);
          localStorage.removeItem("selectedAddress");
        }
      } catch (err) {
        if (!cancelled) {
          setError( err.response?.data?.message || "Unable to load saved addresses. Please try again." );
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

  const openAddAddressForm = () => {
    setAddress({ ...initialAddress });
    setUseNewAddress(true);
    setShowAddressForm(true);
    setError("");
  };

  const closeAddressForm = () => {
    resetErrorsRef.current?.();
    setShowAddressForm(false);

  };
  const handleToPayment = () => {
    if (!user?.id) {
      navigate("/login", {
        state: { from: { pathname: "/address" } }
      });
      return;
    }
    const selectedAddress = addresses.find(
      (item) => item._id === selectedAddressId
    );
    if (!selectedAddress || useNewAddress) {
      setError("Please select a delivery address.");
      return;
    }
    localStorage.setItem("selectedAddress", JSON.stringify(selectedAddress));
    navigate("/checkout", {
      state: { selectedAddress }
    });
  };
  
  const onSave = async (formAddress, editingAddress) => {
    try {
      setError("");
      const payload = {
        ...formAddress,
        userId: user.id,
      };

      let response;

      if (editingAddress?._id) {
        // Update existing address
        response = await userApi.put(
          `/address/${editingAddress._id}`,
          payload
        );
      } else {
        // Add a new address
        response = await userApi.post("/address/", payload);
      }
      console.log("Response ", response);
      const { data } = await userApi.post("/address/", { userId: user.id });

      const list = Array.isArray(data) ? data : data.addresses || data.data || [];

      setAddresses(list);
      setShowAddressForm(false);
      setSelectedAddressId(
        response.data?._id ||
        list[list.length - 1]?._id ||
        ""
      );
      setUseNewAddress(false);
    } catch (err) {
      throw err;
    }
  };


  return (
    <div className={addressStyle.addressContentLayout}>
      <div className={addressStyle.addressContentWrapper}>
        <div className={addressStyle.addressList}>
          <div className={addressStyle.addressHeader}>
            <h5>Delivery Address</h5>
            <button
              type="button"
              onClick={openAddAddressForm}
              className={LayoutCss.textBtn}
            >
              + Add a new address
            </button>
          </div>
          {error && (
            <div
              className={addressStyle.addressError}
              role="alert"
            >
              {error}
            </div>
          )}

          {addressLoading ? <Loader /> : addresses.length === 0 ? (
            <div className={addressStyle.addressEmptyBox}>
              <p>No saved addresses found.</p>
              <p>Add a delivery address to continue.</p>
            </div>
          ) : (
            <section className={addressStyle.bgfSavedAddressGrid}>
              {addresses.map((item) => (
                <label
                  key={item._id}
                  className={`${addressStyle.addressCard} ${
                    selectedAddressId === item._id &&
                    !useNewAddress
                      ? addressStyle.selectedAddress
                      : ""
                  }`}
                >
                  <div className={addressStyle.addressCardHeader }>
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
                        localStorage.setItem("selectedAddress",JSON.stringify(item));
                      }}
                    />

                    <span className={addressStyle.addressName}>
                      {item.fullName || item.name}
                      {item.isDefault ? " (Default)" : ""}
                    </span>
                  </div>

                  <small className={addressStyle.addressDetails}>
                    {item.addressLine ||
                      [
                        item.addressLine1,
                        item.addressLine2,
                      ]
                        .filter(Boolean)
                        .join(", ")}
                    {", "}
                    {item.city}, {item.state} - {item.pincode}
                    <br />
                    Phone: {item.phone}
                  </small>                    
                </label>
              ))}
            </section>
          )}
        </div>
        <div className={LayoutCss.verticalDivider}></div>
        <OrderSummary 
          onContinue={handleToPayment}
          continueLabel="Continue"
        />
      </div>



      {/* click outside to close */}
      {showAddressForm && (
        <div
          className={addressStyle.addressBackdrop}
          onClick={closeAddressForm}
        />
      )}

      {/* Right-to-left sliding drawer */}
      <aside
        className={`${addressStyle.addressDrawer} ${
          showAddressForm ? addressStyle.open : ""
        }`}
        aria-hidden={!showAddressForm}
      >
        <div className={addressStyle.bgfAddressDrawerHeader}>
          <div className={addressStyle.AddressHeading}>Add delivery address</div>

          <button
            type="button"
            className={LayoutCss.textBtn}
            onClick={closeAddressForm}
          >
            Close ✕
          </button>
        </div>

        <div className={addressStyle.addressDrawerBody}>
          <AddEditAddressForm 
            address={address}
            setAddress={setAddress}
            onClose={closeAddressForm}
            onSave={onSave}
            registerResetErrors={registerResetErrors}
          />
        </div>
      </aside>
    </div>
  );
}
