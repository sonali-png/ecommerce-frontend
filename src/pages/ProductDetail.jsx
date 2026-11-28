
import { useEffect, useState, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import userApi from "../api/userApi.js";
import ProductImageGallery from "../components/ProductImageGallery";
import ProductInfo from "../components/ProductInfo";
import pDetailStyle from "../css/productDetail.module.css";
import Error from "../components/Error.jsx";
import Loader from "../components/Loader.jsx";

export default function ProductDetail() {
  const { productCode } = useParams();
  const [loading, setLoading] = useState(true);
  const [product, setProduct] = useState(null);
  const [selectedColor, setSelectedColor] = useState("");

  const fetchProductDetails = useCallback(async () => {
    setLoading(true);
    setProduct(null);
    setSelectedColor("");
    try {
      const whereClause = {"details.productCode": productCode};
      const { data } = await userApi.get("/products", { params: { whereClause: JSON.stringify(whereClause)}});
      const productData = data.products?.[0] || data.records?.[0] || data[0] || null;
      setProduct(productData);
      if (productData?.colorImages?.length > 0) {
        setSelectedColor(productData.colorImages[0].color);
      }
    } catch (error) {
      console.error("Error fetching product details:", error);
      setProduct(null);
    } finally {
      setLoading(false);
    }
  }, [productCode]);

  useEffect(() => {
    fetchProductDetails();
  }, [fetchProductDetails]);
  
  const breadCrumbPath = product?.categoryId?.path || [];
  const colorImages = product?.colorImages || [];

  return (
    <>
      { loading ? ( <Loader /> ) : 
        product ? 
        (
        <div className={pDetailStyle.productDetailLayout}>
          <ul className={pDetailStyle.breadcrumbUl}>
            {breadCrumbPath.map((d, index) => (
              <li key={index}>
                <Link to="/">{d}</Link> /
              </li>
            ))}
          </ul>

          <div className={pDetailStyle.bgfDetailWrapper}>
            <ProductImageGallery
              productImages={colorImages}
              selectedColor={selectedColor}
            />
            <ProductInfo
              product={product}
              selectedColor={selectedColor}
              setSelectedColor={setSelectedColor}
            />
          </div>
        </div>
        ) : ( <Error info="Product not found" showButton={true}/> )}
    </>
  );
}
