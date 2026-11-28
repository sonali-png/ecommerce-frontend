
import { useMemo, useEffect, useState, useCallback } from "react";
import { useSelector, useDispatch } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { createAttributeMap } from "../utils/attriuteHelper";
import OrderSummery from "../components/OrderSummery";
import Error from "../components/Error";
import userApi from "../api/userApi";
import CartStyle from "../css/cart.module.css";
import LayoutCss from "../css/layout.module.css";
import Loader from "../components/Loader";

import {
    removeFromGuestCart,
    removeFromUserCartServer,
    updateGuestQuantity,
    updateCartQuantityServer,
    fetchUserCart
} from "../redux/cartSlice";

export default function Cart() {
    const dispatch = useDispatch();
    const { user } = useAuth();
    const navigate = useNavigate();

    const cartItems = useSelector(state =>
        Array.isArray(state.cart.items) ? state.cart.items : []
    );

    const [cartItemsDetails, setCartItemsDetails] = useState([]);
    const [productsLoading, setProductsLoading] = useState(false);
    const [productsError, setProductsError] = useState(null);
    const [allAttributes, setAttributes] = useState([]);

    const attributeNameMap = useMemo(
        () => createAttributeMap(allAttributes),
        [allAttributes]
    );

    // Create a stable key using only product IDs.
    // Quantity, size and color changes will not change this key.
    const productIdsKey = useMemo(() => {
        const ids = cartItems
            .map(item => String(item.productId?._id ?? item.productId))
            .filter(Boolean);

        return [...new Set(ids)].sort().join(",");
    }, [cartItems]);

    // Fetch products only when product IDs change
    useEffect(() => {
        if (!productIdsKey) {
            setCartItemsDetails([]);
            setProductsLoading(false);
            setProductsError(null);
            return;
        }

        let isActive = true;

        const fetchProducts = async () => {
            try {
                setProductsLoading(true);
                setProductsError(null);

                const uniqueProductIds = productIdsKey.split(",");

                const whereClause = {
                    _id: {
                        $in: uniqueProductIds
                    }
                };

                const response = await userApi.get("/products", {
                    params: {
                        inCond: JSON.stringify(whereClause)
                    }
                });

                const fetchedProducts = response?.data?.products || [];

                if (!Array.isArray(fetchedProducts)) {
                    throw new Error("Invalid products API response");
                }

                if (isActive) {
                    setCartItemsDetails(fetchedProducts);
                }

            } catch (error) {
                if (isActive) {
                    setProductsError(error);
                    console.error("Fetch cart products error:", error);
                }
            } finally {
                if (isActive) {
                    setProductsLoading(false);
                }
            }
        };

        fetchProducts();

        return () => {
            isActive = false;
        };
    }, [productIdsKey]);

    // Fetch attributes only once
    const fetchAllAttributes = useCallback(async () => {
        try {
            const response = await userApi.get("/attributes/");

            const attributes =
                response?.data?.data?.attributes || [];

            setAttributes(attributes);
        } catch (error) {
            console.error("Error fetching attributes:", error.message);
            setAttributes([]);
        }
    }, []);

    useEffect(() => {
        fetchAllAttributes();
    }, [fetchAllAttributes]);

    // Fetch logged-in user's cart
    useEffect(() => {
        if (user?.id) {
            dispatch(fetchUserCart(user.id));
        }
    }, [user?.id, dispatch]);

    // Find product corresponding to cart item
    const getProduct = useCallback((item) => {
        const productId = item.productId?._id ?? item.productId;

        return cartItemsDetails.find(
            product => String(product._id) === String(productId)
        );
    }, [cartItemsDetails]);

    // Find matching variant
    const getVariant = useCallback((item, product) => {
        if (!product) {
            return null;
        }

        const selectedAttributes = item.selectedVariants || [];

        if (!selectedAttributes.length) {
            return null;
        }

        return product.variants?.find(variant => {
            const variantAttributes = variant.attributes || [];

            if (variantAttributes.length !== selectedAttributes.length) {
                return false;
            }

            return selectedAttributes.every(selected => {
                const selectedAttributeId =
                    selected.attributeId?._id ?? selected.attributeId;

                return variantAttributes.some(attribute => {
                    const variantAttributeId =
                        attribute.attributeId?._id ?? attribute.attributeId;

                    return (
                        String(variantAttributeId) ===
                            String(selectedAttributeId) &&
                        attribute.value === selected.value
                    );
                });
            });
        });
    }, []);

    // Get image based on selected color
    const getCartImage = useCallback((item, product) => {
        if (!product) {
            return "";
        }

        const selectedColor = item.color?.toLowerCase();

        const colorGroup = product.colorImages?.find(
            group => group.color?.toLowerCase() === selectedColor
        );

        const images = colorGroup?.images || [];

        return (
            images.find(image => image.isPrimary)?.url ||
            images[0]?.url ||
            product.images?.find(image => image.isPrimary)?.url ||
            product.images?.[0]?.url ||
            ""
        );
    }, []);

    // Prepare cart items for display
    const cartDisplayItems = useMemo(() => {
        return cartItems.map(item => {
            const product = getProduct(item);
            const variant = getVariant(item, product);

            return {
                ...item,
                product,
                variant,
                image: getCartImage(item, product),
                price: variant?.price ?? item.price ?? 0,
                mrp: variant?.mrp ?? item.mrp ?? 0,
                discount: variant?.discount ?? item.discount ?? 0,
                stock: variant?.stock ?? 0,
                productCode: product?.details?.productCode || "",
                slug: product?.slug || ""
            };
        });
    }, [
        cartItems,
        getProduct,
        getVariant,
        getCartImage
    ]);

    // Quantity update
    const handleQuantityChange = async (
        productId,
        currentQty,
        color,
        adjustment,
        stock
    ) => {
        const newQuantity = currentQty + adjustment;

        if (newQuantity < 1 || newQuantity > stock) {
            return;
        }

        if (user) {
            const result = await dispatch(
                updateCartQuantityServer({
                    userId: user.id,
                    productId,
                    quantity: newQuantity,
                    color
                })
            );

            if (updateCartQuantityServer.fulfilled.match(result)) {
                localStorage.setItem(
                    "bagify_cart_updated",
                    Date.now().toString()
                );
            }
        } else {
            dispatch(
                updateGuestQuantity({
                    productId,
                    quantity: newQuantity,
                    color
                })
            );
        }
    };

    // Remove cart item
    const handleRemoveItem = (productId, sku) => {
        if (user) {
            dispatch(
                removeFromUserCartServer({
                    userId: user.id,
                    productId,
                    sku
                })
            );
        } else {
            dispatch(
                removeFromGuestCart({
                    productId,
                    sku
                })
            );
        }
    };

    // Continue to address page
    const handleLogin = () => {
        if (!user) {
            navigate("/login", {
                state: {
                    from: {
                        pathname: "/address"
                    }
                }
            });
            return;
        }

        navigate("/address");
    };

    // Empty cart
    if (cartItems.length === 0) {
        return (
            <Error
                heading="Your Cart is Empty"
                info="Looks like you haven't added anything to your cart yet."
                showButton={true}
            />
        );
    }

    return (
        <div className={CartStyle.cartContentLayout}>
            <div className={CartStyle.cartContentWrapper}>
                {productsLoading ? (
                    <Loader />
                ) : (
                    <>
                        {/* Left side: cart items */}
                        <div className={CartStyle.cartItemsList}>
                            <div className={CartStyle.heading}>
                                Product Details
                            </div>

                            {cartDisplayItems.map((item, index) => {
                                const {
                                    product,
                                    variant,
                                    image,
                                    price,
                                    mrp,
                                    stock,
                                    discount,
                                    sku,
                                    productCode,
                                    slug
                                } = item;

                                const hasSelectedVariants =
                                    Boolean(variant);

                                return (
                                    <div
                                        key={`${item.productId}-${item.color ?? ""}-${sku ?? index}`}
                                        className={CartStyle.cartItemCard}
                                    >
                                        {!product ? (
                                            <div className={CartStyle.itemDetails}>
                                                <p>
                                                    Product details could not be loaded.
                                                </p>
                                            </div>
                                        ) : (
                                            <>
                                                {/* Product image */}
                                                <div className="item-image">
                                                    <Link
                                                        to={`/product/${slug}/${productCode}`}
                                                    >
                                                        {image && (
                                                            <img
                                                                src={image}
                                                                alt={product.name}
                                                                width="60"
                                                                height="70"
                                                            />
                                                        )}
                                                    </Link>
                                                </div>

                                                {/* Product information */}
                                                <div className={CartStyle.itemDetails}>
                                                    <Link
                                                        to={`/product/${slug}/${productCode}`}
                                                    >
                                                        <div className={CartStyle.productTitle}>
                                                            {product.name}
                                                        </div>
                                                    </Link>

                                                    {hasSelectedVariants ? (
                                                        <>
                                                            <p className="itemPrice">
                                                                <span className={CartStyle.price}>
                                                                    ₹{price}
                                                                </span>

                                                                <span
                                                                    className={`${LayoutCss.strikethrough} ${CartStyle.mrp}`}
                                                                >
                                                                    ₹{mrp}
                                                                </span>

                                                                <span className={LayoutCss.mr5px}></span>

                                                                <span className={CartStyle.discount}>
                                                                    {discount}% Off
                                                                </span>
                                                            </p>

                                                            {stock === 0 && (
                                                                <p>
                                                                    Out of stock
                                                                </p>
                                                            )}
                                                        </>
                                                    ) : (
                                                        <p>
                                                            Please select a valid product variant.
                                                        </p>
                                                    )}

                                                    {/* Selected variant attributes */}
                                                    {item.selectedVariants?.map(
                                                        (attribute, attributeIndex) => {
                                                            const attributeId =
                                                                attribute.attributeId?._id ??
                                                                attribute.attributeId;

                                                            const attributeName =
                                                                attribute.attributeId?.name ??
                                                                attributeNameMap[String(attributeId)] ??
                                                                "Attribute";

                                                            return (
                                                                <p
                                                                    key={`${attributeId}-${attributeIndex}`}
                                                                >
                                                                    {attributeName}: {attribute.value}
                                                                </p>
                                                            );
                                                        }
                                                    )}

                                                    {/* Quantity controls */}
                                                    <div className={CartStyle.itemQuantityControls}>
                                                        <button
                                                            disabled={
                                                                !variant ||
                                                                item.quantity <= 1
                                                            }
                                                            onClick={() =>
                                                                handleQuantityChange(
                                                                    item.productId,
                                                                    item.quantity,
                                                                    item.color,
                                                                    -1,
                                                                    stock
                                                                )
                                                            }
                                                        >
                                                            -
                                                        </button>

                                                        <span>
                                                            {item.quantity}
                                                        </span>

                                                        <button
                                                            disabled={
                                                                !variant ||
                                                                stock <= 0 ||
                                                                item.quantity >= stock
                                                            }
                                                            onClick={() =>
                                                                handleQuantityChange(
                                                                    item.productId,
                                                                    item.quantity,
                                                                    item.color,
                                                                    1,
                                                                    stock
                                                                )
                                                            }
                                                        >
                                                            +
                                                        </button>

                                                        <span className={LayoutCss.warning}>
                                                            Only {stock} left
                                                        </span>
                                                    </div>

                                                    {/* Remove item */}
                                                    <div className={CartStyle.itemActions}>
                                                        <button
                                                            className={`${CartStyle.btnRemove} ${LayoutCss.btnTransperant} ${LayoutCss.withNoBorder}`}
                                                            onClick={() =>
                                                                handleRemoveItem(
                                                                    item.productId,
                                                                    sku
                                                                )
                                                            }
                                                        >
                                                            X REMOVE
                                                        </button>
                                                    </div>
                                                </div>
                                            </>
                                        )}
                                    </div>
                                );
                            })}
                        </div>

                        {/* Vertical divider */}
                        <div className={LayoutCss.verticalDivider}></div>

                        {/* Order summary */}
                        <OrderSummery
                            onContinue={handleLogin}
                            continueLabel="Continue"
                        />
                    </>
                )}
            </div>
        </div>
    );
}
