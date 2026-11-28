import { useEffect, useState, Suspense, useRef, useCallback  } from "react";
import ProductListing from "../components/ProductListing.jsx"
import userApi from "../api/userApi.js";
import { useSearchParams, useParams } from 'react-router-dom';


export default function Product() {
    const [searchParams] = useSearchParams();
    const { slug } = useParams();
    const queryString = searchParams.toString();    
    const colors = searchParams.get("color")?.split(",") || [];
    const [loading, setLoading] = useState(true);
    const [isFetchingMore, setIsFetchingMore] = useState(false);    
    const [products, setProducts] = useState([]);
    const [pagination, setPagination] = useState({ nextCursor: null, hasMore: true });
    const [initialLoaded, setInitialLoaded] = useState(false);
    const observer = useRef();
    const fetchingRef = useRef(false);

    const fetchProducts = useCallback(async (cursor = null, isInitialLoad = false) => {
        if (fetchingRef.current) return;
        fetchingRef.current = true;

        if (isInitialLoad) {
            setLoading(true);
            setInitialLoaded(true);
        } else {
            setIsFetchingMore(true);
        }
        try {
            let url = `/products?category=${slug}${queryString ? '&'+queryString : ""}&limit=6`;
            if (cursor) {
                url += `&cursor=${cursor}`;
            }
            const { data } = await userApi.get(url);
            const newProducts = data.products || data;

            setProducts( prev => isInitialLoad ? newProducts: [...prev, ...newProducts] );

            setPagination({
                nextCursor: data.pagination?.nextCursor || null,
                hasMore: data.pagination?.hasMore ?? false
            });

        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
            setIsFetchingMore(false);
            fetchingRef.current = false;
        }
    }, [queryString]);

    useEffect(() => {
        fetchProducts(null, true);
    }, [fetchProducts]);

    const lastProductRef = useCallback((node) => {
        if (
            loading ||
            isFetchingMore ||
            !pagination.hasMore ||
            !initialLoaded
        ) {
            return;
        }

        if (observer.current) {
            observer.current.disconnect();
        }

        observer.current = new IntersectionObserver(
            (entries) => {
                if ( entries[0].isIntersecting && pagination.nextCursor ) {
                    fetchProducts( pagination.nextCursor, false  );
                }
            }, { rootMargin: "300px" }
        );

        if (node) {
            observer.current.observe(node);
        }
    }, [
        loading,
        isFetchingMore,
        pagination,
        initialLoaded,
        fetchProducts
    ]);
    

    return (
        <ProductListing 
            products={products} 
            lastProductRef={lastProductRef} 
            loading={loading}
            selectedColors={colors}
        />   
    );
}
