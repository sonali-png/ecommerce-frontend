import Header from "./Header";
import Footer from "./Footer";
import { Outlet } from "react-router-dom";
import LayoutStyle from "../css/layout.module.css";
import { useLocation } from "react-router-dom";

//https://preview.colorlib.com/?_gl=1*13d9ipr*_ga*MTI3NzYwNzg3NS4xNzU2NDY0MjQ5*_ga_SEKJ4E9T4H*czE3OTI2NTIwMjAkbzQzJGcxJHQxNzkyNjUyMTQ3JGo2MCRsMCRoMCRkSzNWbHU4UUxvX0JXdUdGNld2UGg2SUNNSFREXzNKUEpEUQ..#product
// https://preview.colorlib.com/?_gl=1*16mtgh7*_ga*MTI3NzYwNzg3NS4xNzU2NDY0MjQ5*_ga_SEKJ4E9T4H*czE3OTI2NTIwMjAkbzQzJGcxJHQxNzkyNjUyMDg3JGo2MCRsMCRoMCRkYlpsSGNPVlNMUDA4Y3BnLW1DNnJ6VmtlcmRad0RoN1NvZw..#coloshop
// https://preview.colorlib.com/theme/electro/?_gl=1*puhu4b*_ga*MTI3NzYwNzg3NS4xNzU2NDY0MjQ5*_ga_SEKJ4E9T4H*czE3OTI2NTIwMjAkbzQzJGcxJHQxNzkyNjUyMzUxJGo1MSRsMCRoMCRkLTZMbjFsVmg4OWV1eS12MnROLW1mSVJWSlpfQ0gxeWg5Zw.



export default function Layout() {
  const location = useLocation();
  const isAuthPage = location.pathname === '/login' || location.pathname === '/register';
  console.log("isAuthPage ", isAuthPage)
  return (
    <>
      <Header fromLayout="user"/>
      
      <div id="content" className="site-content">
        <div className={isAuthPage ?  `${LayoutStyle.bgfLoginWrapper}` :  `${LayoutStyle.bgfWrapper}` }>
          <div className={LayoutStyle.container}>
          <Outlet />
          </div>
        </div>
      </div>

      <Footer />
    </>
  );
}