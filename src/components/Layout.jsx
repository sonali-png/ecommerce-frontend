import React from "react";
import Header from "./Header";
import Footer from "./Footer";
import { Outlet } from "react-router-dom";
import LayoutStyle from "../css/layout.module.css";

export default function Layout() {
  
  return (
    <>
      <Header fromLayout="user"/>
      
      <div id="content" className="site-content">
        <div className={LayoutStyle.bgfWrapper}>
          <div className={LayoutStyle.container}>
          <Outlet />
          </div>
        </div>
      </div>

      <Footer />
    </>
  );
}