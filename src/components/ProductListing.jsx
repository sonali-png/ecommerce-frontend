
import { useState } from "react";
import FilterSidebar from "../components/FilterSidebar";
import { Link } from "react-router-dom";
import LayoutCss from "../css/layout.module.css";
import ListStyle from "../css/list.module.css";
import Error from "../components/Error.jsx";
import Loader from "./Loader.jsx";
import ColorsBlock from "./ColorsBlock.jsx";

export default function ProductListing({
  products,
  lastProductRef,
  loading,
}) {
  const [selectedProductColors, setSelectedProductColors] = useState({});
  
  // Get selected color image
  const getProductImage = (product) => {
    if (!product) return "";
    const productColors = product?.colorImages || [];

    // Get currently selected color for this product
    const selectedColor = selectedProductColors[product._id] || productColors[0]?.color;
    const matchedColor = productColors.find(
      item => item?.color?.toLowerCase() === selectedColor?.toLowerCase()
    );
    return matchedColor?.images?.[0]?.url || productColors[0]?.images?.[0]?.url || "";
  };

  // Change selected color
  const handleColorChange = (productId, color) => {
    setSelectedProductColors(prev => ({ ...prev, [productId]: color }));
  };

  return (
    <div className={ListStyle.bgfProductListContainer}>
      <FilterSidebar />
        <div className={ListStyle.bgfProductListWrapper}>
          { loading ? (
            <Loader />
            ) : products.length > 0 ? (
                <div className={ListStyle.bgfProductList}>
                  {products.map((product, index) => {
                    const isLastItem = products.length === index + 1;
                    return (
                      <div
                        key={product._id}
                        className={ListStyle.bgfProductBox}
                        ref={isLastItem ? lastProductRef : null}
                      >
                        <div>
                          <Link to={`/product/${product.slug}/${product.details.productCode}`}>
                            <div className={ListStyle.prodImgContainer}>
                              <div className={`${ListStyle.listImage} ${LayoutCss.bgStd}`}>
                                <img
                                  key={index}
                                  src={
                                    getProductImage(product) ||
                                    "https://assets-jiocdn.ajio.com/medias/sys_master/root1/20251128/PH42/69297d368945db77cff6a65a/-473Wx593H-443091809-maroon-MODEL.jpg"
                                  }
                                  alt={product.name}
                                  loading="lazy"
                                />
                              </div>
                            </div>
                          </Link>

                          <div className="colorsSection">
                            <ColorsBlock
                              productColors={product?.colorImages?.map( item => item?.color?.toLowerCase()) || []}
                              selectedColor={selectedProductColors[product._id] || product?.colorImages?.[0]?.color}
                              onColorChange={(color) => handleColorChange(product._id, color)}
                            />
                          </div>

                          <Link to={`/product/${product.slug}/${product.details.productCode}`}>
                            <div className={ListStyle.prodInfo}>
                              <div className={ListStyle.brand}>
                                {product?.brandId?.name?.toUpperCase()}
                              </div>
                              <div className={ListStyle.title}>
                                {product.name}
                              </div>
                              <div className={ListStyle.priceGroup}>
                                <div className={ListStyle.price}>
                                  ₹ {product?.minPrice}
                                </div>

                                <div className={ListStyle.mrp}>
                                  ₹ {product?.actualPrice}
                                </div>

                                <div className={ListStyle.discount}>
                                  ({product?.discount}% off)
                                </div>
                              </div>
                            </div>
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
            ) : (
              <Error info="Products not found" showButton={false} />
            )}
        </div>
    </div>
  );
}
