
import CheckoutStyle from "../css/checkout.module.css";
import LayoutCss from "../css/layout.module.css";

export default function SelectedAddress({ address, onChange }) {
    if (!address) {
        return (
            <section className={CheckoutStyle.bgfCheckoutSection}>
                <h3>Delivery Address</h3>
                <p>Please select a delivery address.</p>

                <button
                    type="button"
                    className={LayoutCss.textBtn}
                    onClick={onChange}
                >
                    Select Address
                </button>
            </section>
        );
    }

    return (
        <section className={CheckoutStyle.bgfCheckoutSection}>
            <div className={CheckoutStyle.bgfAddressHeader}>
                <h5>Delivery Address</h5>

                <button
                    type="button"
                    className= {`${LayoutCss.textBtn} ${CheckoutStyle.changeAddressBtn}`}
                    onClick={onChange}
                >
                    Change
                </button>
            </div>

            <div className={CheckoutStyle.selectedAddressCard}>
                <strong><h5>{address.fullName}</h5></strong>

                <p>{address.phone}</p>

                <p>{address.addressLine}</p>

                {address.landmark && (
                    <p>{address.landmark}</p>
                )}

                <p>
                    {address.city}, {address.state} - {address.pincode}
                </p>

                <p>{address.country || "India"}</p>

                <small>{address.addressType || "HOME"}</small>
            </div>
        </section>
    );
}
