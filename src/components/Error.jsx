import LayoutStyle from "../css/layout.module.css";
import { Link } from "react-router-dom";
export default function Error({
    heading="",
    info="",
    showButton=false
}) {
  return (
    <div className={LayoutStyle.emptyRecordsContainer}>
        <div className={LayoutStyle.emptyRecordsWrapper}>
            <div className={LayoutStyle.oopsCircle}>Oops !</div>
            <h3>{heading || ""}</h3>
            <p className={LayoutStyle.info}>{info || ""}</p>
            {showButton && <Link to="/" className={LayoutStyle.btnShopping}>Continue Shopping</Link>}
        </div>
    </div>
  )
}
