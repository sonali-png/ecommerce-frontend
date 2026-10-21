import { useState, useEffect } from "react";
import addressStyle from "../css/address.module.css";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPhone } from "@fortawesome/free-solid-svg-icons";
import { getAllStates } from "india-state-district";

export default function AddEditAddressForm({
  address = {},
  setAddress,
  onClose,
  editingAddress,
  onSave,
  registerResetErrors
}) {

  const states = getAllStates();

  // Clear the error for the field being edited.
  const [errors, setErrors] = useState({});

  // Register the function that clears the errors
  useEffect(() => {
    registerResetErrors?.(() => setErrors({}));

    return () => {
      registerResetErrors?.(null);
    };
  }, [registerResetErrors]);

  const clearError = (fieldName) => {
    setErrors((prev) => {
      const updatedErrors = { ...prev };
      delete updatedErrors[fieldName];
      delete updatedErrors.general;
      return updatedErrors;
    });
  };

  const handleAddressChange = (e) => {
    const { name, value } = e.target;

    setAddress((prev) => ({
      ...prev,
      [name]: value,
    }));

    clearError(name);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const requiredFields = [
      ["fullName", "Full name"],
      ["phone", "Phone number"],
      ["addressLine", "House no. or building name"],
      ["city", "City"],
      ["state", "State"],
      ["pincode", "PIN code"],
    ];

    const newErrors = {};

    for (const [field, label] of requiredFields) {
      if (!String(address[field] || "").trim()) {
        newErrors[field] = `${label} is required.`;
      }
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    const phone = String(address.phone).replace(/[\s()-]/g, "");

    if (!/^\+?\d{10,15}$/.test(phone)) {
      setErrors({
        phone: "Please enter a valid phone number.",
      });
      return;
    }

    if (!/^\d{6}$/.test(String(address.pincode).trim())) {
      setErrors({
        pincode: "Please enter a valid 6-digit PIN code.",
      });
      return;
    }
    console.log("81");
    if (typeof onSave !== "function") {
      setErrors({
        general: "Address save handler is not configured.",
      });
      return;
    }
    console.log("88");
    try {
      setErrors({});
      await onSave(address, editingAddress);
    } catch (err) {
      setErrors({
        general:
          err.response?.data?.message ||
          err.message ||
          "Unable to save address.",
      });
    }
  };
  const handleClose = () => {
    setErrors({});
    onClose();
  }
  return (
    <form
      className={`${addressStyle.bgfCheckoutAddressLayout} ${Object.keys(errors).length > 0 ? addressStyle.formError: ""}`}
      onSubmit={handleSubmit}
      noValidate
    >
      <h5>
        <FontAwesomeIcon
          icon={faPhone}
          style={{ color: "pink" }}
        />
        Contact Details
      </h5>

      <div className={addressStyle.bgfAddressGrid}>
        <input
          name="fullName"
          type="text"
          placeholder="Full name"
          value={address.fullName || ""}
          onChange={handleAddressChange}
          className={errors.fullName ? addressStyle.inputError : ""}
          aria-invalid={Boolean(errors.fullName)}
        />

        {errors.fullName && (
          <div className={addressStyle.addressError}>
            * {errors.fullName}
          </div>
        )}

        <input
          name="phone"
          type="tel"
          placeholder="Phone number"
          value={address.phone || ""}
          onChange={handleAddressChange}
          className={errors.phone ? addressStyle.inputError : ""}
          aria-invalid={Boolean(errors.phone)}
        />

        {
          errors.phone && (
            <span className={addressStyle.addressError}>
              * {errors.phone}
            </span>
          )
        }

        <textarea
          name="addressLine"
          className={addressStyle.addressTextarea}
          value={address.addressLine || ""}
          onChange={(e) =>
            setAddress({
              ...address,
              addressLine: e.target.value,
            })
          }
          placeholder="House/Flat No., Building, Street, Area"
        />

        <input
          name="landmark"
          type="text"
          placeholder="Landmark (Optional)"
          value={address.landmark || ""}
          onChange={handleAddressChange}
        />

        <div className={addressStyle.CityStateGroup}>
          <div className={addressStyle.city}>
            <input
              name="city"
              type="text"
              placeholder="City"
              value={address.city || ""}
              onChange={handleAddressChange}
              className={errors.city ? addressStyle.inputError : ""}
              aria-invalid={Boolean(errors.city)}
            />
            {
              errors.city && (
                <span className={addressStyle.addressError}>
                  * {errors.city}
                </span>
              )
            }
          </div>
          
          <div className={addressStyle.state}>
            <select
              name="state"
              value={address.state || ""}
              onChange={handleAddressChange}
              className={`${errors.state ? addressStyle.inputError : ""} ${addressStyle.stateInput}`}
              aria-invalid={Boolean(errors.state)}
            >
              <option value="">Select state</option>

              {states.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.name}
                </option>
              ))}
            </select>
            {
              errors.state && (
                <span className={addressStyle.addressError}>
                  * {errors.state}
                </span>
              )
            }
          </div>
        </div>

        <input
          name="pincode"
          type="text"
          inputMode="numeric"
          placeholder="6-digit PIN code"
          maxLength={6}
          value={address.pincode || ""}
          onChange={handleAddressChange}
          className={errors.pincode ? addressStyle.inputError : ""}
          aria-invalid={Boolean(errors.pincode)}
        />
        {
          errors.pincode && (
            <span className={addressStyle.addressError}>
              * {errors.pincode}
            </span>
          )
        }
      </div>

      <div className={addressStyle.addressTypeGroup}>
        <label>Save address as</label>

        <div className={addressStyle.addressTypeOptions}>
          {["HOME", "WORK", "OTHER"].map((type) => (
            <label key={type}>
              <input
                type="radio"
                name="addressType"
                value={type}
                checked={address.addressType === type}
                onChange={(e) =>
                  setAddress({
                    ...address,
                    addressType: e.target.value,
                  })
                }
              />
              {type}
            </label>
          ))}
        </div>
      </div>
      <div className={addressStyle.addressFormActions}>
        <button type="submit">
          {editingAddress ? "Update Address" : "Save Address"}
        </button>

        <button type="button" onClick={handleClose}>
          Cancel
        </button>
      </div>
    </form>
  );
}