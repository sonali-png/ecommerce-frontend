
import { useState } from "react";
import PaymentStyle from "../css/payment.module.css";

export default function PaymentMethod({
    paymentMethod,
    setPaymentMethod,
    onlineType,
    setOnlineType
}) {
    
    return (
        <div className={PaymentStyle.paymentContainer}>
            <h3>Payment Method</h3>
            <div className={PaymentStyle.CODBlock}>
                <label className={PaymentStyle.method}>
                    <input
                        type="radio"
                        checked={paymentMethod === "COD"}
                        onChange={() => setPaymentMethod("COD")}
                    />
                    <div>
                        <strong>Cash on Delivery</strong>
                        <p>Pay when your order arrives</p>
                    </div>
                </label>
            </div>

            <div className={PaymentStyle.OnlinePaymentBlock}>
                <label className={PaymentStyle.method}>
                    <input
                        type="radio"
                        checked={paymentMethod === "ONLINE"}
                        onChange={() => setPaymentMethod("ONLINE")}
                    />
                    <div>
                        <strong>Online Payment</strong>
                        <p>UPI, Card, Net Banking, Wallet</p>
                    </div>
                </label>
                { paymentMethod === "ONLINE" && 
                    <div className={PaymentStyle.secureInfo}>
                        🔒 Secure payment powered by Razorpay
                    </div>
                }
            </div>
        </div>
    );
}
